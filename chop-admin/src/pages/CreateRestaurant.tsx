import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRestaurant } from '../api/restaurants';
import { getApiErrorMessage } from '../api/client';
import { Building2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export default function CreateRestaurant() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    addressLine: '',
    city: '',
    state: '',
    phone: '',
    email: '',
    deliveryFee: '0',
    minimumOrder: '0',
    preparationTime: '30',
    isDeliveryAvailable: 'true',
    isPickupAvailable: 'true',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      await createRestaurant({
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
        logo: logoFile,
        coverImage: coverImageFile,
      });
      setNotice('Restaurant created successfully. It is pending admin approval.');
      setForm({
        name: '', slug: '', description: '', addressLine: '', city: '', state: '',
        phone: '', email: '', deliveryFee: '0', minimumOrder: '0',
        preparationTime: '30', isDeliveryAvailable: 'true', isPickupAvailable: 'true',
      });
      setLogoFile(null);
      setCoverImageFile(null);
      setTimeout(() => navigate('/vendor/restaurants'), 1500);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create restaurant.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-2">
        <Building2 className="h-5 w-5" />
        <h2 className="text-lg font-semibold text-neutral-900">Create Restaurant</h2>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      {notice && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>
      )}

      <Card title="Restaurant Details">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="label">Restaurant name</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Burger Palace"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="label">Slug</label>
              <input
                className="input"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="burger-palace-lagos"
                required
              />
              <p className="text-xs text-neutral-500">URL-friendly name for your restaurant</p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="label">Description</label>
            <textarea
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your restaurant..."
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
                placeholder="123 Main Street"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="label">City</label>
              <input
                className="input"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Lagos"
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
              placeholder="Lagos"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <label className="label">Phone number</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+2348012345678"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Email</label>
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="info@burgerpalace.com"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Delivery fee (₦)</label>
              <input
                className="input"
                type="number"
                value={form.deliveryFee}
                onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })}
                placeholder="500"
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
                placeholder="2000"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Preparation time (min)</label>
              <input
                className="input"
                type="number"
                value={form.preparationTime}
                onChange={(e) => setForm({ ...form, preparationTime: e.target.value })}
                placeholder="30"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
          </div>

          <Card title="Images" className="mt-4">
            <div className="space-y-4">
              <div>
                <label className="label">Logo</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setLogoFile(file);
                  }}
                />
                {logoFile && (
                  <p className="text-xs text-neutral-500">{logoFile.name} ({Math.round(logoFile.size / 1024)} KB)</p>
                )}
              </div>
              <div>
                <label className="label">Banner / Cover image</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setCoverImageFile(file);
                  }}
                />
                {coverImageFile && (
                  <p className="text-xs text-neutral-500">{coverImageFile.name} ({Math.round(coverImageFile.size / 1024)} KB)</p>
                )}
              </div>
              <p className="text-xs text-neutral-500">JPEG, PNG, or WebP; maximum 5 MB each.</p>
            </div>
          </Card>

          <div className="flex gap-3 pt-4">
            <Button type="submit" disabled={loading} variant="primary">
              {loading ? 'Creating...' : 'Create Restaurant'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/vendor/restaurants')}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
