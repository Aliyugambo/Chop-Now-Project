import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, DollarSign, ShoppingCart } from 'lucide-react';
import { getRestaurant, vendorFinancials, type VendorFinancials as Financials } from '../api';
import { getApiErrorMessage } from '../api/client';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import type { Restaurant } from '../types';

export default function VendorFinancials() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [financials, setFinancials] = useState<Financials | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const restaurantId = id;
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [restaurantResult, financialsResult] = await Promise.all([
          getRestaurant(restaurantId),
          vendorFinancials(restaurantId, { filter: 'all' }),
        ]);
        if (active) {
          setRestaurant(restaurantResult);
          setFinancials(financialsResult);
        }
      } catch (loadError) {
        if (active) setError(getApiErrorMessage(loadError, 'Could not load financials.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="card p-6 text-center">Loading financials...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;
  if (!restaurant || !financials) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => navigate('/vendor')}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to dashboard
        </Button>
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">{restaurant.name} financials</h1>
          <p className="text-sm text-neutral-500">All-time restaurant revenue and order performance</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Revenue" value={`₦${financials.totalRevenue.toLocaleString()}`} icon={<DollarSign />} />
        <MetricCard label="Total Orders" value={financials.totalOrders.toLocaleString()} icon={<ShoppingCart />} />
        <MetricCard label="Completed" value={financials.completedOrders.toLocaleString()} icon={<CreditCard />} />
        <MetricCard label="Average Order" value={`₦${financials.averageOrderValue.toLocaleString()}`} icon={<DollarSign />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="p-5">
            <h2 className="text-sm font-semibold text-neutral-900 mb-4">Orders by Status</h2>
            <div className="space-y-3">
              {financials.ordersByStatus.map((row) => (
                <div key={row.status} className="flex items-center justify-between">
                  <span className="text-sm text-neutral-700">{row.status}</span>
                  <div className="text-right">
                    <p className="text-sm font-medium text-neutral-900">{row.count} orders</p>
                    <p className="text-xs text-neutral-500">₦{row.revenue.toLocaleString()}</p>
                  </div>
                </div>
              ))}
              {financials.ordersByStatus.length === 0 ? (
                <p className="text-sm text-neutral-500">No order data.</p>
              ) : null}
            </div>
          </div>
        </Card>

        <Card>
          <div className="p-5">
            <h2 className="text-sm font-semibold text-neutral-900 mb-4">Monthly Revenue</h2>
            <div className="space-y-3">
              {financials.monthlyRevenue.map((row) => (
                <div key={row.month} className="flex items-center justify-between">
                  <span className="text-sm text-neutral-700">{row.month}</span>
                  <div className="text-right">
                    <p className="text-sm font-medium text-neutral-900">₦{row.revenue.toLocaleString()}</p>
                    <p className="text-xs text-neutral-500">{row.orders} orders</p>
                  </div>
                </div>
              ))}
              {financials.monthlyRevenue.length === 0 ? (
                <p className="text-sm text-neutral-500">No monthly data.</p>
              ) : null}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <Card>
      <div className="p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase text-neutral-500">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900">{value}</p>
        </div>
        <span className="text-brand-600">{icon}</span>
      </div>
    </Card>
  );
}
