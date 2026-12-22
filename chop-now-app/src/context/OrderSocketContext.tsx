import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { io } from 'socket.io-client';
import * as storage from '../storage/storage';

type SocketIOClientSocket = ReturnType<typeof io>;

const ACCESS_TOKEN_KEY = 'chop-now-access-token';
const API_URL = process.env.EXPO_PUBLIC_API_URL
  ?.trim()
  .replace(/\/api\/v1\/?$/, '')
  .replace(/\/+$/, '')
  || 'http://localhost:3000';
const ORDERS_NAMESPACE = '/orders';

type OrderSocketContextValue = {
  socket: SocketIOClientSocket | null;
  connected: boolean;
  joinOrder: (orderId: string) => void;
  onOrderStatusChanged: (callback: (order: any) => void) => () => void;
  onOrderAccepted: (callback: (order: any) => void) => () => void;
  onOrderRejected: (callback: (order: any) => void) => () => void;
  onOrderCancelled: (callback: (order: any) => void) => () => void;
  onPaymentConfirmed: (callback: (payment: any) => void) => () => void;
};

const OrderSocketContext = createContext<OrderSocketContextValue | null>(null);

export function OrderSocketProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [socket, setSocket] = useState<SocketIOClientSocket | null>(null);

  useEffect(() => {
    let active = true;
    let socket: SocketIOClientSocket | null = null;

    async function connect() {
      const accessToken = await storage.getItemAsync(ACCESS_TOKEN_KEY);
      if (!accessToken || !active) return;

      socket = io(`${API_URL}${ORDERS_NAMESPACE}`, {
        auth: { token: accessToken },
        transports: ['websocket', 'polling'],
      });

      socket.on('connect', () => {
        if (active) setConnected(true);
      });

      socket.on('disconnect', () => {
        if (active) setConnected(false);
      });

      socket.on('connect_error', (err) => {
        console.error('[OrderSocket] connect error:', err.message);
        if (active) setConnected(false);
      });

      setSocket(socket);
    }

    void connect();

    return () => {
      active = false;
      socket?.disconnect();
      setConnected(false);
    };
  }, []);

  const joinOrder = useCallback((orderId: string) => {
    socket?.emit('customer:join:order', { orderId });
  }, [socket]);

  const onOrderStatusChanged = useCallback((callback: (order: any) => void): (() => void) => {
    socket?.on('order:status:changed', callback);
    return () => socket?.off('order:status:changed', callback);
  }, [socket]);

  const onOrderAccepted = useCallback((callback: (order: any) => void): (() => void) => {
    socket?.on('order:accepted', callback);
    return () => socket?.off('order:accepted', callback);
  }, [socket]);

  const onOrderRejected = useCallback((callback: (order: any) => void): (() => void) => {
    socket?.on('order:rejected', callback);
    return () => socket?.off('order:rejected', callback);
  }, [socket]);

  const onOrderCancelled = useCallback((callback: (order: any) => void): (() => void) => {
    socket?.on('order:cancelled', callback);
    return () => socket?.off('order:cancelled', callback);
  }, [socket]);

  const onPaymentConfirmed = useCallback((callback: (payment: any) => void): (() => void) => {
    socket?.on('payment:confirmed', callback);
    return () => socket?.off('payment:confirmed', callback);
  }, [socket]);

  const value: OrderSocketContextValue = {
    socket,
    connected,
    joinOrder,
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
