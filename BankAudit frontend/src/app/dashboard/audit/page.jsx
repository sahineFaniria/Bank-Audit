'use client';
// src/app/dashboard/audit/page.js
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { ClipboardList, Filter, PlusCircle, Pencil, Trash2, RefreshCw } from 'lucide-react';

const ACTION_CONFIG = {
  INSERT: { label: 'Insertion',    badge: 'badge-insert', icon: <PlusCircle size={12} /> },
  UPDATE: { label: 'Modification', badge: 'badge-update', icon: <Pencil size={12} /> },
  DELETE: { label: 'Suppression',  badge: 'badge-delete', icon: <Trash2 size={12} /> },
};

export default function AuditPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [audits, setAudits] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (user && user.role !== 'superadmin') router.push('/dashboard');
    else fetchAudit();
  }, [user, filter]);

  const fetchAudit = async () => {
    setLoading(true);
    try {
      const url = filter ? `/audit/?type_action=${filter}` : '/audit/';
      const res = await api.get(url);
      setAudits(res.data.audits || []);
      setSummary(res.data.summary || null);
    } catch { }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <div className="page-title">Journal d'Audit</div>
          <p className="page-subtitle">Toutes les opérations effectuées sur les retraits</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={fetchAudit}>
          <RefreshCw size={14} /> Actualiser
        </button>
      </div>

      {/* SUMMARY CARDS */}
      {summary && (
        <div style={styles.summaryGrid}>
          <div style={{ ...styles.summaryCard, borderColor: 'rgba(16,185,129,0.3)' }}>
            <div style={{ ...styles.summaryIcon, background: 'var(--success-bg)' }}>
              <PlusCircle size={20} color="var(--success)" />
            </div>
            <div>
              <div style={{ ...styles.summaryVal, color: 'var(--success)' }}>{summary.total_insertions}</div>
              <div style={styles.summaryLabel}>Insertions</div>
            </div>
          </div>
          <div style={{ ...styles.summaryCard, borderColor: 'rgba(245,158,11,0.3)' }}>
            <div style={{ ...styles.summaryIcon, background: 'var(--warning-bg)' }}>
              <Pencil size={20} color="var(--warning)" />
            </div>
            <div>
              <div style={{ ...styles.summaryVal, color: 'var(--warning)' }}>{summary.total_modifications}</div>
              <div style={styles.summaryLabel}>Modifications</div>
            </div>
          </div>
          <div style={{ ...styles.summaryCard, borderColor: 'rgba(239,68,68,0.3)' }}>
            <div style={{ ...styles.summaryIcon, background: 'var(--danger-bg)' }}>
              <Trash2 size={20} color="var(--danger)" />
            </div>
            <div>
              <div style={{ ...styles.summaryVal, color: 'var(--danger)' }}>{summary.total_suppressions}</div>
              <div style={styles.summaryLabel}>Suppressions</div>
            </div>
          </div>
          <div style={{ ...styles.summaryCard, borderColor: 'var(--border-light)' }}>
            <div style={{ ...styles.summaryIcon, background: 'var(--primary-glow)' }}>
              <ClipboardList size={20} color="var(--primary)" />
            </div>
            <div>
              <div style={{ ...styles.summaryVal, color: 'var(--primary)' }}>{summary.total_operations}</div>
              <div style={styles.summaryLabel}>Total opérations</div>
            </div>
          </div>
        </div>
      )}

      {/* FILTER */}
      <div style={{ display: 'flex', gap: 8, marginTop: 24, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Filter size={14} /> Filtrer :
        </div>
        {[
          { value: '', label: 'Tout' },
          { value: 'INSERT', label: 'Insertions' },
          { value: 'UPDATE', label: 'Modifications' },
          { value: 'DELETE', label: 'Suppressions' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className="btn btn-ghost btn-sm"
            style={{
              ...(filter === f.value ? {
                background: 'var(--primary-glow)',
                borderColor: 'rgba(14,165,233,0.3)',
                color: 'var(--primary)',
              } : {}),
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* AUDIT TABLE */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Date / Heure</th>
                <th>N° Retrait</th>
                <th>N° Compte</th>
                <th>Client</th>
                <th>Ancien montant</th>
                <th>Nouveau montant</th>
                <th>Utilisateur</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Chargement...</td></tr>
              ) : audits.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Aucune opération d'audit</td></tr>
              ) : audits.map((a) => {
                const cfg = ACTION_CONFIG[a.typeAction] || {};
                return (
                  <tr key={a.id}>
                    <td>
                      <span className={`badge ${cfg.badge}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {cfg.icon}{cfg.label}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(a.dateMiseAJour).toLocaleString('fr-FR')}
                    </td>
                    <td><span style={{ color: 'var(--primary)', fontWeight: 600 }}>#{a.numRetrait}</span></td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{a.numCompte}</td>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{a.nomClient}</td>
                    <td style={{ color: a.montantAncien ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
                      {a.montantAncien ? `${Number(a.montantAncien).toLocaleString('fr-MG')} Ar` : '—'}
                    </td>
                    <td style={{ color: a.montantNouv ? 'var(--warning)' : 'var(--text-muted)' }}>
                      {a.montantNouv ? `${Number(a.montantNouv).toLocaleString('fr-MG')} Ar` : '—'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{a.utilisateur}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {/* TOTAL EN BAS comme demandé dans le sujet */}
        {summary && !loading && (
          <div style={styles.tableFooter}>
            <span style={styles.footerItem}>
              <span style={{ color: 'var(--success)' }}>●</span> {summary.total_insertions} insertion(s)
            </span>
            <span style={styles.footerSep}>|</span>
            <span style={styles.footerItem}>
              <span style={{ color: 'var(--warning)' }}>●</span> {summary.total_modifications} modification(s)
            </span>
            <span style={styles.footerSep}>|</span>
            <span style={styles.footerItem}>
              <span style={{ color: 'var(--danger)' }}>●</span> {summary.total_suppressions} suppression(s)
            </span>
            <span style={styles.footerSep}>|</span>
            <span style={{ ...styles.footerItem, color: 'var(--primary)', fontWeight: 600 }}>
              Total : {summary.total_operations} opération(s)
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: 14,
  },
  summaryCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '18px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: 14,
  },
  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  summaryVal: {
    fontFamily: 'var(--font-display)',
    fontSize: 28,
    fontWeight: 800,
    lineHeight: 1,
  },
  summaryLabel: {
    fontSize: 11,
    color: 'var(--text-muted)',
    marginTop: 3,
  },
  tableFooter: {
    padding: '14px 20px',
    borderTop: '1px solid var(--border)',
    display: 'flex',
    gap: 8,
    alignItems: 'center',
    flexWrap: 'wrap',
    fontSize: 13,
    color: 'var(--text-secondary)',
    background: 'rgba(14,165,233,0.03)',
  },
  footerItem: { display: 'flex', alignItems: 'center', gap: 6 },
  footerSep: { color: 'var(--border-light)' },
};