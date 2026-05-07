'use client';
// src/app/dashboard/clients/page.js
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Eye, X, User } from 'lucide-react';

export default function ClientsPage() {
  const { user } = useAuth();
  const isSuperAdmin = user.role === 'superadmin';
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // 'create' | 'edit' | 'view'
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ numCompte: '', nomClient: '', solde: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchClients(); }, []);

  const fetchClients = async () => {
    try {
      const res = await api.get('/clients/');
      setClients(Array.isArray(res.data) ? res.data : res.data.results || []);
    } catch { toast.error('Erreur lors du chargement'); }
    finally { setLoading(false); }
  };

  // const openCreate = () => {
  //   setForm({ numCompte: '', nomClient: '', solde: '' });
  //   setModal('create');
  // };

  const openCreate = async () => {
    setForm({ numCompte: '', nomClient: '', solde: '' });
    setModal('create');
    // Récupérer le prochain numéro automatiquement
    try {
      const res = await api.get('/clients/next-num/');
      setForm({ numCompte: res.data.numCompte, nomClient: '', solde: '' });
    } catch {
      setForm({ numCompte: 'CPT-001', nomClient: '', solde: '' });
    }
  };

  const openEdit = (client) => {
    setSelected(client);
    setForm({ numCompte: client.numCompte, nomClient: client.nomClient, solde: client.solde });
    setModal('edit');
  };

  const openView = (client) => { setSelected(client); setModal('view'); };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (modal === 'create') {
        await api.post('/clients/', form);
        toast.success('Client créé avec succès');
      } else {
        await api.put(`/clients/${selected.id}/`, form);
        toast.success('Client modifié avec succès');
      }
      setModal(null);
      fetchClients();
    } catch (err) {
      const errors = err.response?.data;
      toast.error(errors ? Object.values(errors).flat().join(' ') : 'Erreur lors de la sauvegarde');
    } finally { setSaving(false); }
  };

  const handleDelete = async (client) => {
    if (!confirm(`Supprimer le compte ${client.numCompte} de ${client.nomClient} ?`)) return;
    try {
      await api.delete(`/clients/${client.id}/`);
      toast.success('Client supprimé');
      fetchClients();
    } catch { toast.error('Erreur lors de la suppression'); }
  };

  const filtered = clients.filter(c =>
    c.nomClient?.toLowerCase().includes(search.toLowerCase()) ||
    c.numCompte?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-title">Gestion des Clients</div>
      <p className="page-subtitle">
        {isSuperAdmin ? 'Gérer tous les comptes clients' : 'Consulter les comptes clients'}
      </p>

      {/* Toolbar */}
      <div style={styles.toolbar}>
        <div style={styles.searchWrap}>
          <Search size={15} style={styles.searchIcon} />
          <input
            className="input"
            style={{ paddingLeft: 36, maxWidth: 300 }}
            placeholder="Rechercher un client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {/* {isSuperAdmin && ( */}
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Nouveau client
          </button>
        {/* )} */}
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginTop: 16 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>N° Compte</th>
                <th>Nom</th>
                <th>Solde</th>
                <th>Date création</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Chargement...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Aucun client trouvé</td></tr>
              ) : filtered.map((c) => (
                <tr key={c.id}>
                  <td><span style={{ color: 'var(--primary)', fontWeight: 600, fontFamily: 'monospace' }}>{c.numCompte}</span></td>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{c.nomClient}</td>
                  <td>
                    <span style={{
                      color: parseFloat(c.solde) > 0 ? 'var(--success)' : 'var(--danger)',
                      fontWeight: 600, fontFamily: 'var(--font-display)'
                    }}>
                      {Number(c.solde).toLocaleString('fr-MG')} Ar
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                    {new Date(c.date_creation).toLocaleDateString('fr-FR')}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => openView(c)} title="Voir">
                        <Eye size={13} />
                      </button>
                      {isSuperAdmin && (
                        <>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(c)} title="Modifier">
                            <Pencil size={13} />
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c)} title="Supprimer">
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Footer count */}
        <div style={styles.tableFooter}>
          <span>{filtered.length} client(s) affiché(s)</span>
        </div>
      </div>

      {/* MODAL CREATE/EDIT */}
      {(modal === 'create' || modal === 'edit') && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>{modal === 'create' ? 'Nouveau client' : 'Modifier le client'}</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div className="form-group">
              <label>Numéro de compte</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  value={form.numCompte}
                  readOnly                              // ← readonly, généré automatiquement
                  style={{
                    background: 'rgba(14,165,233,0.05)',
                    borderColor: 'rgba(14,165,233,0.3)',
                    color: 'var(--primary)',
                    fontWeight: 600,
                    fontFamily: 'monospace',
                    cursor: 'not-allowed',
                  }}
                />
                <span style={{
                  position: 'absolute', right: 10, top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: 10, color: 'var(--primary)',
                  background: 'var(--primary-glow)',
                  padding: '2px 6px', borderRadius: 4,
                }}>
                  AUTO
                </span>
              </div>
            </div>
            <div className="form-group">
              <label>Nom complet</label>
              <input className="input" placeholder="Jean Rakoto" value={form.nomClient}
                onChange={(e) => setForm({ ...form, nomClient: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Solde initial (Ar)</label>
              <input className="input" type="number" placeholder="0" value={form.solde}
                onChange={(e) => setForm({ ...form, solde: e.target.value })}
                disabled={modal === 'edit'} />
              {modal === 'edit' && <div style={styles.hint}>Le solde est mis à jour automatiquement par les retraits</div>}
            </div>
            <div style={styles.modalActions}>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Annuler</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Enregistrement...' : (modal === 'create' ? 'Créer' : 'Modifier')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VIEW */}
      {modal === 'view' && selected && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Détail du compte</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div style={styles.viewGrid}>
              {[
                ['Numéro de compte', selected.numCompte],
                ['Nom du client', selected.nomClient],
                ['Solde actuel', `${Number(selected.solde).toLocaleString('fr-MG')} Ar`],
                ['Date de création', new Date(selected.date_creation).toLocaleString('fr-FR')],
              ].map(([label, value]) => (
                <div key={label} style={styles.viewRow}>
                  <span style={styles.viewLabel}>{label}</span>
                  <span style={styles.viewValue}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  toolbar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  searchWrap: { position: 'relative', flex: 1, maxWidth: 300 },
  searchIcon: { position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' },
  tableFooter: { padding: '12px 16px', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text-muted)', textAlign: 'right' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' },
  modalActions: { display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 },
  hint: { fontSize: 11, color: 'var(--text-muted)', marginTop: 4 },
  viewGrid: { display: 'flex', flexDirection: 'column', gap: 14 },
  viewRow: { display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--bg-surface)', borderRadius: 8, border: '1px solid var(--border)' },
  viewLabel: { fontSize: 12, color: 'var(--text-muted)' },
  viewValue: { fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' },
};