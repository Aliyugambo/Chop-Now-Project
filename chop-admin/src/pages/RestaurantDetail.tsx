import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getRestaurant, updateRestaurant } from '../api/restaurants';
import { getApiErrorMessage } from '../api/client';
import type { Restaurant } from '../types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ArrowLeft, MapPin } from 'lucide-react';
export default function RestaurantDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void getRestaurant(id)
      .then((data) => { if (active) setRestaurant(data); })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Could not load restaurant.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const toggleStatus = async () => {
    if (!restaurant) return;
    setSaving(true);
    setError(null);
    try {
      const newStatus = restaurant.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      const updated = await updateRestaurant(restaurant.id, { isOpen: newStatus === 'ACTIVE' });
      setRestaurant(updated);
      setNotice(`Restaurant ${newStatus.toLowerCase()}.`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update restaurant status.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="card p-6">Loading restaurant...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;
  if (!restaurant) return <div className="card p-6">Restaurant not found.</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="small" onClick={() => navigate('/vendor/restaurants')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
        <h2 className="text-lg font-semibold text-neutral-900">{restaurant.name}</h2>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>}

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter">Name</p>
            <p className="text-neutral-900">{restaurant.name}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter">Slug</p>
            <p className="text-neutral-900">{restaurant.slug}</p>
          </div>
          <div className="col-span-2">
            <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter">Description</p>
            <p className="text-neutral-600">{restaurant.description || 'No description'}</p>
          </div>
          <div className="col-span-2">
            <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter">Address</p>
            <p className="flex items-center gap-2 text-neutral-600">
              <MapPin className="h-4 w-4" /> {restaurant.addressLine}, {restaurant.city}, {restaurant.state}
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter">Phone</p>
            <p className="text-neutral-600">{restaurant.phone || 'Not provided'}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter">Email</p>
            <p className="text-neutral-600">{restaurant.email || 'Not provided'}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter">Delivery Fee</p>
            <p className="text-neutral-600">₦{restaurant.deliveryFee?.toLocaleString() || '0'}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter">Minimum Order</p>
            <p className="text-neutral-600">₦{restaurant.minimumOrder?.toLocaleString() || '0'}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter">Prep Time</p>
            <p className="text-neutral-600">{restaurant.preparationTime} minutes</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter mb-2">Status</p>
          <span className={`badge ${statusBadgeClass(restaurant.status)}`}>
            {restaurant.status}
          </span>
          <p className="mt-2 text-xs text-neutral-500">
            Admin approval controls this status. PENDING restaurants are not available to customers.
          </p>
        </Card>
        <Card>
          <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter mb-2">Delivery</p>
          <span className={`badge ${restaurant.isDeliveryAvailable ? 'border-green-100 bg-green-50 text-green-700' : 'border-neutral-100 bg-neutral-50 text-neutral-700'}`}>
            {restaurant.isDeliveryAvailable ? 'Available' : 'Not available'}
          </span>
        </Card>
        <Card>
          <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter mb-2">Pickup</p>
          <span className={`badge ${restaurant.isPickupAvailable ? 'border-green-100 bg-green-50 text-green-700' : 'border-neutral-100 bg-neutral-50 text-neutral-700'}`}>
            {restaurant.isPickupAvailable ? 'Available' : 'Not available'}
          </span>
        </Card>
      </div>

      <Card>
        <p className="text-sm font-medium text-neutral-500 uppercase tracking-tighter mb-2">
          Operating state
        </p>
        <span className={`badge ${restaurant.isOpen ? 'border-green-100 bg-green-50 text-green-700' : 'border-neutral-100 bg-neutral-50 text-neutral-700'}`}>
          {restaurant.isOpen ? 'Open for orders' : 'Closed for orders'}
        </span>
        <p className="mt-2 text-xs text-neutral-500">
          The vendor controls this open/closed state. An approved restaurant can be closed temporarily without changing its admin approval status.
        </p>
      </Card>

      <div className="flex gap-3 flex-wrap">
        <Button
          onClick={toggleStatus}
          disabled={saving}
          variant={restaurant.isOpen ? 'danger' : 'primary'}
        >
          {saving ? 'Updating...' : restaurant.isOpen ? 'Close Restaurant' : 'Open Restaurant'}
        </Button>
        <Button variant="secondary" onClick={() => navigate(`/vendor/restaurants/${id}/edit`)}>
          Edit Details
        </Button>
        <Button variant="secondary" onClick={() => navigate(`/vendor/restaurants/${id}/staff`)}>
          Manage Staff
        </Button>
        <Button variant="secondary" onClick={() => navigate(`/vendor/restaurants/${id}/menus`)}>
          Manage Menus
        </Button>
        <Button variant="secondary" onClick={() => navigate('/vendor/restaurants')}>
          Back to list
        </Button>
      </div>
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
