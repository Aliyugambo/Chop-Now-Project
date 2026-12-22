import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './App';
import { AuthProvider } from './context/AuthContext';
import { OrderSocketProvider } from './context/OrderSocketContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <OrderSocketProvider>
        <RouterProvider router={router} />
      </OrderSocketProvider>
    </AuthProvider>
  </React.StrictMode>,
);
