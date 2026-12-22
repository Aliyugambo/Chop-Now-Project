import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdminDashboard, getUsers, getAllOrders } from '../api/admin';
import { getApiErrorMessage } from '../api/client';
import type { Order, AdminDashboardStats } from '../types';
import { Card, StatCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Users, Building2, ArrowRight, Clock, DollarSign, ShoppingCart, TrendingUp, AlertCircle, CreditCard } from 'lucide-react';
import { useOrderSocket } from '../context/OrderSocketContext';

type RecentUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
};

const FILTERS = [
  { label: 'Today', value: 'today' },
  { label: '7 Days', value: '7d' },
  { label: '30 Days', value: '30d' },
  { label: '90 Days', value: '90d' },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { onOrderCreated, onOrderStatusChanged } = useOrderSocket();

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [dashboard, users, orders] = await Promise.all([
          getAdminDashboard(),
          getUsers(),
          getAllOrders({ filter, limit: '10' }),
        ]);
        if (active) setStats(dashboard);
        if (active) setRecentUsers(Array.isArray(users) ? users : []);
        if (active) setRecentOrders(Array.isArray(orders) ? orders : []);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [filter]);

  // Real-time: new order created
  useEffect(() => {
    return onOrderCreated((order: any) => {
      setStats((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          totalOrders: (prev.totalOrders ?? 0) + 1,
          totalRevenue: (prev.totalRevenue ?? 0) + (order.totalPrice || order.total || 0),
        };
      });
      setRecentOrders((prev) => [order, ...prev].slice(0, 8));
    });
  }, [onOrderCreated]);

  // Real-time: order status changed
  useEffect(() => {
    return onOrderStatusChanged((order: any) => {
      setRecentOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: order.status, updatedAt: order.updatedAt } : o)),
      );
      setStats((prev) => {
        if (!prev) return prev;
        // Recompute pending count roughly based on status
        return prev;
      });
    });
  }, [onOrderStatusChanged]);

  if (loading) return <div className="card p-6 text-center">Loading admin dashboard...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  const totalRevenue = stats?.totalRevenue ?? 0;
  const totalOrders = stats?.totalOrders ?? 0;
  const monthlyRevenue = stats?.monthlyRevenue ?? [];
  const ordersByStatus = stats?.ordersByStatus ?? [];
  const topRestaurants = stats?.topRestaurants ?? [];
  const pendingRestaurants = stats?.pendingRestaurantsList ?? [];

  const maxRevenue = monthlyRevenue.length > 0 ? Math.max(...monthlyRevenue.map((m) => m.revenue)) : 1;

  return (
    <div className="space-y-6">
      {/* Header with filters */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Admin Dashboard</h1>
          <p className="text-sm text-neutral-500">Platform overview and management</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg border border-neutral-200 bg-white text-sm">
            <span className="text-neutral-500">Range:</span>
            <div className="flex items-center overflow-x-auto gap-2 px-1">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFilter(f.value)}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                    filter === f.value
                      ? 'bg-brand-600 text-white'
                      : 'text-neutral-600 hover:bg-neutral-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <Button variant="outline" onClick={() => window.location.reload()} size="sm">
            <Clock className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={stats?.totalUsers ?? '--'}
          icon={<Users className="h-5 w-5 text-neutral-500" />}
          trend="Platform-wide"
          trendType="neutral"
        />
        <StatCard
          label="Restaurants"
          value={stats?.totalRestaurants ?? '--'}
          icon={<Building2 className="h-5 w-5 text-neutral-500" />}
          trend="Registered"
          trendType="neutral"
        />
        <StatCard
          label="Pending Approval"
          value={stats?.pendingRestaurants ?? '--'}
          icon={<AlertCircle className="h-5 w-5 text-amber-500" />}
          trend="Requires action"
          trendType="negative"
        />
        <StatCard
          label="Total Revenue"
          value={`₦${totalRevenue.toLocaleString()}`}
          icon={<DollarSign className="h-5 w-5 text-green-500" />}
          trend={`${totalOrders} orders`}
          trendType="positive"
        />
        <StatCard
          label="Pending Payments"
          value={stats?.pendingPayments ?? '--'}
          icon={<CreditCard className="h-5 w-5 text-amber-500" />}
          trend="Awaiting confirmation"
          trendType={stats?.pendingPayments ? 'negative' : 'neutral'}
        />
      </div>

      {/* Analytics charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue Trend */}
        <Card>
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-neutral-900">Revenue Trend</h2>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </div>
            <div className="h-48 flex items-end gap-2 w-full">
              {monthlyRevenue.map((m) => {
                const height = maxRevenue > 0 ? (m.revenue / maxRevenue) * 100 : 0;
                return (
                  <div
                    key={m.month}
                    className="flex flex-col items-center gap-1 w-full"
                  >
                    <div
                      className="w-full bg-brand-600 rounded-t-sm"
                      style={{ height: `${height}%` }}
                    />
                    <span className="text-[10px] text-neutral-500">{m.month}</span>
                  </div>
                );
              })}
              {monthlyRevenue.length === 0 && (
                <div className="h-full flex items-center justify-center text-neutral-400 text-sm">
                  No data available
                </div>
              )}
            </div>
            <div className="mt-3 flex justify-between text-xs text-neutral-500">
              <span>₦0</span>
              <span>₦{Math.round(maxRevenue).toLocaleString()}</span>
            </div>
          </div>
        </Card>

        {/* Orders by Status */}
        <Card>
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-neutral-900">Order Status Breakdown</h2>
              <ShoppingCart className="h-4 w-4 text-neutral-400" />
            </div>
            <div className="space-y-3">
              {ordersByStatus.map((s) => {
                const pct = totalOrders > 0 ? Math.round((s.count / totalOrders) * 100) : 0;
                return (
                  <div key={s.status} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`badge text-[10px] px-2 py-1 shrink-0 ${orderStatusBadge(s.status)}`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <div className="flex-1 pl-2">
                      <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-right w-20">
                      <p className="text-sm font-medium text-neutral-900">{s.count}</p>
                      <p className="text-xs text-neutral-500">₦{s.revenue.toLocaleString()}</p>
                    </div>
                  </div>
                );
              })}
              {ordersByStatus.length === 0 && (
                <p className="text-sm text-neutral-500 text-center py-4">No order data.</p>
              )}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Pending Restaurants Approval */}
        <Card className="lg:col-span-1">
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-neutral-900">Pending Approvals</h2>
              <Button variant="outline" size="sm" onClick={() => navigate('/admin/restaurants')}>
                View All
              </Button>
            </div>
            <div className="space-y-3">
              {pendingRestaurants.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-neutral-100 bg-neutral-50"
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-900">{r.name}</p>
                    <p className="text-xs text-neutral-500">{r.ownerName}</p>
                  </div>
                  <span className="text-[10px] text-neutral-500">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
              {pendingRestaurants.length === 0 && (
                <div className="p-4 text-center text-neutral-500 text-sm">
                  No pending approvals.
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Top Restaurants */}
        <Card className="lg:col-span-2">
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-neutral-900">Top Performing Restaurants</h2>
              <Building2 className="h-4 w-4 text-neutral-400" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-neutral-100">
                    <th className="text-xs font-semibold text-neutral-500 uppercase pb-3">Restaurant</th>
                    <th className="text-xs font-semibold text-neutral-500 uppercase pb-3 text-right">Orders</th>
                    <th className="text-xs font-semibold text-neutral-500 uppercase pb-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topRestaurants.slice(0, 8).map((r) => (
                    <tr key={r.id} className="border-b border-neutral-50 hover:bg-neutral-50 transition-colors">
                      <td className="py-3 text-sm text-neutral-900">{r.name}</td>
                      <td className="py-3 text-sm text-right text-neutral-600">{r.totalOrders}</td>
                      <td className="py-3 text-sm text-right font-medium text-neutral-900">
                        ₦{r.totalRevenue.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {topRestaurants.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-neutral-500">
                        No restaurant data.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        {/* Recent Orders */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-neutral-900">Recent Orders</h2>
            <Button variant="outline" size="sm" onClick={() => navigate('/admin/orders')}>
              View All Orders <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">Order #</TableHead>
                  <TableHead>Restaurant</TableHead>
                  <TableHead className="w-32">Status</TableHead>
                  <TableHead className="text-right w-24">Total</TableHead>
                  <TableHead className="text-right w-20">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.slice(0, 8).map((o) => (
                  <TableRow
                    key={o.id}
                    className="hover:bg-neutral-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/admin/orders/${o.id}`)}
                  >
                    <TableCell className="font-medium text-neutral-900 text-sm">{o.orderNumber}</TableCell>
                    <TableCell className="text-sm text-neutral-600">{o.restaurant.name}</TableCell>
                    <TableCell className="text-sm">
                      <span className={`badge ${orderStatusBadge(o.status)} text-[10px] px-2 py-1`}>
                        {o.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-right font-medium text-neutral-900">
                      ₦{(o.totalPrice || o.total || 0).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-sm text-right text-neutral-500">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
                {recentOrders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-neutral-500">
                      No recent orders.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* Recent Users */}
        <Card className="lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-neutral-900">Recent Users</h2>
            <Button variant="outline" size="sm" onClick={() => navigate('/admin/users')}>
              View all
            </Button>
          </div>
          <div className="space-y-3">
            {recentUsers.slice(0, 5).map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-3 rounded-xl border border-neutral-100 bg-neutral-50 hover:bg-neutral-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 font-semibold text-xs">
                    {user.firstName?.charAt(0) || 'U'}{user.lastName?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-neutral-500 capitalize">{user.role}</p>
                  </div>
                </div>
                <span className={`badge text-[10px] px-2 py-1 ${
                  user.status === 'ACTIVE'
                    ? 'border-green-100 bg-green-50 text-green-700'
                    : 'border-neutral-100 bg-neutral-50 text-neutral-700'
                }`}>
                  {user.status}
                </span>
              </div>
            ))}
            {recentUsers.length === 0 && (
              <div className="p-4 text-center text-neutral-500 text-sm">No recent users.</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function orderStatusBadge(status: string): string {
  switch (status) {
    case 'DELIVERED':
    case 'COMPLETED':
      return 'border-green-100 bg-green-50 text-green-700';
    case 'CANCELLED':
      return 'border-red-100 bg-red-50 text-red-700';
    case 'PENDING':
      return 'border-amber-100 bg-amber-50 text-amber-700';
    case 'PREPARING':
    case 'OUT_FOR_DELIVERY':
      return 'border-blue-100 bg-blue-50 text-blue-700';
    default:
      return 'border-neutral-100 bg-neutral-50 text-neutral-700';
  }
}
