import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { listMenuItems, createMenuItem, updateMenuItem, deleteMenuItem } from '../api/menu-items';
import { getApiErrorMessage } from '../api/client';
import { ArrowLeft, Edit2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export default function MenuItems() {
  const { id, categoryId } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [newItem, setNewItem] = useState({
    name: '',
    description: '',
    price: '',
  });
  const [newImage, setNewImage] = useState<File | null>(null);

  useEffect(() => {
    if (!id || !categoryId) return;
    let active = true;
    void listMenuItems(id!, categoryId!)
      .then((result: any) => { if (active) setItems(Array.isArray(result) ? result : (result.data || [])); })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Could not load items.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, categoryId]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createMenuItem(id!, categoryId!, {
        name: newItem.name,
        description: newItem.description || undefined,
        price: parseFloat(newItem.price || '0'),
        image: newImage,
      });
      setNewItem({ name: '', description: '', price: '' });
      setNewImage(null);
      setNotice('Menu item created successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
      const result = await listMenuItems(id!, categoryId!);
      setItems(Array.isArray(result) ? result : (result.data || []));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create item.'));
    } finally {
      setSaving(false);
    }
  };

  const updateItem = async (itemId: string, e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const formData = new FormData(e.currentTarget as HTMLFormElement);
      await updateMenuItem(id!, itemId, {
        name: String(formData.get('name') ?? ''),
        description: String(formData.get('description') ?? ''),
        price: parseFloat(String(formData.get('price') ?? '0')),
        image: undefined,
      });
      setEditing(null);
      setNotice('Menu item updated successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
      const result = await listMenuItems(id!, categoryId!);
      setItems(Array.isArray(result) ? result : (result.data || []));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update item.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (itemId: string) => {
    if (!window.confirm('Delete this menu item?')) return;
    setDeleting(itemId);
    setError(null);
    try {
      await deleteMenuItem(id!, itemId);
      setNotice('Menu item deleted successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
      const result = await listMenuItems(id!, categoryId!);
      setItems(Array.isArray(result) ? result : (result.data || []));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete item.'));
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <div className="card p-6">Loading items...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="small" onClick={() => navigate(`/vendor/restaurants/${id}/menus`)}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Categories
          </Button>
        </div>
        <h2 className="text-lg font-semibold text-neutral-900">Menu Items</h2>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>}

      <Card title="Add New Menu Item">
        <form onSubmit={create} className="space-y-4 max-w-md">
          <div className="space-y-2">
            <label className="label">Item name</label>
            <input
              className="input"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              placeholder="Classic Cheeseburger"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="label">Description</label>
            <input
              className="input"
              value={newItem.description}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
              placeholder="Describe this item..."
            />
          </div>
          <div className="space-y-2">
            <label className="label">Price (₦)</label>
            <input
              className="input"
              type="number"
              value={newItem.price}
              onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
              placeholder="4500"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="label">Image</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setNewImage(file);
              }}
            />
            {newImage && (
              <p className="text-xs text-neutral-500">{newImage.name} ({Math.round(newImage.size / 1024)} KB)</p>
            )}
            <p className="text-xs text-neutral-500">JPEG, PNG, or WebP; maximum 5 MB.</p>
          </div>
          <Button type="submit" disabled={saving || !newItem.name || !newItem.price} variant="primary">
            {saving ? 'Creating...' : 'Create Item'}
          </Button>
        </form>
      </Card>

      <Card title="Your Items">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Name</th>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Description</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Price</th>
                <th className="text-center text-xs font-semibold text-neutral-500 uppercase pb-3">Status</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-neutral-500">
                    No items yet. Add your first item above.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="border-b border-neutral-100">
                    <td className="py-4 font-medium text-neutral-900">{item.name}</td>
                    <td className="py-4 text-sm text-neutral-600">{item.description || '—'}</td>
                    <td className="py-4 text-right text-sm font-medium text-neutral-900">
                      ₦{item.price?.toLocaleString?.() || '0'}
                    </td>
                    <td className="py-4 text-center">
                      <span className={`badge ${item.status === 'AVAILABLE' ? 'border-green-100 bg-green-50 text-green-700' : 'border-neutral-100 bg-neutral-50 text-neutral-700'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex items-center gap-2">
                        {editing === item.id ? (
                          <form onSubmit={(e) => updateItem(item.id, e)} className="flex gap-2">
                            <input
                              className="input input-sm"
                              defaultValue={item.name}
                              name="name"
                            />
                            <input
                              className="input input-sm"
                              type="number"
                              defaultValue={item.price}
                              name="price"
                            />
                            <Button type="submit" size="small" variant="primary" disabled={saving}>
                              {saving ? '...' : 'Save'}
                            </Button>
                            <Button
                              type="button"
                              size="small"
                              variant="ghost"
                              onClick={() => setEditing(null)}
                            >
                              Cancel
                            </Button>
                          </form>
                        ) : (
                          <>
                            <Button
                              size="small"
                              variant="secondary"
                              onClick={() => setEditing(item.id)}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="small"
                              variant="danger"
                              disabled={deleting === item.id}
                              onClick={() => remove(item.id)}
                            >
                              {deleting === item.id ? '...' : 'Delete'}
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
