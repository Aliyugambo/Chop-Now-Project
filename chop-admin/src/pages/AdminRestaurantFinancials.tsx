import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getRestaurantFinancials, getRestaurant } from '../api';
import { getApiErrorMessage } from '../api/client';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DollarSign, ShoppingCart, ArrowLeft, Building2, CreditCard } from 'lucide-react';

type Financials = {
  totalOrders: number;
  totalRevenue: number;
  completedOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
  ordersByStatus: Array<{ status: string; count: number; revenue: number }>;
  monthlyRevenue: Array<{ month: string; revenue: number; orders: number }>;
};

export default function AdminRestaurantFinancials() {
  const navigate = useNavigate();
  const { id } = useParams();
  const restaurantId = id || '';
  const [restaurant, setRestaurant] = useState<{ id: string; name: string } | null>(null);
  const [financials, setFinancials] = useState<Financials | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [rest, fin] = await Promise.all([
          getRestaurant(restaurantId),
          getRestaurantFinancials(restaurantId),
        ]);
        if (active) setRestaurant(rest);
        if (active) setFinancials(fin);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load financials.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [restaurantId]);

  if (loading) return <div className="card p-6 text-center">Loading financials...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;
  if (!financials || !restaurant) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate('/admin/restaurants')}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div>
            <h1 className="text-xl font-semibold text-neutral-900">{restaurant.name}</h1>
            <p className="text-sm text-neutral-500">Financial records &amp; order tracking</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => window.location.reload()} size="sm">
            <DollarSign className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <Card>
          <div className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Total Revenue</p>
                <p className="mt-1 text-2xl font-semibold text-neutral-900">₦{financials.totalRevenue.toLocaleString()}</p>
              </div>
              <Building2 className="h-6 w-6 text-brand-600" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Total Orders</p>
                <p className="mt-1 text-2xl font-semibold text-neutral-900">{financials.totalOrders}</p>
              </div>
              <ShoppingCart className="h-6 w-6 text-brand-600" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Completed</p>
                <p className="mt-1 text-2xl font-semibold text-green-600">{financials.completedOrders}</p>
              </div>
              <CreditCard className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-tighter">Avg Order Value</p>
                <p className="mt-1 text-2xl font-semibold text-neutral-900">
                  ₦{financials.averageOrderValue.toLocaleString()}
                </p>
              </div>
              <DollarSign className="h-6 w-6 text-brand-600" />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Orders by status */}
        <Card>
          <div className="p-5">
            <h2 className="text-sm font-semibold text-neutral-900 mb-4">Orders by Status</h2>
            <div className="space-y-3">
              {financials.ordersByStatus.map((s) => {
                return (
                  <div key={s.status} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`badge ${statusBadge(s.status)} text-[10px] px-2 py-1 shrink-0`}>
                        {s.status}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-neutral-900">{s.count}</p>
                      <p className="text-xs text-neutral-500">₦{s.revenue.toLocaleString()}</p>
                    </div>
                  </div>
                );
              })}
              {financials.ordersByStatus.length === 0 && (
                <p className="text-sm text-neutral-500 text-center py-4">No status breakdown.</p>
              )}
            </div>
          </div>
        </Card>

        {/* Monthly revenue */}
        <Card>
          <div className="p-5">
            <h2 className="text-sm font-semibold text-neutral-900 mb-4">Monthly Revenue</h2>
            <div className="space-y-3">
              {financials.monthlyRevenue.map((m) => (
                <div key={m.month} className="flex items-center justify-between">
                  <div className="text-sm text-neutral-900">{m.month}</div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-neutral-900">₦{m.revenue.toLocaleString()}</p>
                    <p className="text-xs text-neutral-500">{m.orders} orders</p>
                  </div>
                </div>
              ))}
              {financials.monthlyRevenue.length === 0 && (
                <p className="text-sm text-neutral-500 text-center py-4">No monthly data.</p>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function statusBadge(status: string): string {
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
