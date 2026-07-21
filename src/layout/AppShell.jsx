import Header from '../components/layout/Header';

/**
 * AppShell
 * -------------------------------------------------------------------------
 * Application wrapper containing Header navigation chrome and main container.
 */
export default function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-paper">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
