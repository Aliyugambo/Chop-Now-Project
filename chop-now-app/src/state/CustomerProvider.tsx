import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as storage from '../storage/storage';
import {
  getProfile,
  signIn as requestSignIn,
  signUp as requestSignUp,
  signUpRider as requestSignUpRider,
} from '../api/auth';
import type { AuthResponse, MenuItem, User } from '../types/api';

const ACCESS_TOKEN_KEY = 'chop-now-access-token';
const CART_KEY = 'chop-now-cart';
const SAVED_RESTAURANTS_KEY = 'chop-now-saved-restaurants';

export type CartLine = {
  item: MenuItem;
  restaurantId: string;
  quantity: number;
  specialNote?: string;
};

type CustomerContextValue = {
  ready: boolean;
  user: User | null;
  cart: CartLine[];
  savedRestaurantIds: string[];
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (input: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    phone?: string;
  }) => Promise<void>;
  signUpRider: (input: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    phone: string;
    vehicleType: string;
    vehiclePlate: string;
    documents: Record<string, string>;
  }) => Promise<User>;
  signOut: () => Promise<void>;
  addToCart: (item: MenuItem, restaurantId: string) => Promise<void>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleSavedRestaurant: (restaurantId: string) => Promise<void>;
};

const CustomerContext = createContext<CustomerContextValue | null>(null);

function parseSavedValue<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  return JSON.parse(value) as T;
}

export function CustomerProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const cartRef = useRef<CartLine[]>([]);
  const [savedRestaurantIds, setSavedRestaurantIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const [accessToken, storedCart, storedSaved] = await Promise.all([
          storage.getItemAsync(ACCESS_TOKEN_KEY),
          storage.getItemAsync(CART_KEY),
          storage.getItemAsync(SAVED_RESTAURANTS_KEY),
        ]);
        if (!active) return;

        const restoredCart = parseSavedValue<CartLine[]>(storedCart, []);
        cartRef.current = restoredCart;
        setCart(restoredCart);
        setSavedRestaurantIds(parseSavedValue(storedSaved, []));

        if (accessToken) {
          try {
            setUser(await getProfile());
          } catch (error) {
            if (!active) return;
            if (error && typeof error === 'object' && 'response' in error) {
              const status = (error as { response?: { status?: number } }).response?.status;
              if (status === 401) await storage.deleteItemAsync(ACCESS_TOKEN_KEY);
            }
          }
        }
      } catch (error) {
        console.error('Unable to restore saved customer data.', error);
      } finally {
        if (active) setReady(true);
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const saveAuthResponse = useCallback(async (response: AuthResponse): Promise<User> => {
    await storage.setItemAsync(ACCESS_TOKEN_KEY, response.accessToken);
    setUser(response.user);
    return response.user;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    return saveAuthResponse(await requestSignIn(email, password));
  }, [saveAuthResponse]);

  const signUp = useCallback(async (input: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    phone?: string;
  }) => {
    await saveAuthResponse(await requestSignUp(input));
  }, [saveAuthResponse]);

  const signUpRider = useCallback(async (input: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    phone: string;
    vehicleType: string;
    vehiclePlate: string;
    documents: Record<string, string>;
  }) => {
    return saveAuthResponse(await requestSignUpRider(input));
  }, [saveAuthResponse]);

  const signOut = useCallback(async () => {
    await storage.deleteItemAsync(ACCESS_TOKEN_KEY);
    setUser(null);
  }, []);

  const addToCart = useCallback(async (item: MenuItem, restaurantId: string) => {
    const currentCart = cartRef.current;
    if (currentCart.some((line) => line.restaurantId !== restaurantId)) {
      throw new Error('Your cart can only contain items from one restaurant. Clear your cart to switch restaurants.');
    }

    const existing = currentCart.find((line) => line.item.id === item.id);
    const nextCart = existing
      ? currentCart.map((line) => line.item.id === item.id ? { ...line, quantity: line.quantity + 1 } : line)
      : [...currentCart, { item, restaurantId, quantity: 1 }];
    cartRef.current = nextCart;
    setCart(nextCart);
    await storage.setItemAsync(CART_KEY, JSON.stringify(nextCart));
  }, []);

  const updateCartQuantity = useCallback(async (itemId: string, quantity: number) => {
    const currentCart = cartRef.current;
    const nextCart = quantity <= 0
      ? currentCart.filter((line) => line.item.id !== itemId)
      : currentCart.map((line) => line.item.id === itemId ? { ...line, quantity } : line);
    cartRef.current = nextCart;
    setCart(nextCart);
    await storage.setItemAsync(CART_KEY, JSON.stringify(nextCart));
  }, []);

  const removeFromCart = useCallback(async (itemId: string) => {
    await updateCartQuantity(itemId, 0);
  }, [updateCartQuantity]);

  const clearCart = useCallback(async () => {
    cartRef.current = [];
    setCart([]);
    await storage.deleteItemAsync(CART_KEY);
  }, []);

  const toggleSavedRestaurant = useCallback(async (restaurantId: string) => {
    const nextSaved = savedRestaurantIds.includes(restaurantId)
      ? savedRestaurantIds.filter((id) => id !== restaurantId)
      : [...savedRestaurantIds, restaurantId];
    await storage.setItemAsync(SAVED_RESTAURANTS_KEY, JSON.stringify(nextSaved));
    setSavedRestaurantIds(nextSaved);
  }, [savedRestaurantIds]);

  const value = useMemo(() => ({
    ready,
    user,
    cart,
    savedRestaurantIds,
    signIn,
    signUp,
    signUpRider,
    signOut,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleSavedRestaurant,
  }), [
    ready,
    user,
    cart,
    savedRestaurantIds,
    signIn,
    signUp,
    signUpRider,
    signOut,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleSavedRestaurant,
  ]);

  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}

export function useCustomer() {
  const context = useContext(CustomerContext);
  if (!context) throw new Error('useCustomer must be used within CustomerProvider.');
  return context;
}
