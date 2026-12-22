import { useEffect, useState } from 'react';
import { deleteRestaurant, listManagedRestaurants, updateRestaurantStatus } from '../api/restaurants';
import { getApiErrorMessage } from '../api/client';
import type { Restaurant } from '../types';
import { Button } from '../components/ui/Button';
import { Building2 } from 'lucide-react';

export default function AdminRestaurants() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void listManagedRestaurants()
      .then((data) => { if (active) setRestaurants(data); })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Could not load restaurants.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const setStatus = async (id: string, status: string, reason: string) => {
    setWorkingId(id);
    setError(null);
    try {
      await updateRestaurantStatus(id, { status, reason });
      setRestaurants((curr) => curr.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update restaurant status.'));
    } finally {
      setWorkingId(null);
    }
  };

  const removeRestaurant = async (restaurant: Restaurant) => {
    if (!window.confirm(`Delete ${restaurant.name}? It will be hidden from customers and no longer be manageable.`)) {
      return;
    }
    setWorkingId(restaurant.id);
    setError(null);
    setNotice(null);
    try {
      await deleteRestaurant(restaurant.id);
      setRestaurants((current) => current.filter((item) => item.id !== restaurant.id));
      setNotice('Restaurant deleted successfully.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete restaurant.'));
    } finally {
      setWorkingId(null);
    }
  };

  if (loading) return <div className="card p-6">Loading restaurants...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-neutral-900 flex items-center gap-2">
        <Building2 className="h-5 w-5" /> Restaurant reviews
      </h2>
      <p className="text-sm text-neutral-600">Approve or suspend restaurants pending review.</p>
      {notice ? <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div> : null}

      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Restaurant</th>
              <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Location</th>
              <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Status</th>
              <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {restaurants.map((r) => (
              <tr key={r.id} className="border-b border-neutral-100">
                <td className="py-4">
                  <div className="font-medium text-neutral-900">{r.name}</div>
                  <div className="text-sm text-neutral-500">{r.slug}</div>
                </td>
                <td className="py-4 text-sm text-neutral-600">{r.city}, {r.state}</td>
                <td className="py-4">
                  <span className={`badge ${statusBadgeClass(r.status)}`}>{r.status}</span>
                </td>
                <td className="py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="small"
                      variant="primary"
                      onClick={() => setStatus(r.id, 'ACTIVE', 'Approved via admin dashboard')}
                      disabled={workingId === r.id || r.status === 'ACTIVE'}
                    >
                      {workingId === r.id ? '...' : 'Approve'}
                    </Button>
                    <Button
                      size="small"
                      variant="danger"
                      onClick={() => setStatus(r.id, 'SUSPENDED', 'Suspended via admin dashboard')}
                      disabled={workingId === r.id}
                    >
                      Suspend
                    </Button>
                    <Button
                      size="small"
                      variant="danger"
                      onClick={() => void removeRestaurant(r)}
                      disabled={workingId === r.id}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {restaurants.length === 0 && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-neutral-500">
                  No restaurants found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'ACTIVE': return 'border-green-100 bg-green-50 text-green-700';
    case 'PENDING': return 'border-amber-100 bg-amber-50 text-amber-700';
    case 'SUSPENDED': return 'border-red-100 bg-red-50 text-red-700';
    case 'INACTIVE': return 'border-neutral-100 bg-neutral-50 text-neutral-700';
    default: return 'border-neutral-100 bg-neutral-50 text-neutral-700';
  }
}
