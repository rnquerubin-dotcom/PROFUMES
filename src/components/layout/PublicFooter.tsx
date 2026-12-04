import { Link } from 'react-router-dom';
import { APP_NAME, APP_TAGLINE, DISCLAIMER } from '../../shared/constants';

const columns = [
  {
    title: 'Platform',
    links: [
      { to: '/platform', label: 'Platform overview' },
      { to: '/journey', label: 'Student journey' },
      { to: '/deployment', label: 'Deployment & data' },
    ],
  },
  {
    title: 'PROFUMES',
    links: [
      { to: '/about', label: 'About the system' },
      { to: '/register', label: 'Create an account' },
      { to: '/login', label: 'Sign in' },
    ],
  },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-line bg-canvas-soft/40">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-strong font-display text-xs font-bold text-white">P</span>
              <span className="font-display text-sm font-semibold tracking-[0.18em] text-ink">{APP_NAME}</span>
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
              Professional profiling, competency assessment, career direction, résumé and portfolio development for
              fourth-year IT students and IT graduates.
            </p>
            <p className="mt-3 text-xs font-medium text-teal-700">{APP_TAGLINE}</p>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">{column.title}</p>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-sm text-ink-muted transition hover:text-ink">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-8 border-t border-line pt-5">
          <p className="text-[11px] leading-relaxed text-ink-subtle">{DISCLAIMER}</p>
          <p className="mt-2 text-[11px] text-ink-subtle">
            © {new Date().getFullYear()} {APP_NAME}. Records belong to the people who entered them.
          </p>
        </div>
      </div>
    </footer>
  );
}
