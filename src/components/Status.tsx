import { Link } from 'react-router-dom';

export function Loading() {
  return (
    <p className="status" role="status">
      Loading…
    </p>
  );
}

type Back = { to: string; label: string };

export function ErrorMessage({ message, back = { to: '/', label: 'Home page' } }: { message: string; back?: Back }) {
  return (
    <section className="empty-state" role="alert">
      <h2>{message}</h2>
      <Link className="link-btn" to={back.to}>
        {back.label} →
      </Link>
    </section>
  );
}
