import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { listMenus, createMenu, deleteMenu } from '../api/menus';
import { getApiErrorMessage } from '../api/client';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export default function MenusList() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [menus, setMenus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuDesc, setNewMenuDesc] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    void listMenus(id)
      .then((result: any) => { if (active) setMenus(Array.isArray(result) ? result : (result.data || [])); })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Could not load menus.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createMenu(id!, { name: newMenuName, description: newMenuDesc || undefined });
      setNewMenuName('');
      setNewMenuDesc('');
      setNotice('Menu created successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
      const result = await listMenus(id!);
      setMenus(Array.isArray(result) ? result : (result.data || []));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create menu.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (menuId: string) => {
    if (!window.confirm('Delete this menu? All categories and items under it will also be removed.')) return;
    setDeleting(menuId);
    setError(null);
    try {
      await deleteMenu(id!, menuId);
      setNotice('Menu deleted successfully.');
      setTimeout(() => { setNotice(null); }, 3000);
      const result = await listMenus(id!);
      setMenus(Array.isArray(result) ? result : (result.data || []));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete menu.'));
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <div className="card p-6">Loading menus...</div>;
  if (error) return <div className="card p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="small" onClick={() => navigate('/vendor/restaurants')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
        </div>
        <h2 className="text-lg font-semibold text-neutral-900">Menus</h2>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>}

      <Card title="Create New Menu">
        <form onSubmit={create} className="space-y-4 max-w-md">
          <div className="space-y-2">
            <label className="label">Menu name</label>
            <input
              className="input"
              value={newMenuName}
              onChange={(e) => setNewMenuName(e.target.value)}
              placeholder="Main Menu"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="label">Description</label>
            <input
              className="input"
              value={newMenuDesc}
              onChange={(e) => setNewMenuDesc(e.target.value)}
              placeholder="Describe this menu..."
            />
          </div>
          <Button type="submit" disabled={saving || !newMenuName} variant="primary">
            {saving ? 'Creating...' : 'Create Menu'}
          </Button>
        </form>
      </Card>

      <Card title="Your Menus">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Name</th>
                <th className="text-left text-xs font-semibold text-neutral-500 uppercase pb-3">Description</th>
                <th className="text-center text-xs font-semibold text-neutral-500 uppercase pb-3">Status</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Items</th>
                <th className="text-right text-xs font-semibold text-neutral-500 uppercase pb-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {menus.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-neutral-500">
                    No menus yet. Create your first menu above.
                  </td>
                </tr>
              ) : (
                menus.map((m) => (
                  <tr key={m.id} className="border-b border-neutral-100">
                    <td className="py-4 font-medium text-neutral-900">{m.name}</td>
                    <td className="py-4 text-sm text-neutral-600">{m.description || '—'}</td>
                    <td className="py-4 text-center">
                      <span className={`badge ${m.status === 'ACTIVE' ? 'border-green-100 bg-green-50 text-green-700' : 'border-neutral-100 bg-neutral-50 text-neutral-700'}`}>
                        {m.status}
                      </span>
                    </td>
                    <td className="py-4 text-right text-sm font-medium text-neutral-900">
                      {m.itemCount ?? m.categories?.length ?? 0}
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex items-center gap-2">
                        <Button
                          size="small"
                          variant="secondary"
                          onClick={() => navigate(`/vendor/restaurants/${id}/menus/${m.id}/categories`)}
                        >
                          Manage Categories
                        </Button>
                        <Button
                          size="small"
                          variant="danger"
                          disabled={deleting === m.id}
                          onClick={() => remove(m.id)}
                        >
                          {deleting === m.id ? '...' : 'Delete'}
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
