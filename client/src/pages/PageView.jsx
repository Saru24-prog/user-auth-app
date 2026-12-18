import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { PAGES, label } from '../config';

export default function PageView() {
  const { page } = useParams();
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ title: '', details: '' });
  const [editingId, setEditingId] = useState(null);

const load = async () => {
  setError('');
  try {
    const { data } = await api.get(`/pages/${page}`);
    // Accept either a plain list or { items: [...] }, and never crash
    setItems(Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : []);
  } catch (err) {
    setItems([]);
    setError(err.response?.data?.message || 'Could not load data');
  }
};

  useEffect(() => {
    setForm({ title: '', details: '' });
    setEditingId(null);
    if (PAGES.includes(page) && can(page, 'view')) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  // Frontend check (the backend checks again on every request)
  if (!PAGES.includes(page)) return <p>Page not found.</p>;
  if (!can(page, 'view')) return <p className="error">You don't have permission to view this page.</p>;

  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Title is required'); return; }
    try {
      if (editingId) await api.put(`/pages/${page}/${editingId}`, form);
      else await api.post(`/pages/${page}`, form);
      setForm({ title: '', details: '' });
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    try { await api.delete(`/pages/${page}/${id}`); load(); }
    catch (err) { setError(err.response?.data?.message || 'Delete failed'); }
  };

  const showForm = editingId ? can(page, 'edit') : can(page, 'add');

  return (
    <div>
      <h2>{label(page)}</h2>
      <p className="perm-row">
        Your access:{' '}
        {['view', 'add', 'edit', 'delete'].map((a) => (
          <span key={a} className={can(page, a) ? 'badge on' : 'badge off'}>{a}</span>
        ))}
      </p>

      {error && <p className="error">{error}</p>}

      {showForm && (
        <form className="card row-form" onSubmit={save}>
          <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input placeholder="Details" value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
          <button className="primary">{editingId ? 'Save changes' : 'Add'}</button>
          {editingId && <button type="button" onClick={() => { setEditingId(null); setForm({ title: '', details: '' }); }}>Cancel</button>}
        </form>
      )}

      <table>
        <thead><tr><th>Title</th><th>Details</th><th style={{ width: 160 }}>Actions</th></tr></thead>
        <tbody>
          {items.length === 0 && <tr><td colSpan="3" className="hint">No items yet.</td></tr>}
          {items.map((it) => (
            <tr key={it._id}>
              <td>{it.title}</td>
              <td>{it.details}</td>
              <td>
                {can(page, 'edit') && <button onClick={() => { setEditingId(it._id); setForm({ title: it.title, details: it.details }); }}>Edit</button>}
                {can(page, 'delete') && <button className="danger" onClick={() => remove(it._id)}>Delete</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}