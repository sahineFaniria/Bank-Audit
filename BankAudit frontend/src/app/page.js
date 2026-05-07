// src/app/page.js — Redirection automatique
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) router.push('/login');
      else if (user.role === 'client') router.push('/client');
      else router.push('/dashboard');
    }
  }, [user, loading]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-base)' }}>
      <div style={{ color: 'var(--primary)', fontFamily: 'var(--font-display)', fontSize: 16 }}>
        Redirection...
      </div>
    </div>
  );
}

// ============================================================
// next.config.js (à la racine du projet)
// ============================================================
/*
/** @type {import('next').NextConfig} * /
const nextConfig = {
  // Autorise les requêtes vers l'API Django
}

module.exports = nextConfig
*/