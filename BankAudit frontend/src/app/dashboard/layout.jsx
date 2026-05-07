'use client';
// src/app/dashboard/layout.js
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, Users, ArrowDownCircle,
  ClipboardList, UserCog, LogOut, Building2,
  ChevronRight, Shield, Briefcase
} from 'lucide-react';

const NAV_SUPERADMIN = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Tableau de bord' },
  { href: '/dashboard/clients', icon: Users, label: 'Clients' },
  { href: '/dashboard/retraits', icon: ArrowDownCircle, label: 'Retraits' },
  { href: '/dashboard/audit', icon: ClipboardList, label: 'Audit', badge: 'Admin' },
  { href: '/dashboard/caissiers', icon: UserCog, label: 'Caissiers', badge: 'Admin' },
];

const NAV_CAISSIER = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Tableau de bord' },
  { href: '/dashboard/clients', icon: Users, label: 'Clients' },
  { href: '/dashboard/retraits', icon: ArrowDownCircle, label: 'Retraits' },
];

export default function DashboardLayout({ children }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) {
      if (!user) router.push('/login');
      else if (user.role === 'client') router.push('/client');
    }
  }, [user, loading]);

  if (loading || !user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-base)' }}>
        <div style={{ color: 'var(--primary)', fontFamily: 'var(--font-display)', fontSize: 18 }}>Chargement...</div>
      </div>
    );
  }

  const navItems = user.role === 'superadmin' ? NAV_SUPERADMIN : NAV_CAISSIER;

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const RoleIcon = user.role === 'superadmin' ? Shield : Briefcase;
  const roleLabel = user.role === 'superadmin' ? 'Super Admin' : 'Caissier';
  const roleBadgeClass = user.role === 'superadmin' ? 'badge-admin' : 'badge-caissier';

  return (
    <div style={styles.layout}>
      {/* SIDEBAR */}
      <aside style={styles.sidebar}>
        {/* Logo */}
        <div style={styles.sidebarLogo}>
          <div style={styles.logoIcon}>
            <Building2 size={20} color="#0ea5e9" />
          </div>
          <span style={styles.logoText}>BankAudit</span>
        </div>

        {/* Nav */}
        <nav style={styles.nav}>
          <div style={styles.navSection}>Navigation</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} style={{ textDecoration: 'none' }}>
                <div style={{ ...styles.navItem, ...(active ? styles.navItemActive : {}) }}>
                  <Icon size={18} style={{ flexShrink: 0, color: active ? 'var(--primary)' : 'var(--text-muted)' }} />
                  <span style={{ ...styles.navLabel, color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="badge badge-admin" style={{ fontSize: 10, padding: '2px 6px', marginLeft: 'auto' }}>
                      {item.badge}
                    </span>
                  )}
                  {active && <ChevronRight size={14} style={{ marginLeft: 'auto', color: 'var(--primary)' }} />}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* User info */}
        <div style={styles.sidebarFooter}>
          <div style={styles.userInfo}>
            <div style={styles.avatar}>
              <RoleIcon size={16} color={user.role === 'superadmin' ? 'var(--purple)' : 'var(--primary)'} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={styles.userName}>{user.first_name} {user.last_name}</div>
              <span className={`badge ${roleBadgeClass}`} style={{ fontSize: 10 }}>{roleLabel}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
            <LogOut size={14} />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main style={styles.main}>
        <div style={styles.content} className="fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}

const styles = {
  layout: {
    display: 'flex',
    height: '100vh',
    overflow: 'hidden',
    background: 'var(--bg-base)',
  },
  sidebar: {
    width: 'var(--sidebar-width)',
    flexShrink: 0,
    background: 'var(--bg-surface)',
    borderRight: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  sidebarLogo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '20px 20px 16px',
    borderBottom: '1px solid var(--border)',
  },
  logoIcon: {
    width: 36,
    height: 36,
    background: 'var(--primary-glow)',
    border: '1px solid rgba(14,165,233,0.2)',
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 17,
    color: 'var(--text-primary)',
  },
  nav: {
    flex: 1,
    padding: '16px 12px',
    overflowY: 'auto',
  },
  navSection: {
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    padding: '0 8px',
    marginBottom: 8,
    marginTop: 4,
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 10px',
    borderRadius: 8,
    cursor: 'pointer',
    marginBottom: 2,
    transition: 'background 0.15s',
    textDecoration: 'none',
  },
  navItemActive: {
    background: 'var(--primary-glow)',
    border: '1px solid rgba(14,165,233,0.15)',
  },
  navLabel: {
    fontSize: 13.5,
    fontWeight: 500,
  },
  sidebarFooter: {
    padding: '16px 12px',
    borderTop: '1px solid var(--border)',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 10,
    background: 'var(--bg-hover)',
    border: '1px solid var(--border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  userName: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    marginBottom: 2,
  },
  main: {
    flex: 1,
    overflow: 'auto',
    background: 'var(--bg-base)',
  },
  content: {
    padding: '32px',
    maxWidth: 1200,
    margin: '0 auto',
  },
};