import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();
  const homePath = user?.role ? `/${user.role}` : '/login';

  return (
    <main className="flex min-h-screen items-center justify-center bg-gmu-cream px-4 py-10 font-body">
      <section className="w-full max-w-xl rounded-lg border border-gmu-border bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-gmu-gold/50 bg-gmu-brown font-heading text-sm font-bold text-gmu-gold">
          GMU
        </div>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-gmu-muted">
          Page not found
        </p>
        <h1 className="mt-3 font-heading text-4xl font-bold tracking-tight text-gmu-charcoal sm:text-5xl">
          404
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-gmu-muted">
          The page you are looking for does not exist or may have moved. Use the links below to return to a familiar place.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to={homePath}
            className="inline-flex items-center justify-center rounded-md bg-gmu-brown px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-gmu-charcoal focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 focus:ring-offset-2"
          >
            <Home className="mr-2 h-4 w-4" />
            Go to my portal
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center justify-center rounded-md border border-gmu-border bg-white px-5 py-2.5 text-sm font-medium text-gmu-charcoal transition-colors hover:bg-gmu-cream focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 focus:ring-offset-2"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to login
          </Link>
        </div>
      </section>
    </main>
  );
}
