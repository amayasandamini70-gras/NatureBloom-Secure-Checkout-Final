import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

const empty = { title: '', slug: '', excerpt: '', content: '', image_url: '', author: 'NatureBloom Admin', status: 'published' };
function slugify(text) { return String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

export default function AdminBlog() {
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const { showToast } = useToast();

  function load() { setError(''); api.get('/admin/blog').then(setPosts).catch((err) => setError(err.message)); }
  useEffect(() => { load(); }, []);
  function change(e) {
    const next = { ...form, [e.target.name]: e.target.value };
    if (e.target.name === 'title' && !editing) next.slug = slugify(e.target.value);
    setForm(next);
  }
  async function save(e) {
    e.preventDefault();
    try { editing ? await api.put(`/admin/blog/${editing}`, form) : await api.post('/admin/blog', form); showToast(editing ? 'Blog updated' : 'Blog post added', 'success'); setForm(empty); setEditing(null); load(); }
    catch (err) { setError(err.message); showToast(err.message, 'error'); }
  }
  async function del(id) { if(confirm('Delete blog post?')){ try { await api.delete(`/admin/blog/${id}`); showToast('Blog deleted', 'info'); load(); } catch(err){ setError(err.message); showToast(err.message, 'error'); } } }

  return (
    <AdminLayout title="Manage Blog Posts" subtitle="Add plant care articles and nursery tips for customers.">
      {error && <div className="alert-error">{error}</div>}
      <form className="admin-form advanced-form" onSubmit={save}>
        {['title','slug','excerpt','image_url','author'].map(f => <input key={f} name={f} placeholder={f.replaceAll('_',' ')} value={form[f] || ''} onChange={change}/>)}
        <select name="status" value={form.status || 'published'} onChange={change}><option value="published">published</option><option value="draft">draft</option></select>
        <textarea name="content" placeholder="Blog content" value={form.content || ''} onChange={change}></textarea>
        <button>{editing?'Update Blog':'Add Blog'}</button>
        {editing && <button type="button" className="secondary-admin-btn" onClick={() => { setForm(empty); setEditing(null); }}>Cancel Edit</button>}
      </form>
      <div className="admin-list">
        {posts.map(p => (
          <div className="admin-item rich-item" key={p.id}>
            <img src={p.image_url} />
            <div>
              <b>{p.title}</b>
              <span>{p.excerpt}</span>
              <small>{p.status} · {p.author}</small>
            </div>
            <div className="admin-item-actions">
              <button onClick={() => { setForm(p); setEditing(p.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
              <button className="admin-del-btn" onClick={() => del(p.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
