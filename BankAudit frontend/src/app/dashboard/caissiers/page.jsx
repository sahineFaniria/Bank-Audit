'use client';
// src/app/dashboard/caissiers/page.js
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { UserCog, Plus, Trash2, X, Eye, EyeOff } from 'lucide-react';

export default function CaissiersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [caissiers, setCaissiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ email: '', username: '', first_name: '', last_name: '', password: '', password2: '', role: 'caissier' });
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'superadmin') router.push('/dashboard');
    else fetchCaissiers();
  }, [user]);

  const fetchCaissiers = async () => {
    try {
      const res = await api.get('/caissiers/');
      setCaissiers(Array.isArray(res.data) ? res.data : res.data.results || []);
    } catch { toast.error('Erreur chargement'); }
    finally { setLoading(false); }
  };

  const handleCreate = async () => {
    if (form.password !== form.password2) { toast.error('Les mots de passe ne correspondent pas'); return; }
    setSaving(true);
    try {
      await api.post('/auth/register/', form);
      toast.success('Caissier créé avec succès');
      setModal(false);
      fetchCaissiers();
    } catch (err) {
      const errors = err.response?.data;
      toast.error(errors ? Object.values(errors).flat().join(' ') : 'Erreur');
    } finally { setSaving(false); }
  };

  const handleDelete = async (c) => {
    if (!confirm(`Supprimer le compte de ${c.first_name} ${c.last_name} ?`)) return;
    try {
      await api.delete(`/auth/users/${c.id}/`);
      toast.success('Caissier supprimé');
      fetchCaissiers();
    } catch { toast.error('Erreur suppression'); }
  };

  return (
    <div>
      <div className="page-title">Gestion des Caissiers</div>
      <p className="page-subtitle">Créer et gérer les comptes du personnel de caisse</p>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button className="btn btn-primary" onClick={() => { setForm({ email: '', username: '', first_name: '', last_name: '', password: '', password2: '', role: 'caissier' }); setModal(true); }}>
          <Plus size={16} /> Nouveau caissier
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Email</th>
                <th>Nom d'utilisateur</th>
                <th>Rôle</th>
                <th>Date création</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Chargement...</td></tr>
              ) : caissiers.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Aucun caissier enregistré</td></tr>
              ) : caissiers.map((c) => (
                <tr key={c.id}>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{c.first_name} {c.last_name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{c.email}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-muted)' }}>{c.username}</td>
                  <td><span className="badge badge-caissier">Caissier</span></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                    {new Date(c.date_joined).toLocaleDateString('fr-FR')}
                  </td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c)}>
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text-muted)', textAlign: 'right' }}>
          {caissiers.length} caissier(s)
        </div>
      </div>

      {/* MODAL CREATE CAISSIER */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, background: 'var(--primary-glow)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserCog size={18} color="var(--primary)" />
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Nouveau caissier
                </h2>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}><X size={16} /></button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Prénom</label>
                <input className="input" placeholder="Jean" value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Nom</label>
                <input className="input" placeholder="Rakoto" value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
              </div>
            </div>
            <div className="form-group" style={{ marginTop: 12 }}>
              <label>Email</label>
              <input className="input" type="email" placeholder="caissier@banque.mg" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Nom d'utilisateur</label>
              <input className="input" placeholder="caissier_jean" value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Mot de passe</label>
              <div style={{ position: 'relative' }}>
                <input className="input" type={showPass ? 'text' : 'password'} style={{ paddingRight: 40 }}
                  placeholder="••••••••" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            <div className="form-group">
              <label>Confirmer le mot de passe</label>
              <input className="input" type="password" placeholder="••••••••" value={form.password2}
                onChange={(e) => setForm({ ...form, password2: e.target.value })} />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Annuler</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Création...' : 'Créer le compte'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}