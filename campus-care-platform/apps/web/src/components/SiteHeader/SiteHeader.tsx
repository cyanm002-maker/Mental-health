'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { readVaultState } from '@/lib/localVault';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/rooms', label: 'Rooms' },
  { href: '/stories', label: 'Stories' },
  { href: '/balance', label: 'Balance' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');

  useEffect(() => {
    const sync = () => {
      const state = readVaultState();
      setDisplayName(state.isAuthenticatedPreview ? state.authDisplayName : '');
    };
    sync();
    window.addEventListener('campuscare:vault-updated', sync);
    return () => window.removeEventListener('campuscare:vault-updated', sync);
  }, []);

  return (
    <header className="site-header">
      <Link href="/" className="brand-mark" aria-label="CampusCare Home">
        <span>Campus</span>
        <span className="brand-plus" aria-hidden="true">+</span>
        <span>Care</span>
      </Link>

      <nav className="nav-links" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link${isActive ? ' active' : ''}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="header-actions">
        <Link href="/signin" className="btn-pill" style={{ padding: '0.52rem 1rem' }}>
          {displayName ? `Hi, ${displayName.split(' ')[0]}` : 'Sign in'}
        </Link>
        <Link href="/signup" className="btn-pill btn-pill-dark" style={{ padding: '0.54rem 1.15rem' }}>
          <span>Start program</span>
          <span className="btn-dot" aria-hidden="true" />
        </Link>
        <button
          type="button"
          className="btn-circle mobile-menu-toggle"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? '×' : '≡'}
        </button>
      </div>

      {menuOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 0.5rem)',
            left: 0,
            right: 0,
            background: 'rgba(255,255,255,0.96)',
            backdropFilter: 'blur(18px)',
            borderRadius: '24px',
            padding: '1rem',
            border: '1px solid rgba(16,21,27,0.08)',
            boxShadow: '0 20px 50px rgba(24,52,92,0.12)',
            display: 'grid',
            gap: '0.35rem',
          }}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link${pathname === item.href ? ' active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/signin" className="nav-link" onClick={() => setMenuOpen(false)}>
            Sign In
          </Link>
          <Link href="/signup" className="nav-link" onClick={() => setMenuOpen(false)}>
            Sign Up
          </Link>
        </div>
      )}
    </header>
  );
}
