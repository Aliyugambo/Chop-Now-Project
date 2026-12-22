import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listManagedRestaurants } from '../api/restaurants';
import { getApiErrorMessage } from '../api/client';
import type { Restaurant } from '../types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Building2 } from 'lucide-react';

export default function MyRestaurants() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void listManagedRestaurants()
      .then((data) => { if (active) setRestaurants(data); })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Could not load your restaurants.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <div className="card p-6">Loading your restaurants...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-neutral-900 flex items-center gap-2">
        <Building2 className="h-5 w-5" /> My restaurants
      </h2>

      {restaurants.length === 0 ? (
        <Card title="No restaurants yet">
          <p className="text-sm text-neutral-600">You don't manage any restaurants. Create one through the restaurant management flow.</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r) => (
            <Card key={r.id} className="group hover:border-brand-200 transition-border cursor-pointer" onClick={() => navigate(`/vendor/restaurants/${r.id}`)}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-neutral-900 group-hover:text-brand-600">{r.name}</h3>
                <span className={`badge ${statusBadgeClass(r.status)}`}>{r.status}</span>
              </div>
              <p className="text-sm text-neutral-600 mb-3">{r.city}, {r.state}</p>
              <div className="flex gap-2">
                <Button size="small" variant="secondary" onClick={(e) => { e.stopPropagation(); navigate(`/vendor/restaurants/${r.id}`); }}>View</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'ACTIVE': return 'border-green-100 bg-green-50 text-green-700';
    case 'PENDING': return 'border-amber-100 bg-amber-50 text-amber-700';
    case 'SUSPENDED': return 'border-red-100 bg-red-50 text-red-700';
    default: return 'border-neutral-100 bg-neutral-50 text-neutral-700';
  }
}
