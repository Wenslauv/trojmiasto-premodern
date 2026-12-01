import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage';
import EventsPage from './pages/EventsPage';
import PlayersPage from './pages/PlayersPage';
import PlayerPage from './pages/PlayerPage';
import EventPage from './pages/EventPage';
import DecksPage from './pages/DecksPage';
import DeckPage from './pages/DeckPage';

function App() {
  const isHome = useLocation().pathname === '/';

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
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/events">Events</NavLink>
          <NavLink to="/players">Players</NavLink>
          <NavLink to="/decks">Decks</NavLink>
        </nav>
      </header>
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
    </div>
  );
}

export default App;
