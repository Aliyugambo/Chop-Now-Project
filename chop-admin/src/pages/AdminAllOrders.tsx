import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllOrders } from '../api';
import { getApiErrorMessage } from '../api/client';
import type { Order, OrderStatus } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { TableBody, TableCell, TableRow } from '../components/ui/Table';
import { ShoppingCart, DollarSign } from 'lucide-react';
import { useOrderSocket } from '../context/OrderSocketContext';

export default function AdminAllOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { onOrderCreated, onOrderStatusChanged } = useOrderSocket();

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getAllOrders();
        if (active) setOrders(data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load orders.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, []);

  // Real-time: new order created
  useEffect(() => {
    return onOrderCreated((order: any) => {
      setOrders((prev) => [order, ...prev]);
    });
  }, [onOrderCreated]);

  // Real-time: order status changed
  useEffect(() => {
    return onOrderStatusChanged((order: any) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: order.status, updatedAt: order.updatedAt } : o)),
      );
    });
  }, [onOrderStatusChanged]);

  const totalRevenue = orders.reduce((sum, o) => sum + (o.totalPrice || o.total || 0), 0);
  const completed = orders.filter((o) => o.status === 'DELIVERED').length;
  const pending = orders.filter((o) => o.status === 'PENDING').length;

  if (loading) return <div className="card p-6 text-center">Loading orders...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">All Orders</h1>
          <p className="text-sm text-neutral-500">Track all orders across every restaurant</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => window.location.reload()} size="sm">
            <DollarSign className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      {/* Financial summary */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <div className="p-4">
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Total Revenue</p>
            <p className="mt-1 text-2xl font-semibold text-neutral-900">₦{totalRevenue.toLocaleString()}</p>
          </div>
        </Card>
        <Card>
          <div className="p-4">
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Total Orders</p>
            <p className="mt-1 text-2xl font-semibold text-neutral-900">{orders.length}</p>
          </div>
        </Card>
        <Card>
          <div className="p-4">
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Completed</p>
            <p className="mt-1 text-2xl font-semibold text-green-600">{completed}</p>
          </div>
        </Card>
        <Card>
          <div className="p-4">
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Pending</p>
            <p className="mt-1 text-2xl font-semibold text-amber-600">{pending}</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Order #</th>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Restaurant</th>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Customer</th>
                <th className="text-center text-xs font-semibold text-neutral-500 uppercase pb-3">Status</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Total</th>
                <th className="text-center text-xs font-semibold text-neutral-500 uppercase pb-3">Paid</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Date</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Action</th>
              </tr>
            </thead>
            <TableBody>
              {orders.slice(0, 50).map((o) => (
                <TableRow
                  key={o.id}
                  className="border-b border-neutral-100 hover:bg-neutral-50 transition-colors cursor-pointer"
                  onClick={() => navigate(`/admin/orders/${o.id}`)}
                >
                  <TableCell className="font-medium text-neutral-900 text-sm">{o.orderNumber}</TableCell>
                  <TableCell className="text-sm text-neutral-600">{o.restaurant.name}</TableCell>
                  <TableCell className="text-sm text-neutral-600">Customer #{o.userId?.slice(-4) || '—'}</TableCell>
                  <TableCell className="text-sm">
                    <span className={`badge ${statusBadge(o.status)} text-[10px] px-2 py-1`}>
                      {o.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-right font-medium text-neutral-900">
                    ₦{(o.totalPrice || o.total || 0).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-sm text-center">
                    <span className="badge border-green-100 bg-green-50 text-green-700 text-[10px] px-2 py-1">
                      {o.payments?.some((p) => p.status === 'SUCCESSFUL') ? 'Yes' : 'No'}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-right text-neutral-500">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-sm text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/admin/restaurants/${o.restaurantId}/financials`)}
                    >
                      <ShoppingCart className="h-3 w-3 mr-1" /> Financials
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {orders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-neutral-500">
                    No orders found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function statusBadge(status: OrderStatus): string {
  switch (status) {
    case 'DELIVERED':
      return 'border-green-100 bg-green-50 text-green-700';
    case 'CANCELLED':
    case 'REJECTED':
      return 'border-red-100 bg-red-50 text-red-700';
    case 'PENDING':
      return 'border-amber-100 bg-amber-50 text-amber-700';
    case 'PREPARING':
    case 'OUT_FOR_DELIVERY':
    case 'CONFIRMED':
      return 'border-blue-100 bg-blue-50 text-blue-700';
    default:
      return 'border-neutral-100 bg-neutral-50 text-neutral-700';
  }
}
