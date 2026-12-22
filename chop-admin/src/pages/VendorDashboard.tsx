import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listManagedRestaurants, vendorSummary, vendorOrders, vendorTopItems, vendorUpdateOrderStatus } from '../api';
import { getApiErrorMessage } from '../api/client';
import type { VendorSummary, Order, VendorStatus, Restaurant } from '../types';
import { Card, StatCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { ShoppingCart, CreditCard, Clock, Plus, Building2, DollarSign, CheckCircle, XCircle } from 'lucide-react';

const VENDOR_STATUS_CONFIG: Record<string, string> = {
  PENDING: 'border-amber-100 bg-amber-50 text-amber-700',
  ACCEPTED: 'border-blue-100 bg-blue-50 text-blue-700',
  PREPARING: 'border-blue-100 bg-blue-50 text-blue-700',
  READY_FOR_PICKUP: 'border-indigo-100 bg-indigo-50 text-indigo-700',
  CANCELLED: 'border-red-100 bg-red-50 text-red-700',
  REJECTED: 'border-red-100 bg-red-50 text-red-700',
};

export default function VendorDashboard() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [orderFilter, setOrderFilter] = useState('all');
  const [summary, setSummary] = useState<VendorSummary | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [topItems, setTopItems] = useState<Array<{ name: string; quantity: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState<string>('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await listManagedRestaurants();
        if (active) setRestaurants(data as Restaurant[]);
        if (!selectedId && data.length > 0) setSelectedId(data[0].id);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load restaurants.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [sum, ords, items] = await Promise.all([
          vendorSummary(selectedId, { filter: orderFilter }),
          vendorOrders(selectedId, { filter: orderFilter }),
          vendorTopItems(selectedId),
        ]);
        if (active) {
          setSummary(sum);
          setOrders(ords);
          setTopItems(items);
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load vendor dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [selectedId, orderFilter]);

  const updateOrderStatus = async (orderId: string, status: VendorStatus) => {
    if (!selectedId) return;
    setSavingOrder(orderId);
    try {
      const updated = await vendorUpdateOrderStatus(selectedId, orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update order status.'));
    } finally {
      setSavingOrder('');
    }
  };

  const paymentReady = (order: Order) => order.payments?.every(
    (payment) => payment.method === 'CASH' || payment.status === 'SUCCESSFUL',
  ) ?? true;

  if (loading) return <div className="card p-6 text-center">Loading vendor dashboard...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Vendor Dashboard</h1>
          <p className="text-sm text-neutral-500">
            Manage your restaurant orders, revenue, and performance
          </p>
        </div>
        {!restaurants.length ? (
          <Button variant="primary" onClick={() => navigate('/vendor/create-restaurant')}>
            <Plus className="h-4 w-4 mr-2" /> Create Restaurant
          </Button>
        ) : null}
      </div>

      {/* Restaurant selector */}
      <Card>
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100">
          <div className="flex items-center gap-3">
            <Building2 className="h-5 w-5 text-neutral-500" />
            <span className="text-sm font-medium text-neutral-900">Select Restaurant</span>
          </div>
          <select
            className="input w-full max-w-xs"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={!restaurants.length}
          >
            <option value="">Choose a restaurant</option>
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        {!restaurants.length && (
          <div className="p-4 text-center">
            <p className="text-sm text-neutral-500">You don't manage any restaurants yet.</p>
            <Button
              onClick={() => navigate('/vendor/create-restaurant')}
              variant="primary"
              className="mt-3"
            >
              <Plus className="h-4 w-4 mr-2" /> Create Your First Restaurant
            </Button>
          </div>
        )}
      </Card>

      {!selectedId ? null : (
        <>
          {/* Stats cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Orders"
              value={summary?.totalOrders ?? '--'}
              icon={<ShoppingCart className="h-5 w-5 text-neutral-500" />}
              trend="All orders"
              trendType="neutral"
            />
            <StatCard
              label="Completed Orders"
              value={summary?.completedOrders ?? '--'}
              icon={<CreditCard className="h-5 w-5 text-green-500" />}
              trend="Successful"
              trendType="positive"
            />
            <StatCard
              label="Pending Orders"
              value={summary?.pendingOrders ?? '--'}
              icon={<Clock className="h-5 w-5 text-amber-500" />}
              trend="Needs attention"
              trendType="negative"
            />
            <StatCard
              label="Total Revenue"
              value={`₦${(summary?.revenue ?? 0).toLocaleString()}`}
              icon={<DollarSign className="h-5 w-5 text-green-500" />}
              trend="Lifetime"
              trendType="positive"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* All Orders */}
            <Card className="lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-neutral-900">All Orders</h2>
                <select
                  className="input w-auto"
                  value={orderFilter}
                  onChange={(event) => setOrderFilter(event.target.value)}
                  aria-label="Order date range"
                >
                  <option value="all">All orders</option>
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="last7Days">Last 7 days</option>
                  <option value="last30Days">Last 30 days</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-24">Order #</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead className="w-32">Status</TableHead>
                      <TableHead className="text-right w-24">Total</TableHead>
                      <TableHead className="text-right w-20">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="py-8 text-center text-neutral-500">
                          No orders yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      orders.map((o) => (
                        <TableRow
                          key={o.id}
                          className="hover:bg-neutral-50 transition-colors cursor-pointer group"
                          onClick={() => navigate(`/vendor/restaurants/${selectedId}/orders/${o.id}`)}
                        >
                          <TableCell className="font-medium text-neutral-900 text-sm">{o.orderNumber}</TableCell>
                          <TableCell className="text-sm text-neutral-600">
                            {o.user?.firstName} {o.user?.lastName}
                          </TableCell>
                          <TableCell className="text-sm">
                            <span className={`badge ${VENDOR_STATUS_CONFIG[o.vendorStatus] ?? 'border-neutral-100 bg-neutral-50 text-neutral-700'} text-[10px] px-2 py-1`}>
                              {o.vendorStatus}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-right font-medium text-neutral-900">
                            ₦{(o.totalPrice || o.total || 0).toLocaleString()}
                          </TableCell>
                          <TableCell className="text-sm text-right">
                            {o.vendorStatus === 'PENDING' && (
                              <div className="flex gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void updateOrderStatus(o.id, 'ACCEPTED');
                                  }}
                                  disabled={savingOrder === o.id || !paymentReady(o)}
                                  title={!paymentReady(o) ? 'Online payment is pending' : undefined}
                                >
                                  {savingOrder === o.id ? '…' : <CheckCircle className="h-3 w-3" />}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void updateOrderStatus(o.id, 'REJECTED');
                                  }}
                                  disabled={savingOrder === o.id}
                                >
                                  {savingOrder === o.id ? '…' : <XCircle className="h-3 w-3" />}
                                </Button>
                              </div>
                            )}
                            {o.vendorStatus !== 'PENDING' && (
                              <span className="text-[10px] text-neutral-400">View details</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>

            {/* Quick Actions + Top Items */}
            <Card className="lg:col-span-1">
              <div className="space-y-6">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 mb-4">Quick Actions</h2>
                  <div className="space-y-3">
                    <Button
                      onClick={() => navigate(`/vendor/restaurants/${selectedId}`)}
                      variant="primary"
                      className="w-full"
                    >
                      <Building2 className="h-4 w-4 mr-2" /> Manage Restaurant
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => setOrderFilter('all')}
                    >
                      <ShoppingCart className="h-4 w-4 mr-2" /> View All Orders
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => navigate(`/vendor/restaurants/${selectedId}/financials`)}
                    >
                      <DollarSign className="h-4 w-4 mr-2" /> View Financials
                    </Button>
                  </div>
                </div>

                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 mb-4">Top Selling Items</h2>
                  <div className="space-y-3">
                    {topItems.slice(0, 5).map((item) => (
                      <div key={item.name} className="flex items-center justify-between p-2 rounded-lg border border-neutral-100">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-neutral-600">{item.name}</span>
                        </div>
                        <span className="text-sm font-medium text-neutral-900">{item.quantity}</span>
                      </div>
                    ))}
                    {topItems.length === 0 && (
                      <div className="p-4 text-center text-neutral-500 text-sm">No items sold yet.</div>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
