'use client';
// src/app/dashboard/page.js
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import {
  Users, ArrowDownCircle, ClipboardList,
  TrendingDown, UserCog, PlusCircle, RefreshCw, Pencil, Trash2
} from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ clients: 0, retraits: 0, audit: null, caissiers: 0 });
  const [recentRetraits, setRecentRetraits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [clientsRes, retraitsRes] = await Promise.all([
        api.get('/clients/'),
        api.get('/retraits/'),
      ]);

      let auditData = null;
      let caissiersCount = 0;

      if (user.role === 'superadmin') {
        const [auditRes, caissiersRes] = await Promise.all([
          api.get('/audit/'),
          api.get('/caissiers/'),
        ]);
        auditData = auditRes.data.summary;
        caissiersCount = caissiersRes.data.length || caissiersRes.data.count || 0;
      }

      setStats({
        clients: clientsRes.data.length || clientsRes.data.count || 0,
        retraits: retraitsRes.data.length || retraitsRes.data.count || 0,
        audit: auditData,
        caissiers: caissiersCount,
      });
      const list = Array.isArray(retraitsRes.data) ? retraitsRes.data : retraitsRes.data.results || [];
      setRecentRetraits(list.slice(0, 5));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const isSuperAdmin = user.role === 'superadmin';

  return (
    <div>
      <div className="page-title">
        {isSuperAdmin ? 'Tableau de bord — Super Admin' : 'Tableau de bord — Caissier'}
      </div>
      <p className="page-subtitle">
        Bonjour <strong style={{ color: 'var(--text-primary)' }}>{user.first_name}</strong>,{' '}
        {isSuperAdmin ? 'voici un aperçu global du système.' : 'voici vos opérations du jour.'}
      </p>

      {/* STATS */}
      <div style={styles.statsGrid}>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(14,165,233,0.12)' }}>
            <Users size={22} color="var(--primary)" />
          </div>
          <div>
            <div className="stat-value">{loading ? '—' : stats.clients}</div>
            <div className="stat-label">Clients enregistrés</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--warning-bg)' }}>
            <ArrowDownCircle size={22} color="var(--warning)" />
          </div>
          <div>
            <div className="stat-value">{loading ? '—' : stats.retraits}</div>
            <div className="stat-label">Total retraits</div>
          </div>
        </div>

        {isSuperAdmin && (
          <>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'var(--success-bg)' }}>
                <ClipboardList size={22} color="var(--success)" />
              </div>
              <div>
                <div className="stat-value">{loading ? '—' : (stats.audit?.total_operations ?? 0)}</div>
                <div className="stat-label">Opérations auditées</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'var(--purple-bg)' }}>
                <UserCog size={22} color="var(--purple)" />
              </div>
              <div>
                <div className="stat-value">{loading ? '—' : stats.caissiers}</div>
                <div className="stat-label">Caissiers actifs</div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* AUDIT SUMMARY (super admin) */}
      {isSuperAdmin && stats.audit && (
        <div style={{ marginTop: 24 }}>
          <div style={styles.sectionTitle}>Résumé des opérations (audit)</div>
          <div style={styles.auditSummary}>
            <div style={styles.auditItem}>
              <div style={{ ...styles.auditDot, background: 'var(--success)' }} />
              <span style={{ color: 'var(--text-secondary)' }}>Insertions</span>
              <span style={{ ...styles.auditCount, color: 'var(--success)' }}>{stats.audit.total_insertions}</span>
            </div>
            <div style={styles.auditItem}>
              <div style={{ ...styles.auditDot, background: 'var(--warning)' }} />
              <span style={{ color: 'var(--text-secondary)' }}>Modifications</span>
              <span style={{ ...styles.auditCount, color: 'var(--warning)' }}>{stats.audit.total_modifications}</span>
            </div>
            <div style={styles.auditItem}>
              <div style={{ ...styles.auditDot, background: 'var(--danger)' }} />
              <span style={{ color: 'var(--text-secondary)' }}>Suppressions</span>
              <span style={{ ...styles.auditCount, color: 'var(--danger)' }}>{stats.audit.total_suppressions}</span>
            </div>
          </div>
        </div>
      )}

      {/* RECENT RETRAITS */}
      <div style={{ marginTop: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={styles.sectionTitle}>Retraits récents</div>
          <Link href="/dashboard/retraits">
            <button className="btn btn-ghost btn-sm">Voir tout</button>
          </Link>
        </div>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>Chargement...</div>
          ) : recentRetraits.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
              Aucun retrait enregistré
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>N° Retrait</th>
                    <th>N° Chèque</th>
                    <th>Client</th>
                    <th>Montant</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRetraits.map((r) => (
                    <tr key={r.numRetrait}>
                      <td><span style={{ color: 'var(--primary)', fontWeight: 600 }}>#{r.numRetrait}</span></td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.numCheque}</td>
                      <td>{r.nomClient}</td>
                      <td>
                        <span style={{ color: 'var(--warning)', fontWeight: 600 }}>
                          {Number(r.montant).toLocaleString('fr-MG')} Ar
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                        {new Date(r.date_retrait).toLocaleDateString('fr-FR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div style={{ marginTop: 28 }}>
        <div style={styles.sectionTitle}>Actions rapides</div>
        <div style={styles.quickActions}>
          <Link href="/dashboard/retraits" style={{ textDecoration: 'none' }}>
            <button className="btn btn-primary">
              <PlusCircle size={16} /> Nouveau retrait
            </button>
          </Link>
          <Link href="/dashboard/clients" style={{ textDecoration: 'none' }}>
            <button className="btn btn-ghost">
              <Users size={16} /> Voir les clients
            </button>
          </Link>
          {isSuperAdmin && (
            <Link href="/dashboard/audit" style={{ textDecoration: 'none' }}>
              <button className="btn btn-ghost">
                <ClipboardList size={16} /> Consulter l'audit
              </button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    gap: 16,
  },
  sectionTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: 15,
    fontWeight: 700,
    color: 'var(--text-primary)',
    marginBottom: 12,
  },
  auditSummary: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '16px 24px',
    display: 'flex',
    gap: 32,
    flexWrap: 'wrap',
  },
  auditItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    fontSize: 14,
  },
  auditDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
  },
  auditCount: {
    fontFamily: 'var(--font-display)',
    fontSize: 20,
    fontWeight: 700,
    marginLeft: 4,
  },
  quickActions: {
    display: 'flex',
    gap: 12,
    flexWrap: 'wrap',
  },
};