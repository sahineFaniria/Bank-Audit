'use client';
// src/app/client/page.js — Espace client (consultation seulement)
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Wallet, ArrowDownCircle, LogOut, Building2, Clock } from 'lucide-react';

export default function ClientPage() {
  const { user, logout, loading: authLoading } = useAuth();
  const router = useRouter();
  const [clientData, setClientData] = useState(null);
  const [retraits, setRetraits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!user) router.push('/login');
      else if (user.role !== 'client') router.push('/dashboard');
      else fetchData();
    }
  }, [user, authLoading]);

  const fetchData = async () => {
    try {
      const [clientRes, retraitsRes] = await Promise.all([
        api.get('/clients/'),
        api.get('/retraits/'),
      ]);
      const clients = Array.isArray(clientRes.data) ? clientRes.data : clientRes.data.results || [];
      setClientData(clients[0] || null);
      setRetraits(Array.isArray(retraitsRes.data) ? retraitsRes.data : retraitsRes.data.results || []);
    } catch { }
    finally { setLoading(false); }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  if (authLoading || loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-base)' }}>
        <div style={{ color: 'var(--primary)', fontFamily: 'var(--font-display)', fontSize: 16 }}>Chargement...</div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      {/* Background */}
      <div style={styles.bg} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logo}>
            <div style={styles.logoIcon}><Building2 size={18} color="#0ea5e9" /></div>
            <span style={styles.logoText}>BankAudit</span>
          </div>
          <div style={styles.headerRight}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {user?.first_name} {user?.last_name}
            </span>
            <span className="badge badge-client">Client</span>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <LogOut size={14} /> Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Welcome */}
        <div style={styles.welcome}>
          <h1 style={styles.welcomeTitle}>Bonjour, {user?.first_name} 👋</h1>
          <p style={styles.welcomeSub}>Voici un aperçu de votre compte bancaire</p>
        </div>

        {/* SOLDE CARD */}
        {clientData && (
          <div style={styles.soldeCard}>
            <div style={styles.soldeLeft}>
              <div style={styles.soldeIcon}>
                <Wallet size={28} color="var(--primary)" />
              </div>
              <div>
                <div style={styles.soldeLabel}>Solde disponible</div>
                <div style={styles.soldeValue}>
                  {Number(clientData.solde).toLocaleString('fr-MG')} Ar
                </div>
                <div style={styles.soldeCompte}>Compte : {clientData.numCompte}</div>
              </div>
            </div>
            <div style={styles.soldeRight}>
              <div style={styles.soldeInfoItem}>
                <span style={styles.soldeInfoLabel}>Titulaire</span>
                <span style={styles.soldeInfoVal}>{clientData.nomClient}</span>
              </div>
              <div style={styles.soldeInfoItem}>
                <span style={styles.soldeInfoLabel}>Total retraits</span>
                <span style={styles.soldeInfoVal}>{retraits.length} opération(s)</span>
              </div>
            </div>
          </div>
        )}

        {/* INFO BANNER */}
        <div style={styles.infoBanner}>
          <ArrowDownCircle size={16} color="var(--warning)" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Pour effectuer un retrait, veuillez vous présenter au guichet avec votre bordereau de retrait rempli.
          </span>
        </div>

        {/* HISTORIQUE */}
        <div style={{ marginTop: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Clock size={16} color="var(--text-muted)" />
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
              Historique des retraits
            </span>
          </div>

          {retraits.length === 0 ? (
            <div style={styles.emptyState}>
              <ArrowDownCircle size={32} color="var(--text-muted)" style={{ marginBottom: 8 }} />
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Aucun retrait enregistré</p>
            </div>
          ) : (
            <div style={styles.retraitsList}>
              {retraits.map((r) => (
                <div key={r.numRetrait} style={styles.retraitItem}>
                  <div style={styles.retraitIconWrap}>
                    <ArrowDownCircle size={18} color="var(--warning)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={styles.retraitTop}>
                      <span style={styles.retraitTitle}>Retrait #{r.numRetrait}</span>
                      <span style={styles.retraitMontant}>-{Number(r.montant).toLocaleString('fr-MG')} Ar</span>
                    </div>
                    <div style={styles.retraitBottom}>
                      <span>Chèque : {r.numCheque}</span>
                      <span>•</span>
                      <span>{new Date(r.date_retrait).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                    </div>
                  </div>
                  <div style={styles.retraitSolde}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Solde après</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: parseFloat(r.solde_actuel) > 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {Number(r.solde_actuel).toLocaleString('fr-MG')} Ar
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', background: 'var(--bg-base)', position: 'relative', overflow: 'hidden' },
  bg: {
    position: 'fixed', inset: 0,
    backgroundImage: `radial-gradient(ellipse at 20% 0%, rgba(14,165,233,0.06) 0%, transparent 60%)`,
    pointerEvents: 'none',
  },
  header: {
    background: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border)',
    position: 'sticky', top: 0, zIndex: 100,
  },
  headerInner: {
    maxWidth: 800, margin: '0 auto', padding: '0 24px',
    height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  logo: { display: 'flex', alignItems: 'center', gap: 8 },
  logoIcon: { width: 32, height: 32, background: 'var(--primary-glow)', border: '1px solid rgba(14,165,233,0.2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' },
  headerRight: { display: 'flex', alignItems: 'center', gap: 10 },
  main: { maxWidth: 800, margin: '0 auto', padding: '32px 24px', position: 'relative', zIndex: 1 },
  welcome: { marginBottom: 24 },
  welcomeTitle: { fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 800, color: 'var(--text-primary)' },
  welcomeSub: { fontSize: 14, color: 'var(--text-muted)', marginTop: 4 },
  soldeCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 16,
    padding: '28px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 24,
    marginBottom: 16,
    backgroundImage: 'linear-gradient(135deg, rgba(14,165,233,0.05) 0%, transparent 60%)',
  },
  soldeLeft: { display: 'flex', alignItems: 'center', gap: 18 },
  soldeIcon: { width: 56, height: 56, background: 'var(--primary-glow)', border: '1px solid rgba(14,165,233,0.2)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  soldeLabel: { fontSize: 12, color: 'var(--text-muted)', marginBottom: 4, letterSpacing: '0.05em', textTransform: 'uppercase' },
  soldeValue: { fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 800, color: 'var(--primary)', lineHeight: 1.1 },
  soldeCompte: { fontSize: 12, color: 'var(--text-muted)', marginTop: 4, fontFamily: 'monospace' },
  soldeRight: { display: 'flex', flexDirection: 'column', gap: 12, minWidth: 160 },
  soldeInfoItem: { display: 'flex', flexDirection: 'column', gap: 2 },
  soldeInfoLabel: { fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' },
  soldeInfoVal: { fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' },
  infoBanner: {
    display: 'flex', alignItems: 'flex-start', gap: 10,
    background: 'var(--warning-bg)', border: '1px solid rgba(245,158,11,0.2)',
    borderRadius: 10, padding: '12px 16px', marginBottom: 8,
  },
  emptyState: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 40, textAlign: 'center' },
  retraitsList: { display: 'flex', flexDirection: 'column', gap: 10 },
  retraitItem: {
    background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12,
    padding: '16px', display: 'flex', alignItems: 'center', gap: 14,
    transition: 'border-color 0.15s',
  },
  retraitIconWrap: { width: 38, height: 38, background: 'var(--warning-bg)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  retraitTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  retraitTitle: { fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' },
  retraitMontant: { fontSize: 15, fontWeight: 700, color: 'var(--danger)' },
  retraitBottom: { display: 'flex', gap: 8, fontSize: 12, color: 'var(--text-muted)' },
  retraitSolde: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, flexShrink: 0 },
};