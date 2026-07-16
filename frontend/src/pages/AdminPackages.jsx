import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { Plus, Pencil, Trash2, PackagePlus, Film, X, Check, Leaf } from 'lucide-react';

const empty = {
  name: '', subtitle: '', description: '',
  price: '', original_price: '', discount_percent: 10,
  image_url: '', video_url: '', stock: 10, status: 'active',
  selectedPlants: [] // [{ plant_id, quantity }]
};

export default function AdminPackages() {
  const [items, setItems] = useState([]);
  const [plants, setPlants] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const { showToast } = useToast();

  function load() {
    setError('');
    Promise.all([api.get('/admin/packages'), api.get('/admin/plants')])
      .then(([packageRows, plantRows]) => {
        setItems(packageRows);
        setPlants(plantRows);
      })
      .catch((err) => setError(err.message));
  }
  useEffect(() => { load(); }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // Add a plant to the selected list
  function addPlant(plantId) {
    if (!plantId) return;
    const id = Number(plantId);
    if (form.selectedPlants.find((p) => p.plant_id === id)) return;
    setForm({ ...form, selectedPlants: [...form.selectedPlants, { plant_id: id, quantity: 1 }] });
  }

  function updateQty(plantId, qty) {
    setForm({
      ...form,
      selectedPlants: form.selectedPlants.map((p) =>
        p.plant_id === plantId ? { ...p, quantity: Math.max(1, Number(qty)) } : p
      )
    });
  }

  function removePlant(plantId) {
    setForm({ ...form, selectedPlants: form.selectedPlants.filter((p) => p.plant_id !== plantId) });
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      items: form.selectedPlants
    };
    try {
      if (editing) {
        await api.put(`/admin/packages/${editing}`, payload);
        showToast('Package updated successfully', 'success');
      } else {
        await api.post('/admin/packages', payload);
        showToast('New package added successfully', 'success');
      }
      setForm(empty);
      setEditing(null);
      load();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function del(id) {
    if (!confirm('Delete this package?')) return;
    try {
      await api.delete(`/admin/packages/${id}`);
      showToast('Package deleted', 'info');
      load();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    }
  }

  function startEdit(p) {
    setForm({
      ...empty,
      ...p,
      selectedPlants: (p.items || []).map((i) => ({
        plant_id: i.plant_id || i.id,
        quantity: i.quantity || 1
      }))
    });
    setEditing(p.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Available plants not yet selected
  const availablePlants = useMemo(
    () => plants.filter((pl) => !form.selectedPlants.find((sp) => sp.plant_id === pl.id)),
    [plants, form.selectedPlants]
  );

  return (
    <AdminLayout
      title="Manage Plant Packages"
      subtitle="Create discount bundles with plants, images, videos and pricing."
    >
      {error && <div className="alert-error">{error}</div>}

      <div className="apkg-note glass-card">
        <Film size={16} />
        <span><b>Package videos:</b> Add a video URL to give customers a real preview of plants in the package.</span>
      </div>

      {/* ─── Form ─── */}
      <form className="apkg-form" onSubmit={save}>
        <div className="apkg-form-title">
          {editing ? <><Pencil size={16} /> Edit Package</> : <><PackagePlus size={16} /> Add New Package</>}
        </div>

        <div className="apkg-fields">
          <div className="apkg-field-group">
            <label>Package Name *</label>
            <input name="name" placeholder="e.g. Starter Indoor Green Pack" value={form.name} onChange={change} required />
          </div>
          <div className="apkg-field-group">
            <label>Subtitle</label>
            <input name="subtitle" placeholder="e.g. 3 easy indoor plants" value={form.subtitle} onChange={change} />
          </div>
          <div className="apkg-field-group">
            <label>Sale Price (Rs.) *</label>
            <input name="price" type="number" placeholder="5990" value={form.price} onChange={change} required />
          </div>
          <div className="apkg-field-group">
            <label>Original Price (Rs.)</label>
            <input name="original_price" type="number" placeholder="6800" value={form.original_price} onChange={change} />
          </div>
          <div className="apkg-field-group">
            <label>Discount %</label>
            <input name="discount_percent" type="number" placeholder="10" value={form.discount_percent} onChange={change} />
          </div>
          <div className="apkg-field-group">
            <label>Stock</label>
            <input name="stock" type="number" placeholder="10" value={form.stock} onChange={change} />
          </div>
          <div className="apkg-field-group apkg-full">
            <label>Package Image URL</label>
            <input name="image_url" placeholder="https://..." value={form.image_url} onChange={change} />
          </div>
          <div className="apkg-field-group apkg-full">
            <label><Film size={13} /> Package Video URL</label>
            <input name="video_url" placeholder="https://...mp4" value={form.video_url} onChange={change} />
          </div>
          <div className="apkg-field-group apkg-full">
            <label>Description</label>
            <textarea name="description" placeholder="Describe this package..." value={form.description} onChange={change} />
          </div>
          <div className="apkg-field-group">
            <label>Status</label>
            <select name="status" value={form.status} onChange={change}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Plant Selector */}
        <div className="apkg-plant-section">
          <div className="apkg-section-label"><Leaf size={15} /> Select Plants for This Package</div>

          {/* Dropdown to add */}
          <select
            className="apkg-plant-select"
            value=""
            onChange={(e) => { addPlant(e.target.value); e.target.value = ''; }}
          >
            <option value="">— Add a plant to this package —</option>
            {availablePlants.map((pl) => (
              <option key={pl.id} value={pl.id}>{pl.name} (Rs. {Number(pl.price || 0).toLocaleString()})</option>
            ))}
          </select>

          {/* Selected plants list */}
          {form.selectedPlants.length > 0 ? (
            <div className="apkg-selected-plants">
              {form.selectedPlants.map((sp) => {
                const pl = plants.find((p) => p.id === sp.plant_id);
                return (
                  <div className="apkg-sp-row" key={sp.plant_id}>
                    {pl?.image_url && <img src={pl.image_url} alt={pl?.name} />}
                    <div className="apkg-sp-name"><b>{pl?.name || `Plant #${sp.plant_id}`}</b></div>
                    <label className="apkg-sp-qty">
                      Qty:
                      <input
                        type="number"
                        min="1"
                        value={sp.quantity}
                        onChange={(e) => updateQty(sp.plant_id, e.target.value)}
                      />
                    </label>
                    <button type="button" className="apkg-sp-remove" onClick={() => removePlant(sp.plant_id)}>
                      <X size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="apkg-no-plants">No plants added yet. Select from the dropdown above.</p>
          )}
        </div>

        <div className="apkg-form-actions">
          <button className="apkg-save-btn" disabled={saving}>
            <Check size={16} /> {saving ? 'Saving...' : editing ? 'Update Package' : 'Add Package'}
          </button>
          {editing && (
            <button
              type="button"
              className="apkg-cancel-btn"
              onClick={() => { setForm(empty); setEditing(null); }}
            >
              <X size={16} /> Cancel
            </button>
          )}
        </div>
      </form>

      {/* ─── Package List ─── */}
      <div className="apkg-list">
        <div className="apkg-list-title">All Packages ({items.length})</div>
        {items.length === 0 && <p className="apkg-empty">No packages yet. Add one above.</p>}
        {items.map((p) => (
          <div className="apkg-item" key={p.id}>
            <img src={p.image_url} alt={p.name} className="apkg-item-img" />
            <div className="apkg-item-info">
              <b>{p.name}</b>
              <span>Rs. {Number(p.price).toLocaleString()} · {p.discount_percent}% OFF · Stock {p.stock}</span>
              <small>
                {p.items?.length
                  ? p.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')
                  : 'No plants'}
                {p.video_url
                  ? <button type="button" className="apkg-has-video" onClick={() => setVideoPreviewUrl(p.video_url)}><Film size={11} /> Video added</button>
                  : <span className="apkg-no-video">No video</span>
                }
              </small>
            </div>
            <div className="apkg-item-actions">
              <button className="apkg-edit-btn" onClick={() => startEdit(p)}><Pencil size={14} /> Edit</button>
              <button className="apkg-del-btn" onClick={() => del(p.id)}><Trash2 size={14} /> Delete</button>
            </div>
          </div>
        ))}
      </div>
      {/* Video preview modal */}
      {videoPreviewUrl && (
        <div className="modal-overlay" onClick={() => setVideoPreviewUrl('')}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setVideoPreviewUrl('')}>Close</button>
            {videoPreviewUrl.includes('youtube') || videoPreviewUrl.includes('youtu.be') ? (
              <iframe
                title="Package video preview"
                src={videoPreviewUrl.includes('watch') ? videoPreviewUrl.replace('watch?v=', 'embed/') : videoPreviewUrl.replace('youtu.be/', 'www.youtube.com/embed/')}
                width="100%"
                height="420"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video src={videoPreviewUrl} controls style={{ width: '100%', maxHeight: 480 }} />
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
