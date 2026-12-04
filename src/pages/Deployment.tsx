import { Link } from 'react-router-dom';
import { ArrowRight, Database, Globe2, Lock, MonitorCog, Server, ShieldCheck, TriangleAlert } from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { Badge, Button, Card } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

const modes = [
  {
    icon: Globe2,
    title: 'Static mode',
    badge: 'GitHub Pages',
    text: 'The React application is built with Vite and published as static files. There is no API process behind it.',
    points: [
      'Routing uses hash URLs, so deep links work without server rewrites.',
      'Records and accounts are stored in this browser’s localStorage under profumes.static.v1.',
      'Passwords are hashed in the browser for demonstration; this is not secure account management.',
      'Data does not follow the person to another browser or device.',
      'A shared portfolio link cannot serve another person’s browser storage, so public sharing is disabled in this mode.',
    ],
  },
  {
    icon: Server,
    title: 'Server mode',
    badge: 'Express + SQLite',
    text: 'The same interface talks to an Express API that owns authentication, authorisation and persistence.',
    points: [
      'Accounts, sessions and every record live in one SQLite database.',
      'Passwords are hashed with scrypt and a per-account random salt; plaintext is never stored.',
      'Sessions are bearer tokens with a seven-day expiry, revoked on sign-out or suspension.',
      'Role checks and record ownership are enforced on the server, not in the browser.',
      'Uploaded files are stored by the server file adapter, not embedded in records.',
    ],
  },
];

export default function DeploymentPage() {
  const { runtime } = useAuth();
  const currentMode = runtime?.mode === 'server' ? 'server mode' : 'static mode';

  return (
    <div className="min-h-screen">
      <PublicHeader />

      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
          <Badge tone="brand">Deployment & platform information</Badge>
          <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
            What is actually hosting this, and what it can and cannot do.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            This page is reading the live build: you are currently using <strong className="text-ink">{currentMode}</strong>.
            The two modes share the same interface, algorithms and data contract, but they do not offer the same
            persistence or security.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link to="/register"><Button icon={ArrowRight}>Create an account</Button></Link>
            <Link to="/platform"><Button variant="secondary">Platform overview</Button></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-2">
          {modes.map((mode) => (
            <Card key={mode.title} className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <mode.icon className="h-5 w-5 text-brand-600" />
                  <h2 className="font-display text-lg font-semibold text-ink">{mode.title}</h2>
                </div>
                <Badge tone={mode.title === 'Static mode' ? 'warning' : 'success'}>{mode.badge}</Badge>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{mode.text}</p>
              <ul className="mt-4 space-y-2">
                {mode.points.map((point) => (
                  <li key={point} className="flex gap-2 text-xs leading-relaxed text-ink-muted">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" aria-hidden />
                    {point}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-canvas-soft/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-teal-700" />
                <h2 className="font-display text-lg font-semibold text-ink">Account security</h2>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted">
                <li>Email and password only. There is no third-party or social sign-in.</li>
                <li>Server mode hashes passwords with scrypt and a unique salt per account.</li>
                <li>Session tokens expire after seven days and are revoked on sign-out or suspension.</li>
                <li>Administrator routes and student records are checked on the server for every request.</li>
                <li>Password visibility toggles exist only in the interface; no password is logged.</li>
              </ul>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-brand-600" />
                <h2 className="font-display text-lg font-semibold text-ink">Data handling</h2>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted">
                <li>Records are stored in the browser (static) or the institution’s database (server).</li>
                <li>No third-party analytics, advertising or external AI service receives your records.</li>
                <li>Public portfolio visibility is controlled section by section and is off by default.</li>
                <li>Activity logs record administrative actions and assessment submissions.</li>
                <li>Deleting browser storage in static mode permanently removes those local records.</li>
              </ul>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-brand-600" />
                <h2 className="font-display text-lg font-semibold text-ink">Requirements</h2>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted">
                <li>Static: any static host. This deployment uses GitHub Pages and a GitHub Actions workflow.</li>
                <li>Server: Node 22.5+ with the built-in SQLite module, plus a writable directory for the database and uploads.</li>
                <li>Configure <code className="rounded bg-canvas-soft px-1">PORT</code>, <code className="rounded bg-canvas-soft px-1">CORS_ORIGIN</code> and <code className="rounded bg-canvas-soft px-1">DEMO_MODE</code> for server mode.</li>
                <li>Email verification and password-reset email require an email provider and are not configured here.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/60 p-5">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden />
          <div>
            <h2 className="font-display text-base font-semibold text-ink">What this deployment does not provide</h2>
            <ul className="mt-2 grid gap-2 text-xs leading-relaxed text-ink-muted sm:grid-cols-2">
              <li>GitHub Pages does not provide server-side authentication, a shared database or file uploads.</li>
              <li>Static-mode accounts are not suitable for real student records.</li>
              <li>There is no email delivery, so no verification mail and no self-service password reset.</li>
              <li>There is no automated backup service; a server deployment needs its own database backup plan.</li>
            </ul>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <MonitorCog className="h-5 w-5 text-brand-600" />
              <h3 className="font-display text-base font-semibold text-ink">Run the static build locally</h3>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-panel px-4 py-3 text-[11px] leading-relaxed text-white/80">
{`npm ci
npm run build:static
npm run preview`}
            </pre>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              The production site is generated by the Deploy PROFUMES to GitHub Pages workflow on every push to main.
            </p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Server className="h-5 w-5 text-teal-700" />
              <h3 className="font-display text-base font-semibold text-ink">Run server mode locally</h3>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-panel px-4 py-3 text-[11px] leading-relaxed text-white/80">
{`npm ci
npm run dev:api   # API on :8787
npm run dev       # Vite on :5173
# set VITE_DATA_MODE=server for the web app`}
            </pre>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              The first start creates the SQLite database and seeds demonstration records, which are labelled as demo data.
            </p>
          </Card>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
