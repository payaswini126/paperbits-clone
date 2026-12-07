import { Link } from 'react-router-dom';
export default function NotFound() {
  return <div className="pub-missing"><p className="mono">ERROR 404 · BLOCK NOT FOUND</p><h1>This page wandered off the canvas</h1><Link className="btn btn--ink" to="/">Back home</Link></div>;
}
