import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { vendorOrderDetail, vendorUpdateOrderStatus } from '../api';
import { getApiErrorMessage } from '../api/client';
import type { Order, VendorStatus } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { ArrowLeft, ShoppingCart, CheckCircle, XCircle } from 'lucide-react';

type OrderStatusConfig = {
  label: string;
  color: string;
  badge: string;
};

const VENDOR_STATUS_CONFIG: Record<string, OrderStatusConfig> = {
  PENDING: { label: 'Pending', color: 'text-amber-600', badge: 'border-amber-100 bg-amber-50 text-amber-700' },
  ACCEPTED: { label: 'Accepted', color: 'text-blue-600', badge: 'border-blue-100 bg-blue-50 text-blue-700' },
  PREPARING: { label: 'Preparing', color: 'text-blue-600', badge: 'border-blue-100 bg-blue-50 text-blue-700' },
  READY_FOR_PICKUP: { label: 'Ready for pickup', color: 'text-indigo-600', badge: 'border-indigo-100 bg-indigo-50 text-indigo-700' },
  CANCELLED: { label: 'Cancelled', color: 'text-red-600', badge: 'border-red-100 bg-red-50 text-red-700' },
  REJECTED: { label: 'Rejected', color: 'text-red-600', badge: 'border-red-100 bg-red-50 text-red-700' },
};

export default function VendorOrderDetail() {
  const { id: restaurantId, orderId } = useParams<{ id: string; orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!restaurantId || !orderId) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await vendorOrderDetail(restaurantId, orderId);
        if (active) setOrder(data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load order details.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [restaurantId, orderId]);

  const updateStatus = async (status: VendorStatus) => {
    if (!restaurantId || !orderId || !order) return;
    setSaving(true);
    setNotice(null);
    try {
      const updated = await vendorUpdateOrderStatus(restaurantId, orderId, status);
      setOrder(updated);
      setNotice(`Order ${status.toLowerCase()}.`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update order status.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="card p-6 text-center">Loading order details...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;
  if (!order) return <div className="card p-6">Order not found.</div>;

  const statusConfig = VENDOR_STATUS_CONFIG[order.vendorStatus] ?? VENDOR_STATUS_CONFIG.PENDING;
  const itemTotal = order.items.reduce((sum, item) => sum + (item.totalPrice || item.price || 0) * item.quantity, 0);
  const paymentReady = order.payments?.every(
    (payment) => payment.method === 'CASH' || payment.status === 'SUCCESSFUL',
  ) ?? true;

  const canAccept = order.vendorStatus === 'PENDING' && paymentReady;
  const canReject = order.vendorStatus === 'PENDING';
  const canStartPreparing = order.vendorStatus === 'ACCEPTED';
  const canMarkReady = order.vendorStatus === 'PREPARING';
  const isTerminal = ['READY_FOR_PICKUP', 'CANCELLED', 'REJECTED'].includes(order.vendorStatus);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate(`/vendor/restaurants/${restaurantId}`)}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Orders
        </Button>
        <h2 className="text-lg font-semibold text-neutral-900">Order #{order.orderNumber}</h2>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>}

      {/* Order Header */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs font-semibold text-neutral-500 uppercase tracking-tighter">Order Number</p>
            <p className="text-base font-medium text-neutral-900">#{order.orderNumber}</p>
          </div>
          <span className={`badge ${statusConfig.badge} text-[10px] px-3 py-1.5`}>
            {statusConfig.label}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Customer</p>
            <p className="text-neutral-900">{order.user?.firstName} {order.user?.lastName}</p>
            <p className="text-xs text-neutral-500">{order.user?.email}</p>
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
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Date</p>
            <p className="text-neutral-900">{new Date(order.createdAt).toLocaleDateString()}</p>
            <p className="text-xs text-neutral-500">{new Date(order.createdAt).toLocaleTimeString()}</p>
          </div>
        </div>
      </Card>

      {/* Order Items */}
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
              </TableBody>
              <TableBody>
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

      {/* Order Actions */}
      {canAccept || canReject || canStartPreparing || canMarkReady || isTerminal ? (
        <Card>
          <div className="p-5">
            <h2 className="text-sm font-semibold text-neutral-900 mb-4">Order Action</h2>
            <p className="text-sm text-neutral-600 mb-4">
              Choose the next vendor action for this order.
            </p>
            {!paymentReady && order.vendorStatus === 'PENDING' ? (
              <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                Online payment is still pending. The order cannot be accepted until payment is successful.
              </p>
            ) : null}
            <div className="flex gap-3">
              {canAccept && (
                <Button
                  variant="primary"
                  onClick={() => updateStatus('ACCEPTED')}
                  disabled={saving || !paymentReady}
                  className="flex-1"
                >
                  {saving ? 'Confirming...' : <><CheckCircle className="h-4 w-4 mr-2" /> Accept Order</>}
                </Button>
              )}
              {canStartPreparing && (
                <Button
                  variant="primary"
                  onClick={() => updateStatus('PREPARING')}
                  disabled={saving}
                  className="flex-1"
                >
                  {saving ? 'Updating...' : 'Start Preparing'}
                </Button>
              )}
              {canMarkReady && (
                <Button
                  variant="primary"
                  onClick={() => updateStatus('READY_FOR_PICKUP')}
                  disabled={saving}
                  className="flex-1"
                >
                  {saving ? 'Updating...' : 'Mark Ready for Pickup'}
                </Button>
              )}
              {canReject && (
                <Button
                  variant="danger"
                  onClick={() => updateStatus('REJECTED')}
                  disabled={saving}
                  className="flex-1"
                >
                  {saving ? 'Rejecting...' : <><XCircle className="h-4 w-4 mr-2" /> Reject Order</>}
                </Button>
              )}
            </div>
            {isTerminal && (
              <p className="mt-4 text-xs text-neutral-500">
                This order is in a terminal status and cannot be modified.
              </p>
            )}
          </div>
        </Card>
      ) : null}

      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => navigate(`/vendor/restaurants/${restaurantId}`)}>
          Back to Orders
        </Button>
      </div>
    </div>
  );
}
