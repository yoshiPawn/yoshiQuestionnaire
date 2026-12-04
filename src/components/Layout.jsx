import { CAMP } from '../config/camp.js';
import { isDemoMode } from '../lib/supabase.js';

const NAV = [
  { to: '/', label: '回答する', match: ['/', '/mode', '/calendar', '/confirm', '/done', '/edit'] },
  { to: '/results', label: '集計結果', match: ['/results'] },
  { to: '/candidates', label: '候補比較', match: ['/candidates'] },
];

export default function Layout({ path, children }) {
  return (
    <div className="app">
      <header className="topbar">
        <a href="#/" className="topbar__brand">
          <SnowflakeIcon />
          <span>{CAMP.shortTitle}</span>
        </a>
        <nav className="topbar__nav" aria-label="メインメニュー">
          {NAV.map((n) => (
            <a key={n.to} href={`#${n.to}`} className={n.match.includes(path) ? 'is-active' : ''} aria-current={n.match.includes(path) ? 'page' : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
      </header>
      {isDemoMode && (
        <div className="demo-banner">デモモード：データはこのブラウザ内にのみ保存され、他の人とは共有されません</div>
      )}
      <main className="main">{children}</main>
      <footer className="footer">
        <SnowflakeIcon small /> {CAMP.subtitle}
      </footer>
    </div>
  );
}

export function SnowflakeIcon({ small = false }) {
  const s = small ? 14 : 22;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" className="snowflake-icon">
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
        <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
        <path d="M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2M4 10.2l3.2-.9-.7-3.3M20 13.8l-3.2.9.7 3.3M4 13.8l3.2.9-.7 3.3M20 10.2l-3.2-.9.7-3.3" />
      </g>
    </svg>
  );
}
