import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getRestaurant, updateRestaurant, deleteRestaurant } from '../api/restaurants';
import { getApiErrorMessage } from '../api/client';
import { ArrowLeft, Save, Phone, Mail } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export default function EditRestaurant() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void getRestaurant(id)
      .then((data: any) => { if (active) setRestaurant(data.data); })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Could not load restaurant.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (restaurant) {
      setForm({
        name: restaurant.name,
        slug: restaurant.slug,
        description: restaurant.description || '',
        addressLine: restaurant.addressLine,
        city: restaurant.city,
        state: restaurant.state,
        phone: restaurant.phone || '',
        email: restaurant.email || '',
        deliveryFee: String(restaurant.deliveryFee || 0),
        minimumOrder: String(restaurant.minimumOrder || 0),
        preparationTime: String(restaurant.preparationTime || 30),
        isDeliveryAvailable: String(restaurant.isDeliveryAvailable),
        isPickupAvailable: String(restaurant.isPickupAvailable),
        isOpen: String(restaurant.isOpen),
      });
    }
  }, [restaurant]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const parsedInput = {
        name: form.name,
        slug: form.slug,
        description: form.description || undefined,
        addressLine: form.addressLine,
        city: form.city,
        state: form.state,
        phone: form.phone || undefined,
        email: form.email || undefined,
        deliveryFee: parseFloat(form.deliveryFee || '0'),
        minimumOrder: parseFloat(form.minimumOrder || '0'),
        preparationTime: parseInt(form.preparationTime || '30', 10),
        isDeliveryAvailable: form.isDeliveryAvailable === 'true',
        isPickupAvailable: form.isPickupAvailable === 'true',
        isOpen: form.isOpen === 'true',
      };
      await updateRestaurant(id!, parsedInput);
      setNotice('Restaurant updated successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update restaurant.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this restaurant? This cannot be undone.')) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteRestaurant(id!);
      navigate('/vendor/restaurants');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete restaurant.'));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className="card p-6">Loading restaurant...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;
  if (!restaurant) return <div className="card p-6">Restaurant not found.</div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="small" onClick={() => navigate('/vendor/restaurants')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
        </div>
        <h2 className="text-lg font-semibold text-neutral-900">Edit Restaurant</h2>
        <Button onClick={handleDelete} disabled={deleting} variant="danger">
          {deleting ? 'Deleting...' : 'Delete Restaurant'}
        </Button>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>}

      <Card title="Restaurant Details">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="label">Restaurant name</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="label">Slug</label>
              <input
                className="input"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="label">Description</label>
            <textarea
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="label">Address line</label>
              <input
                className="input"
                value={form.addressLine}
                onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="label">City</label>
              <input
                className="input"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="label">State</label>
            <input
              className="input"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <label className="label">Phone</label>
              <div className="flex items-center">
                <Phone className="h-4 w-4 text-neutral-400 mr-2" />
                <input
                  className="input pl-8"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="label">Email</label>
              <div className="flex items-center">
                <Mail className="h-4 w-4 text-neutral-400 mr-2" />
                <input
                  className="input pl-8"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="label">Delivery fee (₦)</label>
              <input
                className="input"
                type="number"
                value={form.deliveryFee}
                onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="label">Minimum order (₦)</label>
              <input
                className="input"
                type="number"
                value={form.minimumOrder}
                onChange={(e) => setForm({ ...form, minimumOrder: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="label">Preparation time (min)</label>
              <input
                className="input"
                type="number"
                value={form.preparationTime}
                onChange={(e) => setForm({ ...form, preparationTime: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <label className="label">Delivery available</label>
              <select
                className="input"
                value={form.isDeliveryAvailable}
                onChange={(e) => setForm({ ...form, isDeliveryAvailable: e.target.value })}
              >
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="label">Pickup available</label>
              <select
                className="input"
                value={form.isPickupAvailable}
                onChange={(e) => setForm({ ...form, isPickupAvailable: e.target.value })}
              >
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="label">Restaurant open</label>
              <select
                className="input"
                value={form.isOpen}
                onChange={(e) => setForm({ ...form, isOpen: e.target.value })}
              >
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" disabled={saving} variant="primary">
              <Save className="h-4 w-4 mr-2" /> Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
