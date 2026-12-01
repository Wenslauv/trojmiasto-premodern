import { Link } from 'react-router-dom';

function PlayerLink({ id, name }: { id: string; name: string }) {
  return (
    <Link className="link-btn" to={`/player/${id}`}>
      {name}
    </Link>
  );
}

export default PlayerLink;
