import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cardArt } from '../lib/cardArt';
import { formatDate, getHome } from '../lib/data';
import { useData } from '../lib/useData';
import { useTitle } from '../lib/useTitle';
import ManaPips from '../components/ManaPips';
import VenueMark from '../components/VenueMark';
import type { HomeData } from '../types';

const resource = (file: string) => `${import.meta.env.BASE_URL}resources/${file}`;

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const SECTIONS: { to: string; count: 'events' | 'players' | 'decks'; name: string; icon: ReactNode }[] = [
  {
    to: '/events',
    count: 'events',
    name: 'Events',
    icon: (
      <Icon>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </Icon>
    ),
  },
  {
    to: '/players',
    count: 'players',
    name: 'Players',
    icon: (
      <Icon>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </Icon>
    ),
  },
  {
    to: '/decks',
    count: 'decks',
    name: 'Decks',
    icon: (
      <Icon>
        <rect x="8" y="3" width="12" height="16" rx="2" />
        <path d="M5 7v12a2 2 0 0 0 2 2h9" />
      </Icon>
    ),
  },
];

const VENUES = [
  {
    name: 'SideQuest',
    url: 'https://sidequest.pl',
    site: 'sidequest.pl',
    logo: 'sidequest-logo.svg',
    when: 'Gdańsk · every Monday',
    logoClass: 'home-venue-logo',
  },
  {
    name: 'Futurex',
    url: 'https://futurex.pl',
    site: 'futurex.pl',
    logo: 'futurex-logo.svg',
    when: 'Gdynia · once a month',
    logoClass: 'home-venue-logo home-venue-logo-wide',
  },
];

function LastEvent({ event }: { event: NonNullable<HomeData['lastEvent']> }) {
  const { card, winner } = event;
  return (
    <Link to={`/event/${event.id}`} className={card ? 'home-card home-last home-last-with-art' : 'home-card home-last'}>
      {card && (
        <span className="home-last-art">
          <img src={cardArt(card.id)} alt="" title={`${card.name}, art by ${card.artist}`} />
        </span>
      )}
      <span className="home-last-fact">
        <span className="fact-card-label">Last event · {formatDate(event.date)}</span>
        <span className="home-last-name">
          <VenueMark place={event.place} className="event-mark" />
          {event.name}
        </span>
      </span>
      <span className="home-last-fact">
        <span className="fact-card-label">Winner</span>
        <span className="home-last-name">{winner.playerName}</span>
      </span>
      <span className="home-last-fact">
        <span className="fact-card-label">Deck</span>
        <span className="home-last-name">
          {winner.deck.name} <ManaPips colors={winner.deck.colors} />
        </span>
      </span>
    </Link>
  );
}

function HomePage() {
  useTitle();
  const state = useData(getHome, []);
  // The page is useful without the numbers, so it does not wait for them and shows no error.
  const home = state.status === 'ready' ? state.data : null;

  return (
    <div className="home">
      <section className="home-hero">
        <div className="home-emblem">
          <span className="home-ring home-ring-1" aria-hidden="true" />
          <span className="home-ring home-ring-2" aria-hidden="true" />
          <span className="home-ring home-ring-3" aria-hidden="true" />
          <span className="home-ring home-ring-4" aria-hidden="true" />
          <div className="home-emblem-disc">
            <img src={resource('premodern-emblem.png')} alt="" />
          </div>
        </div>
        <h2 className="home-title">
          Trojmiasto <span>Premodern</span>
        </h2>
      </section>

      <div className="home-body">
        {state.status === 'loading' && <div className="home-card home-last" />}
        {home?.lastEvent && <LastEvent event={home.lastEvent} />}

        <nav className="home-sections" aria-label="Sections">
          {SECTIONS.map((section) => (
            <Link key={section.to} to={section.to} className="home-card home-section">
              <span className="home-section-icon">{section.icon}</span>
              <span className="home-section-name">{section.name}</span>
              {home && <span className="home-section-count">{home[section.count]}</span>}
              <svg
                className="home-section-arrow"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          ))}
        </nav>

        <div className="home-venues">
          {VENUES.map((venue) => (
            <a
              key={venue.name}
              href={venue.url}
              target="_blank"
              rel="noopener noreferrer"
              className="home-card home-venue"
            >
              <span className="home-venue-banner">
                <img className={venue.logoClass} src={resource(venue.logo)} alt={venue.name} />
              </span>
              <span className="home-venue-info">
                <span className="home-venue-when">{venue.when}</span>
                <span className="home-venue-site">
                  {venue.site}
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M7 17L17 7M9 7h8v8" />
                  </svg>
                </span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

export default HomePage;
