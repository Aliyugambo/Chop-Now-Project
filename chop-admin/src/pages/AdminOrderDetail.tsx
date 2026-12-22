import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAdminOrder } from '../api/admin';
import { getApiErrorMessage } from '../api/client';
import type { Order } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { ArrowLeft, ShoppingCart } from 'lucide-react';

const ORDER_STATUS_CONFIG: Record<string, string> = {
  PENDING: 'border-amber-100 bg-amber-50 text-amber-700',
  CONFIRMED: 'border-blue-100 bg-blue-50 text-blue-700',
  PREPARING: 'border-blue-100 bg-blue-50 text-blue-700',
  OUT_FOR_DELIVERY: 'border-indigo-100 bg-indigo-50 text-indigo-700',
  DELIVERED: 'border-green-100 bg-green-50 text-green-700',
  CANCELLED: 'border-red-100 bg-red-50 text-red-700',
  REJECTED: 'border-red-100 bg-red-50 text-red-700',
};

export default function AdminOrderDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const orderId = id || '';
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getAdminOrder(orderId);
        if (active) setOrder(data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load order details.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [orderId]);

  if (loading) return <div className="card p-6 text-center">Loading order details...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;
  if (!order) return <div className="card p-6">Order not found.</div>;

  const badgeClass = ORDER_STATUS_CONFIG[order.status] ?? ORDER_STATUS_CONFIG.PENDING;
  const itemTotal = order.items.reduce((sum, item) => sum + (item.totalPrice || item.price || 0) * item.quantity, 0);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/admin/orders')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Orders
        </Button>
        <h2 className="text-lg font-semibold text-neutral-900">Order #{order.orderNumber}</h2>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Order Number</p>
            <p className="text-base font-medium text-neutral-900">#{order.orderNumber}</p>
          </div>
          <span className={`badge ${badgeClass} text-[10px] px-3 py-1.5`}>
            {order.status}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Customer</p>
            <p className="text-neutral-900">{order.user?.firstName} {order.user?.lastName}</p>
            <p className="text-xs text-neutral-500">{order.user?.email}</p>
            <p className="text-xs text-neutral-500">{order.user?.phone || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Restaurant</p>
            <p className="text-neutral-900">{order.restaurant.name}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Total</p>
            <p className="text-lg font-semibold text-neutral-900">₦{(order.totalPrice || order.total || 0).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Payment</p>
            <p className="text-neutral-900">{order.payments?.[0]?.method || '—'}</p>
            <p className="text-xs text-neutral-500">{order.payments?.[0]?.status || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Vendor</p>
            <p className="text-neutral-900">{order.vendorStatus || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Delivery</p>
            <p className="text-neutral-900">{order.delivery?.status || 'Not created'}</p>
            <p className="text-xs text-neutral-500">
              {order.delivery?.rider ? `Rider ${order.delivery.rider.status}` : 'No rider assigned'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Date</p>
            <p className="text-neutral-900">{new Date(order.createdAt).toLocaleDateString()}</p>
            <p className="text-xs text-neutral-500">{new Date(order.createdAt).toLocaleTimeString()}</p>
          </div>
        </div>
      </Card>

      <Card>
        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-neutral-900">Order Items</h2>
            <ShoppingCart className="h-4 w-4 text-neutral-400" />
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-1/3">Item</TableHead>
                  <TableHead className="w-1/6 text-center">Qty</TableHead>
                  <TableHead className="w-1/4 text-right">Unit Price</TableHead>
                  <TableHead className="w-1/4 text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id} className="border-b border-neutral-100 hover:bg-neutral-50 transition-colors">
                    <TableCell className="py-4 text-sm text-neutral-900">{item.name}</TableCell>
                    <TableCell className="py-4 text-sm text-center text-neutral-600">{item.quantity}</TableCell>
                    <TableCell className="py-4 text-sm text-right text-neutral-600">
                      ₦{(item.price || item.totalPrice / item.quantity).toLocaleString()}
                    </TableCell>
                    <TableCell className="py-4 text-sm text-right font-medium text-neutral-900">
                      ₦{item.totalPrice.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-neutral-50">
                  <TableCell colSpan={3} className="py-4 text-right font-semibold text-neutral-900">
                    Order Total:
                  </TableCell>
                  <TableCell className="py-4 text-right font-semibold text-neutral-900">
                    ₦{itemTotal.toLocaleString()}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => navigate('/admin/orders')}>
          Back to Orders
        </Button>
      </div>
    </div>
  );
}
