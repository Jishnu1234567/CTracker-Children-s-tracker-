import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FaEdit, FaTrash } from 'react-icons/fa';
import api, { errMsg } from '../lib/api';
import Loader from '../components/Loader';
import peoples from './assets/peoples.png';
import LoopVideo from '../components/LoopVideo';
import contactClip from './assets/contact.mp4';

const EMPTY = { name: '', email: '', phone: '', relation: '' };

export default function Contacts() {
  const [contacts, setContacts] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/contacts');
      setContacts(res.data.contacts);
    } catch (err) {
      toast.error(errMsg(err));
      setContacts([]);
    }
  };
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingId) await api.put(`/contacts/${editingId}`, form);
      else await api.post('/contacts', form);
      toast.success(editingId ? 'Contact updated' : 'Contact added');
      setForm(EMPTY);
      setEditingId(null);
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const edit = (c) => {
    setEditingId(c._id);
    setForm({ name: c.name, email: c.email, phone: c.phone || '', relation: c.relation || '' });
  };

  const remove = async (c) => {
    if (!window.confirm(`Remove ${c.name} from your emergency contacts?`)) return;
    try {
      await api.delete(`/contacts/${c._id}`);
      toast.info('Contact removed');
      if (editingId === c._id) { setEditingId(null); setForm(EMPTY); }
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <>
      <div className="ct-page-head mb-4">
        <LoopVideo src={contactClip} className="ct-page-head-clip" />
        <div className="flex-grow-1">
          <h1 className="mb-1">🤝 My helpers</h1>
          <p className="text-secondary mb-0">
            Grown-ups you trust, like a teacher, aunt or neighbour. They get an email if you press SOS, and they don’t need the app.
          </p>
        </div>
        <img src={peoples} alt="" className="ct-page-head-img d-none d-md-block" />
      </div>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card">
            <div className="card-header bg-white fw-semibold">{editingId ? 'Edit contact' : 'Add contact'}</div>
            <form className="card-body" onSubmit={submit}>
              <input className="form-control mb-2" placeholder="Name *" value={form.name} onChange={set('name')} required />
              <input className="form-control mb-2" placeholder="Email *" type="email" value={form.email} onChange={set('email')} required />
              <input className="form-control mb-2" placeholder="Phone" type="tel" value={form.phone} onChange={set('phone')} />
              <input className="form-control mb-3" placeholder="Relation (e.g. Aunt, Teacher)" value={form.relation} onChange={set('relation')} />
              <div className="d-flex gap-2">
                <button className="btn btn-primary" disabled={busy}>{editingId ? 'Save changes' : 'Add contact'}</button>
                {editingId && (
                  <button type="button" className="btn btn-outline-secondary" onClick={() => { setEditingId(null); setForm(EMPTY); }}>Cancel</button>
                )}
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-8">
          {!contacts ? <Loader /> : (
            <div className="card">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light"><tr><th>Name</th><th>Email</th><th>Phone</th><th>Relation</th><th></th></tr></thead>
                  <tbody>
                    {contacts.length === 0 && (
                      <tr><td colSpan={5} className="text-center text-secondary py-4">No emergency contacts yet. Add at least one.</td></tr>
                    )}
                    {contacts.map((c) => (
                      <tr key={c._id} className={editingId === c._id ? 'table-active' : ''}>
                        <td className="fw-semibold">{c.name}</td>
                        <td>{c.email}</td>
                        <td>{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : '—'}</td>
                        <td>{c.relation || '—'}</td>
                        <td className="text-end text-nowrap">
                          <button className="btn btn-sm btn-outline-primary me-1" onClick={() => edit(c)} aria-label={`Edit ${c.name}`}><FaEdit /></button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => remove(c)} aria-label={`Remove ${c.name}`}><FaTrash /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
