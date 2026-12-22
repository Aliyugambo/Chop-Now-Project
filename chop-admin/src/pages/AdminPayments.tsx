import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '../api/client';
import { Card, StatCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { TableBody, TableCell, TableHead, TableRow } from '../components/ui/Table';
import { Clock, AlertCircle, CheckCircle, CreditCard, XCircle } from 'lucide-react';
import { useOrderSocket } from '../context/OrderSocketContext';

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Successful', value: 'SUCCESSFUL' },
  { label: 'Failed', value: 'FAILED' },
  { label: 'Refunded', value: 'REFUNDED' },
];

const STATUS_BADGE: Record<string, string> = {
  PENDING: 'border-amber-100 bg-amber-50 text-amber-700',
  SUCCESSFUL: 'border-green-100 bg-green-50 text-green-700',
  FAILED: 'border-red-100 bg-red-50 text-red-700',
  REFUNDED: 'border-neutral-100 bg-neutral-50 text-neutral-700',
};

export default function AdminPayments() {
  const [payments, setPayments] = useState<Array<any>>([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string>('');

  const { onPaymentConfirmed } = useOrderSocket();

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/payments?filter=${filter}&limit=50`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('chop-admin-access-token')}`,
          },
        });
        if (!active) return;
        const json = await res.json();
        if (json.success) {
          setPayments(json.data || []);
          setTotal(json.total || 0);
        } else {
          setError(json.message || 'Failed to load payments');
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load payments.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [filter]);

  // Real-time: payment confirmed by admin
  useEffect(() => {
    return onPaymentConfirmed((payment: any) => {
      setPayments((prev) =>
        prev.map((p) => (p.id === payment.id ? { ...p, status: payment.status, paidAt: payment.paidAt } : p)),
      );
    });
  }, [onPaymentConfirmed]);

  const confirmPayment = async (paymentId: string) => {
    setConfirming(paymentId);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/payments/${paymentId}/confirm`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('chop-admin-access-token')}`,
        },
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.message || 'Failed to confirm payment');
      }
      const json = await res.json();
      setPayments((prev) =>
        prev.map((p) => (p.id === paymentId ? json.data : p)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm payment.');
    } finally {
      setConfirming('');
    }
  };

  const pendingCount = payments.filter((p) => p.status === 'PENDING').length;

  if (loading) return <div className="card p-6 text-center">Loading payments...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Payments</h1>
          <p className="text-sm text-neutral-500">Manage and confirm customer payments</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => window.location.reload()} size="sm">
            <Clock className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Payments"
          value={total}
          icon={<CreditCard className="h-5 w-5 text-neutral-500" />}
          trend="All payments"
          trendType="neutral"
        />
        <StatCard
          label="Pending Confirmation"
          value={pendingCount}
          icon={<AlertCircle className="h-5 w-5 text-amber-500" />}
          trend="Requires action"
          trendType={pendingCount > 0 ? 'negative' : 'neutral'}
        />
        <StatCard
          label="Successful"
          value={payments.filter((p) => p.status === 'SUCCESSFUL').length}
          icon={<CheckCircle className="h-5 w-5 text-green-500" />}
          trend="Confirmed"
          trendType="positive"
        />
        <StatCard
          label="Failed"
          value={payments.filter((p) => p.status === 'FAILED').length}
          icon={<XCircle className="h-5 w-5 text-red-500" />}
          trend="Failed payments"
          trendType="negative"
        />
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              filter === f.value
                ? 'bg-brand-600 text-white'
                : 'border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Payments table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <TableHead className="w-24">Reference</TableHead>
                <TableHead className="w-32">Customer</TableHead>
                <TableHead>Restaurant</TableHead>
                <TableHead className="w-24">Order #</TableHead>
                <TableHead className="w-24">Amount</TableHead>
                <TableHead className="w-20">Method</TableHead>
                <TableHead className="w-24">Status</TableHead>
                <TableHead className="w-24">Action</TableHead>
              </tr>
            </thead>
            <TableBody>
              {payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-neutral-500">
                    No payments found.
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((p) => (
                  <TableRow key={p.id} className="border-b border-neutral-100 hover:bg-neutral-50 transition-colors">
                    <TableCell className="font-medium text-neutral-900 text-sm truncate max-w-[120px]">
                      {p.reference}
                    </TableCell>
                    <TableCell className="text-sm text-neutral-600">
                      {p.order?.user?.firstName} {p.order?.user?.lastName}
                    </TableCell>
                    <TableCell className="text-sm text-neutral-600 truncate max-w-[120px]">
                      {p.order?.restaurant?.name || '—'}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-neutral-900">
                      #{p.order?.orderNumber}
                    </TableCell>
                    <TableCell className="text-sm text-right font-medium text-neutral-900">
                      ₦{p.amount.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-sm text-center text-neutral-600">
                      {p.method}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className={`badge ${STATUS_BADGE[p.status] ?? 'border-neutral-100 bg-neutral-50 text-neutral-700'} text-[10px] px-2 py-1`}>
                        {p.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-center">
                      {p.status === 'PENDING' && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => confirmPayment(p.id)}
                        disabled={confirming === p.id}
                      >
                        {confirming === p.id
                          ? 'Confirming...'
                          : <><CheckCircle className="h-3 w-3 mr-1" /> Confirm</>}
                      </Button>
                    )}
                      {p.status !== 'PENDING' && (
                        <span className="text-[10px] text-neutral-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </table>
        </div>
      </Card>
    </div>
  );
}
