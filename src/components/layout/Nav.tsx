'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useBookmarks } from '@/lib/bookmarks';
import { cls } from '@/lib/format';
import { SettingsMenu } from '@/components/experience/SettingsMenu';
import { CommandPalette } from './CommandPalette';
import { AccountButton } from '@/components/account/AccountButton';

export const NAV_LINKS = [
  { href: '/countries', label: 'World' },
  { href: '/technology', label: 'Technology' },
  { href: '/compare', label: 'Compare' },
  { href: '/history', label: 'History' },
  { href: '/global-defence', label: 'Data' },
  { href: '/challenges', label: 'Challenges' },
  { href: '/articles', label: 'Articles' },
];

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cls('inline-flex items-center gap-2.5', className)}>
      {/* Same geometry as the master logo, public/logo.svg, without its ink background */}
      <svg width="22" height="22" viewBox="0 0 64 64" aria-hidden="true">
        <rect x="9" y="9" width="46" height="46" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M32 3v11M32 50v11M3 32h11M50 32h11" stroke="currentColor" strokeWidth="3" />
        <path d="M17 21l7.5 22L32 28l7.5 15L47 21" fill="none" stroke="var(--signal)" strokeWidth="6" strokeMiterlimit="10" />
      </svg>
      <span className="font-display text-[22px] leading-none tracking-[0.06em]">WARFRONT</span>
    </span>
  );
}

export function Nav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  // The menu is open only for the route it was opened on, so navigating closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => {
    const next = typeof v === 'function' ? v(open) : v;
    setOpenAt(next ? pathname : null);
  };
  const { items } = useBookmarks();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenAt(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Pages that open on a light "paper" surface need a solid bar from the start.
  const lightTop =
    pathname.startsWith('/articles') || ['/privacy', '/challenges', '/account', '/sign-in', '/sign-up', '/forgot-password'].includes(pathname);
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-paper focus:px-4 focus:py-2 focus:text-ink-0">
        Skip to content
      </a>
      <header
        className={cls(
          'fixed inset-x-0 top-0 z-50 transition-[background,border-color,backdrop-filter] duration-500',
          scrolled || open || lightTop ? 'border-b border-[var(--line)] bg-ink-0/85 backdrop-blur-md' : 'border-b border-transparent',
        )}
      >
        <nav className="wrap flex h-[var(--nav-h)] items-center justify-between gap-6" aria-label="Primary">
          <Link href="/" className="text-paper" aria-label="WARFRONT home">
            <Logo />
          </Link>

          <ul className="hidden items-center gap-6 lg:flex">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? 'page' : undefined}
                  className={cls(
                    'link-u text-[13px] tracking-[0.02em] transition-colors',
                    isActive(l.href) ? 'text-paper' : 'text-sand hover:text-paper',
                  )}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3 sm:gap-4">
            <button type="button" onClick={() => window.dispatchEvent(new Event('wf:search'))} className="mono-sm flex items-center gap-2 text-sand hover:text-paper" aria-label="Search everything (Ctrl K)" aria-keyshortcuts="Control+K /">
              <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <span className="hidden xl:inline">Search</span>
              <kbd className="hidden border border-[var(--line)] px-1 text-[10px] text-steel xl:inline">Ctrl K</kbd>
            </button>
            <CommandPalette />
            <Link href="/explore?tab=saved" className="mono-sm hidden items-center gap-2 text-sand hover:text-paper sm:inline-flex" aria-label={`Saved ${items.length} items`}>
              <svg width="10" height="13" viewBox="0 0 12 15" aria-hidden="true">
                <path d="M1 1h10v13L6 10.5 1 14z" fill={items.length ? 'var(--signal)' : 'none'} stroke="currentColor" strokeWidth="1.2" />
              </svg>
              Saved <span className="tabular-nums text-paper">{items.length}</span>
            </Link>
            <SettingsMenu />
            <AccountButton className="hidden sm:inline-flex" />
            <button
              type="button"
              className="mono-sm flex items-center gap-3 text-paper lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? 'Close' : 'Menu'}
              <span className="relative block h-[9px] w-5" aria-hidden="true">
                <span className={cls('absolute left-0 h-px w-full bg-current transition-transform duration-500', open ? 'top-1 rotate-45' : 'top-0')} />
                <span className={cls('absolute left-0 h-px w-full bg-current transition-transform duration-500', open ? 'top-1 -rotate-45' : 'top-2')} />
              </span>
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-40 flex flex-col bg-ink-0 pt-[var(--nav-h)] lg:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.2, 0.7, 0.1, 1] }}
          >
            <ul className="wrap flex flex-1 flex-col justify-center gap-1 py-8">
              {NAV_LINKS.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05, duration: 0.6, ease: [0.2, 0.7, 0.1, 1] }}
                  className="border-b border-[var(--line)]"
                >
                  <Link href={l.href} className="flex items-baseline gap-4 py-3.5">
                    <span className="mono-sm text-steel">{String(i + 1).padStart(2, '0')}</span>
                    <span className={cls('display text-[clamp(34px,10vw,64px)]', isActive(l.href) && 'text-signal')}>{l.label}</span>
                  </Link>
                </motion.li>
              ))}
            </ul>
            <div className="wrap flex items-center justify-between gap-4 border-t border-[var(--line)] py-5">
              <span className="flex gap-5">
                <Link href="/explore" className="mono-sm text-sand">Search</Link>
                <Link href="/explore?tab=saved" className="mono-sm text-sand">Saved · {items.length}</Link>
                <Link href="/field-log" className="mono-sm text-sand">Field log</Link>
                <AccountButton />
              </span>
              <span className="mono-sm hidden text-steel sm:inline">The world. The technology. The history.</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
