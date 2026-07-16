import { useEffect, useRef, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { Leaf, Pencil, Trash2, Check, X, Plus, ImageIcon, Eye, EyeOff } from 'lucide-react';

const DIFFICULTIES = ['Very Easy', 'Easy', 'Moderate', 'Hard'];
const empty = {
  category_id: '', name: '', slug: '', scientific_name: '',
  price: '', discount_price: '', stock: 10,
  image_url: '', video_url: '', description: '', care_summary: '',
  sunlight: '', watering: '', soil: '', humidity: '',
  difficulty: 'Easy', status: 'active'
};

function autoSlug(text) {
  return String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default function AdminPlants() {
  const [plants, setPlants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [imgError, setImgError] = useState(false);
  const formRef = useRef(null);
  const { showToast } = useToast();

  function load() {
    setError('');
    Promise.all([api.get('/admin/plants'), api.get('/categories')])
      .then(([plantRows, catRows]) => {
        setPlants(plantRows);
        setCategories(catRows);
      })
      .catch(err => setError(err.message));
  }
  useEffect(() => { load(); }, []);

  function change(e) {
    const next = { ...form, [e.target.name]: e.target.value };
    if (e.target.name === 'name' && !editing) next.slug = autoSlug(e.target.value);
    setForm(next);
    if (e.target.name === 'image_url') setImgError(false);
  }

  async function save(e) {
    e.preventDefault();
    if (!form.name || !form.price || !form.image_url) {
      setError('Name, Price and Image URL are required.'); return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/plants/${editing}`, form);
        showToast('Plant updated successfully ✅', 'success');
      } else {
        await api.post('/admin/plants', form);
        showToast('New plant added successfully 🌿', 'success');
      }
      setForm({ ...empty, category_id: categories[0]?.id || '' });
      setEditing(null); setError(''); load();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally { setSaving(false); }
  }

  function startEdit(p) {
    setForm({ ...empty, ...p });
    setEditing(p.id);
    setImgError(false);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function cancelEdit() {
    setForm({ ...empty, category_id: categories[0]?.id || '' });
    setEditing(null); setError('');
  }

  async function del(id, name) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/plants/${id}`);
      showToast('Plant deleted', 'info'); load();
    } catch (err) { showToast(err.message, 'error'); }
  }

  async function toggleStatus(p) {
    const newStatus = p.status === 'active' ? 'inactive' : 'active';
    try {
      await api.put(`/admin/plants/${p.id}`, { ...p, status: newStatus });
      showToast(`Plant ${newStatus === 'active' ? 'activated' : 'hidden'}`, 'info');
      load();
    } catch (err) { showToast(err.message, 'error'); }
  }

  const filtered = plants.filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.category_name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout title="Manage Plants" subtitle="Add plants with matching images, care videos, stock and complete care information.">
      {error && <div className="alert-error">{error}</div>}

      {/* ── Form ── */}
      <div className="adm-form-card" ref={formRef}>
        <div className="adm-form-header">
          {editing
            ? <><Pencil size={16}/> Editing: <span style={{color:'var(--green)'}}>{form.name}</span></>
            : <><Plus size={16}/> Add New Plant</>
          }
          {editing && (
            <button type="button" className="adm-cancel-btn" style={{marginLeft:'auto'}} onClick={cancelEdit}>
              <X size={14}/> Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={save}>
          <div className="adm-fields-grid">
            <div className="adm-field span2">
              <label>Plant Name *</label>
              <input name="name" value={form.name} onChange={change} placeholder="e.g. Monstera Deliciosa" required />
            </div>
            <div className="adm-field">
              <label>Category *</label>
              <select name="category_id" value={form.category_id} onChange={change} required>
                <option value="">Select category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div className="adm-field">
              <label>URL Slug (auto-generated)</label>
              <input name="slug" value={form.slug} onChange={change} placeholder="monstera-deliciosa" />
            </div>
            <div className="adm-field">
              <label>Scientific Name</label>
              <input name="scientific_name" value={form.scientific_name} onChange={change} placeholder="Monstera deliciosa" />
            </div>
            <div className="adm-field">
              <label>Difficulty</label>
              <select name="difficulty" value={form.difficulty} onChange={change}>
                {DIFFICULTIES.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>

            <div className="adm-field">
              <label>Regular Price (Rs.) *</label>
              <input name="price" type="number" value={form.price} onChange={change} placeholder="2800" required />
            </div>
            <div className="adm-field">
              <label>Sale Price (Rs.) — optional</label>
              <input name="discount_price" type="number" value={form.discount_price} onChange={change} placeholder="2490" />
            </div>
            <div className="adm-field">
              <label>Stock Qty</label>
              <input name="stock" type="number" value={form.stock} onChange={change} placeholder="10" />
            </div>

            <div className="adm-field span3">
              <label><ImageIcon size={12}/> Plant Image URL * (shows in shop cards)</label>
              <input
                name="image_url"
                value={form.image_url}
                onChange={change}
                placeholder="https://images.unsplash.com/photo-..."
                required
              />
            </div>

            <div className="adm-field span3">
              <label>Plant Care Video URL — optional</label>
              <input
                name="video_url"
                value={form.video_url || ''}
                onChange={change}
                placeholder="https://videos.pexels.com/video-files/...mp4"
              />
            </div>

            {/* Live image preview */}
            {form.image_url && !imgError && (
              <div className="adm-field span3">
                <div className="adm-img-preview">
                  <img
                    src={form.image_url}
                    alt="preview"
                    onError={() => setImgError(true)}
                  />
                  <div>
                    <b>Image Preview</b>
                    <p>This image will show on the plant card and detail page.</p>
                  </div>
                </div>
              </div>
            )}
            {imgError && (
              <div className="adm-field span3">
                <div className="adm-img-error">⚠️ Image URL is invalid or cannot be loaded. Check the URL.</div>
              </div>
            )}

            <div className="adm-field">
              <label>Sunlight</label>
              <input name="sunlight" value={form.sunlight} onChange={change} placeholder="Bright indirect" />
            </div>
            <div className="adm-field">
              <label>Watering</label>
              <input name="watering" value={form.watering} onChange={change} placeholder="Twice per week" />
            </div>
            <div className="adm-field">
              <label>Status</label>
              <select name="status" value={form.status} onChange={change}>
                <option value="active">Active (visible in shop)</option>
                <option value="inactive">Inactive (hidden)</option>
              </select>
            </div>
            <div className="adm-field">
              <label>Soil Type</label>
              <input name="soil" value={form.soil} onChange={change} placeholder="Well-draining mix" />
            </div>
            <div className="adm-field">
              <label>Humidity</label>
              <input name="humidity" value={form.humidity} onChange={change} placeholder="60–80%" />
            </div>

            <div className="adm-field span3">
              <label>Description</label>
              <textarea name="description" value={form.description} onChange={change} placeholder="Describe this plant..." />
            </div>
            <div className="adm-field span3">
              <label>Care Summary (shows on plant card)</label>
              <textarea name="care_summary" value={form.care_summary} onChange={change} placeholder="Short care tip shown on cards..." />
            </div>
          </div>

          <div className="adm-form-actions">
            <button type="submit" className="adm-save-btn" disabled={saving}>
              <Check size={16}/> {saving ? 'Saving...' : editing ? 'Update Plant' : 'Add Plant'}
            </button>
            {editing && (
              <button type="button" className="adm-cancel-btn" onClick={cancelEdit}>
                <X size={16}/> Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ── Plant List ── */}
      <div className="adm-list-header">
        <span className="adm-list-title"><Leaf size={16}/> All Plants ({filtered.length})</span>
        <input className="adm-search" placeholder="Search by name or category..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="adm-plant-list">
        {filtered.length === 0 && <div className="adm-empty">No plants found. Add one above.</div>}
        {filtered.map(p => (
          <div className="adm-plant-row" key={p.id}>
            <img
              src={p.image_url}
              alt={p.name}
              className="adm-plant-thumb"
              onError={e => { e.target.src = '/images/categories/indoor-plants.jpg'; }}
            />
            <div className="adm-plant-info">
              <b>{p.name}</b>
              <span>
                {p.category_name} · Rs. {Number(p.discount_price || p.price).toLocaleString()}
                {p.discount_price && <span className="adm-sale-tag"> SALE</span>}
                {' '}· Stock {p.stock}
              </span>
              <small>
                <span className={p.status === 'active' ? 'status-active' : 'status-inactive'}>
                  {p.status === 'active' ? '● Active' : '○ Inactive'}
                </span>
                {' · '}{p.difficulty || 'Easy'}
              </small>
            </div>
            <div className="adm-plant-actions">
              <button className="adm-toggle-btn" title={p.status === 'active' ? 'Hide from shop' : 'Show in shop'} onClick={() => toggleStatus(p)}>
                {p.status === 'active' ? <EyeOff size={13}/> : <Eye size={13}/>}
              </button>
              <button className="adm-edit-btn" onClick={() => startEdit(p)}>
                <Pencil size={13}/> Edit
              </button>
              <button className="adm-del-btn" onClick={() => del(p.id, p.name)}>
                <Trash2 size={13}/> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
