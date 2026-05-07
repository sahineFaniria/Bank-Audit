'use client';
// src/app/dashboard/retraits/page.js
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, X, ArrowDownCircle, AlertCircle } from 'lucide-react';

export default function RetraitsPage() {
  const [retraits, setRetraits] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ numCheque: '', numCompte: '', montant: '' });
  const [saving, setSaving] = useState(false);
  const [clientInfo, setClientInfo] = useState(null);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [rRes, cRes] = await Promise.all([
        api.get('/retraits/'),
        api.get('/clients/'),
      ]);
      setRetraits(Array.isArray(rRes.data) ? rRes.data : rRes.data.results || []);
      setClients(Array.isArray(cRes.data) ? cRes.data : cRes.data.results || []);
    } catch { toast.error('Erreur chargement'); }
    finally { setLoading(false); }
  };

  // Quand on choisit un compte client, afficher son solde
  const handleCompteChange = (numCompte) => {
    setForm({ ...form, numCompte });
    const found = clients.find(c => c.numCompte === numCompte);
    setClientInfo(found || null);
  };

  const openCreate = async () => {
    setForm({ numCheque: '', numCompte: '', montant: '' });
    setClientInfo(null);
    setModal('create');
    // Récupérer le prochain numéro de chèque
    try {
      const res = await api.get('/retraits/next-cheque/');
      setForm({ numCheque: res.data.numCheque, numCompte: '', montant: '' });
    } catch {
      setForm({ numCheque: `CHQ-${new Date().getFullYear()}-001`, numCompte: '', montant: '' });
    }
  };

  const openEdit = (r) => {
    setSelected(r);
    setForm({ numCheque: r.numCheque, numCompte: r.numCompte, montant: r.montant });
    const found = clients.find(c => c.numCompte === r.numCompte);
    setClientInfo(found || null);
    setModal('edit');
  };

  const handleSave = async () => {
    if (!form.numCheque || !form.numCompte || !form.montant) {
      toast.error('Veuillez remplir tous les champs');
      return;
    }
    setSaving(true);
    try {
      if (modal === 'create') {
        await api.post('/retraits/', form);
        toast.success('✅ Retrait enregistré ! Solde mis à jour.');
      } else {
        await api.put(`/retraits/${selected.numRetrait}/`, form);
        toast.success('✅ Retrait modifié ! Solde recalculé.');
      }
      setModal(null);
      fetchAll();
    } catch (err) {
      const errors = err.response?.data;
      if (errors?.montant) toast.error(errors.montant[0] || errors.montant);
      else toast.error(errors ? JSON.stringify(errors) : 'Erreur lors de la sauvegarde');
    } finally { setSaving(false); }
  };

  const handleDelete = async (r) => {
    if (!confirm(`Annuler le retrait #${r.numRetrait} de ${Number(r.montant).toLocaleString()} Ar ?\nLe montant sera recrédité au client.`)) return;
    try {
      await api.delete(`/retraits/${r.numRetrait}/`);
      toast.success('Retrait annulé. Solde recrédité.');
      fetchAll();
    } catch { toast.error('Erreur lors de la suppression'); }
  };

  const filtered = retraits.filter(r =>
    r.numCheque?.toLowerCase().includes(search.toLowerCase()) ||
    r.numCompte?.toLowerCase().includes(search.toLowerCase()) ||
    r.nomClient?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-title">Gestion des Retraits</div>
      <p className="page-subtitle">Enregistrer et gérer les opérations de retrait des clients</p>

      {/* Toolbar */}
      <div style={styles.toolbar}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 300 }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          <input className="input" style={{ paddingLeft: 36 }} placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Nouveau retrait
        </button>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginTop: 16 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>N° Retrait</th>
                <th>N° Chèque</th>
                <th>N° Compte</th>
                <th>Client</th>
                <th>Montant</th>
                <th>Solde restant</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Chargement...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Aucun retrait trouvé</td></tr>
              ) : filtered.map((r) => (
                <tr key={r.numRetrait}>
                  <td><span style={{ color: 'var(--primary)', fontWeight: 600 }}>#{r.numRetrait}</span></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.numCheque}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-muted)' }}>{r.numCompte}</td>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{r.nomClient}</td>
                  <td>
                    <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
                      -{Number(r.montant).toLocaleString('fr-MG')} Ar
                    </span>
                  </td>
                  <td>
                    <span style={{ color: parseFloat(r.solde_actuel) > 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                      {Number(r.solde_actuel).toLocaleString('fr-MG')} Ar
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                    {new Date(r.date_retrait).toLocaleDateString('fr-FR')}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(r)} title="Modifier"><Pencil size={13} /></button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r)} title="Annuler"><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text-muted)', textAlign: 'right' }}>
          {filtered.length} retrait(s) affiché(s) — Total : {filtered.reduce((s, r) => s + parseFloat(r.montant || 0), 0).toLocaleString('fr-MG')} Ar
        </div>
      </div>

      {/* MODAL RETRAIT */}
      {(modal === 'create' || modal === 'edit') && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, background: 'var(--warning-bg)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ArrowDownCircle size={18} color="var(--warning)" />
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {modal === 'create' ? 'Saisir un retrait' : 'Modifier le retrait'}
                </h2>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>
              {modal === 'create' ? 'Saisir les informations du bordereau de retrait' : `Modification du retrait #${selected?.numRetrait}`}
            </p>

            {/* Client info panel */}
            {clientInfo && (
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>CLIENT SÉLECTIONNÉ</div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{clientInfo.nomClient}</div>
                <div style={{ fontSize: 13, color: parseFloat(clientInfo.solde) > 0 ? 'var(--success)' : 'var(--danger)' }}>
                  Solde disponible : <strong>{Number(clientInfo.solde).toLocaleString('fr-MG')} Ar</strong>
                </div>
                {form.montant && parseFloat(form.montant) > parseFloat(clientInfo.solde) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, color: 'var(--danger)', fontSize: 12 }}>
                    <AlertCircle size={13} /> Solde insuffisant pour ce montant
                  </div>
                )}
              </div>
            )}

            <div className="form-group">
              <label>Numéro de chèque</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  value={form.numCheque}
                  readOnly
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
              <label>Compte client</label>
              <select className="input" value={form.numCompte} onChange={(e) => handleCompteChange(e.target.value)}
                style={{ background: 'var(--bg-surface)', cursor: 'pointer' }}>
                <option value="">-- Sélectionner un compte --</option>
                {clients.map(c => (
                  <option key={c.numCompte} value={c.numCompte}>
                    {c.numCompte} — {c.nomClient} (Solde: {Number(c.solde).toLocaleString()} Ar)
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Montant à retirer (Ar)</label>
              <input className="input" type="number" placeholder="50000" value={form.montant}
                onChange={(e) => setForm({ ...form, montant: e.target.value })} />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Annuler</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Enregistrement...' : (modal === 'create' ? 'Enregistrer le retrait' : 'Modifier')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  toolbar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
};