import Link from 'next/link'
export default function ModulesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--canvas)' }}>
      <header style={{ background: '#D4A24C', borderBottom: '1px solid rgba(15,34,55,.14)' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto', padding: '0 24px', height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link href="/" style={{ fontFamily: 'var(--serif)', fontSize: 26, fontWeight: 600, color: '#0F2237', textDecoration: 'none', letterSpacing: '-0.02em' }}>EtagIA<span style={{ color: '#fff' }}>.</span></Link>
          <nav style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <Link href="/" style={{ color: '#0F2237', fontWeight: 500, fontSize: 15, textDecoration: 'none' }}>Accueil</Link>
            <Link href="/auth" style={{ background: '#0F2237', color: '#fff', fontWeight: 600, fontSize: 14, padding: '9px 16px', borderRadius: 10, textDecoration: 'none' }}>Se connecter</Link>
          </nav>
        </div>
      </header>
      <main style={{ maxWidth: 1180, margin: '0 auto', padding: '40px 24px 80px' }}>{children}</main>
    </div>
  )
}
