import { createContext, useContext, useEffect, useRef, useState, useCallback, ReactNode } from 'react';
import io from 'socket.io-client';

type SocketIOClientSocket = ReturnType<typeof io>;

const API_URL = (
  import.meta.env.VITE_API_URL
  || import.meta.env.VITE_PROD_API_URL
  || 'http://localhost:3000'
).replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');
const ORDERS_NAMESPACE = '/orders';

type OrderSocketContextValue = {
  socket: SocketIOClientSocket | null;
  connected: boolean;
  joinRestaurant: (restaurantId: string) => void;
  joinOrder: (orderId: string) => void;
  onOrderCreated: (callback: (order: any) => void) => void;
  onOrderStatusChanged: (callback: (order: any) => void) => void;
  onOrderAccepted: (callback: (order: any) => void) => void;
  onOrderRejected: (callback: (order: any) => void) => void;
  onOrderCancelled: (callback: (order: any) => void) => void;
  onPaymentConfirmed: (callback: (payment: any) => void) => void;
};

const OrderSocketContext = createContext<OrderSocketContextValue | null>(null);

export function OrderSocketProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<SocketIOClientSocket | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // Lazily get token from localStorage
  useEffect(() => {
    const t = localStorage.getItem('chop-admin-access-token');
    setToken(t);
  }, []);

  useEffect(() => {
    if (!token) return;

    const socket = io(`${API_URL}${ORDERS_NAMESPACE}`, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', (err: Error) => {
      console.error('[OrderSocket] connect error:', err.message);
      setConnected(false);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [token]);

  const joinRestaurant = useCallback((restaurantId: string) => {
    socketRef.current?.emit('vendor:join:restaurant', { restaurantId });
  }, []);

  const joinOrder = useCallback((orderId: string) => {
    socketRef.current?.emit('customer:join:order', { orderId });
  }, []);

  const onOrderCreated = useCallback((callback: (order: any) => void) => {
    socketRef.current?.on('order:created', callback);
    return () => socketRef.current?.off('order:created', callback);
  }, []);

  const onOrderStatusChanged = useCallback((callback: (order: any) => void) => {
    socketRef.current?.on('order:status:changed', callback);
    return () => socketRef.current?.off('order:status:changed', callback);
  }, []);

  const onOrderAccepted = useCallback((callback: (order: any) => void) => {
    socketRef.current?.on('order:accepted', callback);
    return () => socketRef.current?.off('order:accepted', callback);
  }, []);

  const onOrderRejected = useCallback((callback: (order: any) => void) => {
    socketRef.current?.on('order:rejected', callback);
    return () => socketRef.current?.off('order:rejected', callback);
  }, []);

  const onOrderCancelled = useCallback((callback: (order: any) => void) => {
    socketRef.current?.on('order:cancelled', callback);
    return () => socketRef.current?.off('order:cancelled', callback);
  }, []);

  const onPaymentConfirmed = useCallback((callback: (payment: any) => void) => {
    socketRef.current?.on('payment:confirmed', callback);
    return () => socketRef.current?.off('payment:confirmed', callback);
  }, []);

  const value: OrderSocketContextValue = {
    socket: socketRef.current,
    connected,
    joinRestaurant,
    joinOrder,
    onOrderCreated,
    onOrderStatusChanged,
    onOrderAccepted,
    onOrderRejected,
    onOrderCancelled,
    onPaymentConfirmed,
  };

  return <OrderSocketContext.Provider value={value}>{children}</OrderSocketContext.Provider>;
}

export function useOrderSocket() {
  const ctx = useContext(OrderSocketContext);
  if (!ctx) throw new Error('useOrderSocket must be used within OrderSocketProvider');
  return ctx;
}
