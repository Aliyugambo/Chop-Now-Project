import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { listMenuCategories, createMenuCategory, deleteMenuCategory } from '../api/menu-categories';
import { getApiErrorMessage } from '../api/client';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export default function MenuCategories() {
  const { id, menuId } = useParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  useEffect(() => {
    if (!id || !menuId) return;
    let active = true;
    void listMenuCategories(id!, menuId!)
      .then((data: any) => { if (active) setCategories(data); })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Could not load categories.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, menuId]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createMenuCategory(id!, menuId!, { name: newCatName, description: newCatDesc || undefined });
      setNewCatName('');
      setNewCatDesc('');
      setNotice('Category created successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
      const data = await listMenuCategories(id!, menuId!);
      setCategories(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create category.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (catId: string) => {
    if (!window.confirm('Delete this category? All items under it will also be removed.')) return;
    setDeleting(catId);
    setError(null);
    try {
      await deleteMenuCategory(id!, catId);
      setNotice('Category deleted successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
      const data = await listMenuCategories(id!, menuId!);
      setCategories(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete category.'));
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <div className="card p-6">Loading categories...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="small" onClick={() => navigate(`/vendor/restaurants/${id}/menus`)}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Menus
          </Button>
        </div>
        <h2 className="text-lg font-semibold text-neutral-900">Menu Categories</h2>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>}

      <Card title="Create New Category">
        <form onSubmit={create} className="space-y-4 max-w-md">
          <div className="space-y-2">
            <label className="label">Category name</label>
            <input
              className="input"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Appetizers"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="label">Description</label>
            <input
              className="input"
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="Small plates to start..."
            />
          </div>
          <Button type="submit" disabled={saving || !newCatName} variant="primary">
            {saving ? 'Creating...' : 'Create Category'}
          </Button>
        </form>
      </Card>

      <Card title="Categories">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Name</th>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Description</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Items</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-neutral-500">
                    No categories yet. Create your first category above.
                  </td>
                </tr>
              ) : (
                categories.map((c) => (
                  <tr key={c.id} className="border-b border-neutral-100">
                    <td className="py-4 font-medium text-neutral-900">{c.name}</td>
                    <td className="py-4 text-sm text-neutral-600">{c.description || '—'}</td>
                    <td className="py-4 text-right text-sm font-medium text-neutral-900">
                      {c.itemCount ?? 0}
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex items-center gap-2">
                        <Button
                          size="small"
                          variant="secondary"
                          onClick={() => navigate(`/vendor/restaurants/${id}/menus/${menuId}/categories/${c.id}/items`)}
                        >
                          Manage Items
                        </Button>
                        <Button
                          size="small"
                          variant="danger"
                          disabled={deleting === c.id}
                          onClick={() => remove(c.id)}
                        >
                          {deleting === c.id ? '...' : 'Delete'}
                        </Button>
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
