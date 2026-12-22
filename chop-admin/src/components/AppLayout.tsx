import { useAuth } from '../context/AuthContext';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ShieldCheck, LayoutDashboard, Building2, LogOut, User, Users, Menu, ChevronRight, Bell, ShoppingCart, Clock, CreditCard } from 'lucide-react';
import { useEffect, useState } from 'react';

const navItems = [
  { path: '/admin', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'SUPER_ADMIN'] },
  { path: '/admin/users', label: 'Users', icon: User, roles: ['ADMIN', 'SUPER_ADMIN'] },
  { path: '/admin/restaurants', label: 'Restaurants', icon: Building2, roles: ['ADMIN', 'SUPER_ADMIN'] },
  { path: '/admin/orders', label: 'All Orders', icon: ShoppingCart, roles: ['ADMIN', 'SUPER_ADMIN'] },
  { path: '/vendor', label: 'Dashboard', icon: LayoutDashboard, roles: ['RESTAURANT_OWNER', 'RESTAURANT_MANAGER'] },
  { path: '/vendor/restaurants', label: 'My Restaurants', icon: Building2, roles: ['RESTAURANT_OWNER', 'RESTAURANT_MANAGER'] },
  { path: '/vendor/profile', label: 'Profile', icon: User, roles: ['RESTAURANT_OWNER', 'RESTAURANT_MANAGER'] },
];

const quickActions = [
  { label: 'All Orders', icon: ShoppingCart, path: '/admin/orders', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { label: 'Payments', icon: CreditCard, path: '/admin/payments', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { label: 'Manage Users', icon: Users, path: '/admin/users', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { label: 'Review Restaurants', icon: Building2, path: '/admin/restaurants', roles: ['ADMIN', 'SUPER_ADMIN'] },
  { label: 'Audit Logs', icon: Clock, roles: ['ADMIN', 'SUPER_ADMIN'] },
];

export default function AppLayout() {
  const { user, ready, logout, isAdmin, isVendor } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!user) navigate('/login', { replace: true });
  }, [user, ready, navigate]);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  if (!ready) return (
    <div className="flex h-screen items-center justify-center bg-neutral-50">
      <div className="text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-brand-600 border-t-transparent mb-4" />
        <p className="text-sm text-neutral-600">Loading...</p>
      </div>
    </div>
  );
  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleMobileMenu = () => setSidebarOpen(!sidebarOpen);

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-50">
      {/* Sidebar - visible on desktop, overlay on mobile */}
      <aside
        className={`
          z-50 w-64 flex-col border-r border-neutral-200 bg-white transition-transform duration-300
          ${isMobile ? 'fixed inset-y-0 left-0' : 'relative'}
          ${isMobile && !sidebarOpen ? '-translate-x-full' : 'translate-x-0'}
        `}
      >
        <div className="flex items-center justify-between px-5 py-6 border-b border-neutral-200 bg-white">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-brand-600 p-2">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <span className="font-semibold text-neutral-900 tracking-tight">Chop<span className="text-brand-600">Admin</span></span>
          </div>
          {isMobile && (
            <button
              onClick={handleMobileMenu}
              className="p-2 text-neutral-600 hover:bg-neutral-100 rounded-md"
              aria-label="Close menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
        </div>
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const show = item.roles.includes(user!.role);
            if (!show) return null;
            const isEnd = item.path === '/admin' || item.path === '/vendor';
            const isActive = isEnd
              ? window.location.pathname === item.path
              : window.location.pathname === item.path || window.location.pathname.startsWith(item.path + '/');
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/admin' || item.path === '/vendor'}
                onClick={() => { if (isMobile) setSidebarOpen(false); }}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-600 shadow-sm'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
                {isActive && <ChevronRight className={`h-3 w-3 ml-auto text-brand-600 shrink-0`} />}
              </NavLink>
            );
          })}
        </nav>
        <div className="px-3 space-y-1 border-t border-neutral-200 bg-white pt-4">
          <h2 className="px-3 text-xs font-semibold text-neutral-500 uppercase tracking-tighter mb-3">Quick Actions</h2>
          {quickActions.map((item) => {
            const show = item.roles.includes(user!.role);
            if (!show) return null;
            return (
              <button
                key={item.label}
                onClick={() => {
                  if (item.path) navigate(item.path, { replace: true });
                  if (isMobile) setSidebarOpen(false);
                }}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 transition-colors w-full"
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <div className="p-4 border-t border-neutral-200 bg-white">
          <button onClick={handleLogout} className="flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 transition-colors">
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
        <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-4 lg:px-8 shadow-sm z-10">
          <div className="flex items-center gap-4">
            {isMobile && (
              <button
                onClick={handleMobileMenu}
                className="p-2 text-neutral-600 hover:bg-neutral-100 rounded-md"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}
            <h1 className="text-base font-semibold text-neutral-900">
              {isAdmin ? 'Admin Dashboard' : isVendor ? 'Vendor Dashboard' : 'Dashboard'}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <button className="relative p-2 text-neutral-600 hover:bg-neutral-100 rounded-md">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500 border-2 border-white"></span>
            </button>
            {isVendor ? (
              <button
                type="button"
                onClick={() => navigate('/vendor/profile')}
                className="hidden lg:flex flex-col items-end pl-4 border-l border-neutral-200 hover:text-brand-600"
                title="Open restaurant-owner profile"
              >
                <p className="text-sm font-medium text-neutral-900">{user!.firstName || ''} {user!.lastName || ''}</p>
                <p className="text-xs text-neutral-500 capitalize">{user!.role}</p>
              </button>
            ) : (
              <div className="hidden lg:flex flex-col items-end pl-4 border-l border-neutral-200">
                <p className="text-sm font-medium text-neutral-900">{user!.firstName || ''} {user!.lastName || ''}</p>
                <p className="text-xs text-neutral-500 capitalize">{user!.role}</p>
              </div>
            )}
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-brand-100 text-brand-600 font-semibold text-sm border border-brand-200">
              {user!.email?.charAt(0).toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
