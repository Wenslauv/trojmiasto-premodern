import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import EventsPage from './pages/EventsPage';
import PlayersPage from './pages/PlayersPage';
import PlayerPage from './pages/PlayerPage';
import EventPage from './pages/EventPage';
import DecksPage from './pages/DecksPage';
import DeckPage from './pages/DeckPage';

// "pages" is the path of the pages inside the section, which keep it highlighted.
const SECTIONS: { to: string; label: string; pages?: string }[] = [
  { to: '/', label: 'Home' },
  { to: '/events', label: 'Events', pages: '/event/' },
  { to: '/players', label: 'Players', pages: '/player/' },
  { to: '/decks', label: 'Decks', pages: '/deck/' },
];

const MANA_COLORS = ['w', 'u', 'b', 'r', 'g'] as const;

function App() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <div className="app-shell">
      <header className="topbar">
        <h1 className="brand">
          <Link to="/" className="brand-link">
            <span>Trojmiasto</span>
            <span className="brand-format">Premodern</span>
          </Link>
        </h1>
        <nav>
          {SECTIONS.map(({ to, label, pages }) => {
            const active = pathname === to || (pages !== undefined && pathname.startsWith(pages));
            return (
              <Link key={to} to={to} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>
                {label}
              </Link>
            );
          })}
        </nav>
      </header>
      <div className="mana-stripe" aria-hidden="true">
        {MANA_COLORS.map((color) => (
          <span key={color} style={{ background: `var(--mana-${color})` }} />
        ))}
      </div>
      <main className={isHome ? 'content content-home' : 'content'}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/event/:id" element={<EventPage />} />
          <Route path="/players" element={<PlayersPage />} />
          <Route path="/player/:id" element={<PlayerPage />} />
          <Route path="/decks" element={<DecksPage />} />
          <Route path="/deck/:id" element={<DeckPage />} />
          <Route path="*" element={<Navigate to="/events" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;
