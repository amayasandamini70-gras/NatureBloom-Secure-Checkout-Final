import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

const empty = { plant_id: 1, title: '', guide_text: '', watering: '', sunlight: '', fertilizer: '', pruning: '', common_problems: '', video_url: '' };

export default function AdminCareGuides() {
  const [guides, setGuides] = useState([]);
  const [plants, setPlants] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const { showToast } = useToast();

  function load() {
    setError('');
    Promise.all([api.get('/admin/care-guides'), api.get('/admin/plants')])
      .then(([guideRows, plantRows]) => { setGuides(guideRows); setPlants(plantRows); })
      .catch((err) => setError(err.message));
  }
  useEffect(() => { load(); }, []);
  function change(e){setForm({...form,[e.target.name]:e.target.value});}
  async function save(e){
    e.preventDefault();
    try { editing ? await api.put(`/admin/care-guides/${editing}`, form) : await api.post('/admin/care-guides', form); showToast(editing ? 'Care guide updated' : 'Care guide added', 'success'); setForm(empty); setEditing(null); load(); }
    catch(err){ setError(err.message); showToast(err.message, 'error'); }
  }
  async function del(id){if(confirm('Delete care guide?')){try{await api.delete(`/admin/care-guides/${id}`); showToast('Care guide deleted', 'info'); load();}catch(err){setError(err.message); showToast(err.message, 'error');}}}

  return (
    <AdminLayout title="Manage Care Guides" subtitle="Add separate watering, sunlight, fertilizer, pruning, problem and video guides for each plant.">
      {error && <div className="alert-error">{error}</div>}
      <form className="admin-form advanced-form" onSubmit={save}>
        <select name="plant_id" value={form.plant_id || 1} onChange={change}>{plants.map(p => <option key={p.id} value={p.id}>{p.id} - {p.name}</option>)}</select>
        {['title','watering','sunlight','fertilizer','pruning','video_url'].map(f => <input key={f} name={f} placeholder={f.replaceAll('_',' ')} value={form[f] || ''} onChange={change}/>)}
        <textarea name="guide_text" placeholder="Full care guide text" value={form.guide_text || ''} onChange={change}></textarea>
        <textarea name="common_problems" placeholder="Common problems and solutions" value={form.common_problems || ''} onChange={change}></textarea>
        <button>{editing?'Update Guide':'Add Guide'}</button>
        {editing && <button type="button" className="secondary-admin-btn" onClick={() => { setForm(empty); setEditing(null); }}>Cancel Edit</button>}
      </form>
      <div className="admin-list">
        {guides.map(g => (
          <div className="admin-item rich-item" key={g.id}>
            <div className="icon-tile">🌿</div>
            <div>
              <b>{g.title}</b>
              <span>{g.plant_name || `Plant ID ${g.plant_id}`}</span>
              <small>{g.video_url ? 'Video added' : 'No video URL'} · {g.watering}</small>
            </div>
            <div className="admin-item-actions">
              <button onClick={() => { setForm({ ...empty, ...g }); setEditing(g.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
              <button className="admin-del-btn" onClick={() => del(g.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
