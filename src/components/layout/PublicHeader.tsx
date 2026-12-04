import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui';
import { ThemeMenu } from '../ThemeMenu';
import { APP_NAME } from '../../shared/constants';
import { cn } from '../../lib/utils';

const links = [
  { to: '/platform', label: 'Platform' },
  { to: '/journey', label: 'Student Journey' },
  { to: '/about', label: 'About' },
  { to: '/deployment', label: 'Deployment' },
];

export function PublicHeader() {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5" aria-label={`${APP_NAME} home`}>
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-strong font-display text-sm font-bold text-white shadow-soft">
            P
          </span>
          <span className="leading-tight">
            <span className="block font-display text-sm font-semibold tracking-[0.2em] text-ink">{APP_NAME}</span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-ink-subtle sm:block">
              Professional profiling
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Public pages">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition',
                  isActive ? 'bg-canvas-soft text-ink' : 'text-ink-muted hover:bg-canvas-soft/70 hover:text-ink',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeMenu />
          {user ? (
            <Link to={user.role === 'admin' ? '/admin' : '/app'}>
              <Button size="sm" icon={ArrowRight}>Open my portal</Button>
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden sm:block">
                <Button size="sm" variant="ghost">Sign in</Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Get started</Button>
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="rounded-xl border border-line p-2 text-ink-muted transition hover:bg-canvas-soft md:hidden"
            aria-expanded={open}
            aria-controls="public-mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div id="public-mobile-nav" className="border-t border-line bg-surface px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col" aria-label="Public pages">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2.5 text-sm font-medium',
                    isActive ? 'bg-canvas-soft text-ink' : 'text-ink-muted hover:bg-canvas-soft/70 hover:text-ink',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            {!user ? (
              <Link to="/login" className="mt-1 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-canvas-soft/70 hover:text-ink">
                Sign in
              </Link>
            ) : null}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
