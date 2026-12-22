import * as React from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppLayout from './components/AppLayout';
import Login from './pages/Login';
import RegisterRestaurantOwner from './pages/RegisterRestaurantOwner';
import Home from './pages/Home';
import AdminDashboard from './pages/AdminDashboard';
import AdminUsers from './pages/AdminUsers';
import AdminRestaurants from './pages/AdminRestaurants';
import AdminAllOrders from './pages/AdminAllOrders';
import AdminOrderDetail from './pages/AdminOrderDetail';
import AdminPayments from './pages/AdminPayments';
import AdminRestaurantFinancials from './pages/AdminRestaurantFinancials';
import VendorDashboard from './pages/VendorDashboard';
import VendorOrderDetail from './pages/VendorOrderDetail';
import VendorFinancials from './pages/VendorFinancials';
import MyRestaurants from './pages/MyRestaurants';
import CreateRestaurant from './pages/CreateRestaurant';
import RestaurantDetail from './pages/RestaurantDetail';
import EditRestaurant from './pages/EditRestaurant';
import RestaurantStaff from './pages/RestaurantStaff';
import MenusList from './pages/MenusList';
import MenuCategories from './pages/MenuCategories';
import MenuItems from './pages/MenuItems';
import VendorProfile from './pages/VendorProfile';

function RequireRole({ children, roles }: { children: React.ReactNode; roles: string[] }) {
  const { user, ready } = useAuth();

  if (!ready) return null;
  if (!user || !roles.includes(user.role)) {
    return (
      <div className="card p-6 text-center">
        <h3 className="text-lg font-semibold text-neutral-900">Not authorized</h3>
        <p className="text-sm text-neutral-600">
          This section requires one of these roles: {roles.join(', ')}. You are logged in as{' '}
          <span className="font-medium capitalize">{user?.role}</span>.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

export const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  { path: '/register-owner', element: <RegisterRestaurantOwner /> },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'unauthorized', element: <div className="card p-6">Not authorized for this section.</div> },
      { path: 'admin', element: (<RequireRole roles={['ADMIN', 'SUPER_ADMIN']}><AdminDashboard /></RequireRole>) },
      { path: 'admin/users', element: (<RequireRole roles={['ADMIN', 'SUPER_ADMIN']}><AdminUsers /></RequireRole>) },
      { path: 'admin/restaurants', element: (<RequireRole roles={['ADMIN', 'SUPER_ADMIN']}><AdminRestaurants /></RequireRole>) },
      { path: 'admin/orders', element: (<RequireRole roles={['ADMIN', 'SUPER_ADMIN']}><AdminAllOrders /></RequireRole>) },
      { path: 'admin/orders/:id', element: (<RequireRole roles={['ADMIN', 'SUPER_ADMIN']}><AdminOrderDetail /></RequireRole>) },
      { path: 'admin/payments', element: (<RequireRole roles={['ADMIN', 'SUPER_ADMIN']}><AdminPayments /></RequireRole>) },
      { path: 'admin/restaurants/:id/financials', element: (<RequireRole roles={['ADMIN', 'SUPER_ADMIN']}><AdminRestaurantFinancials /></RequireRole>) },
      { path: 'vendor', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><VendorDashboard /></RequireRole>) },
      { path: 'vendor/profile', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><VendorProfile /></RequireRole>) },
      { path: 'vendor/restaurants', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><MyRestaurants /></RequireRole>) },
      { path: 'vendor/restaurants/:id', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><RestaurantDetail /></RequireRole>) },
      { path: 'vendor/restaurants/:id/orders/:orderId', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><VendorOrderDetail /></RequireRole>) },
      { path: 'vendor/restaurants/:id/financials', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><VendorFinancials /></RequireRole>) },
      { path: 'vendor/restaurants/:id/edit', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><EditRestaurant /></RequireRole>) },
      { path: 'vendor/restaurants/:id/staff', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><RestaurantStaff /></RequireRole>) },
      { path: 'vendor/restaurants/:id/menus', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><MenusList /></RequireRole>) },
      { path: 'vendor/restaurants/:id/menus/:menuId/categories', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><MenuCategories /></RequireRole>) },
      { path: 'vendor/restaurants/:id/menus/:menuId/categories/:categoryId/items', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><MenuItems /></RequireRole>) },
      { path: 'vendor/create-restaurant', element: (<RequireRole roles={['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']}><CreateRestaurant /></RequireRole>) },
    ],
  },
]);
