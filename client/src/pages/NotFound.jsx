import { Link } from 'react-router-dom';
import mapArt from './assets/Location tracking-bro.svg';

export default function NotFound() {
  return (
    <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center text-center p-4 ct-app-bg">
      <img src={mapArt} alt="" style={{ width: 'min(340px, 80vw)' }} />
      <h1 className="mt-2">Oops, we got a little lost!</h1>
      <p className="text-secondary">This page doesn’t exist. Let’s take you back somewhere safe.</p>
      <Link to="/" className="btn btn-primary btn-lg">🏡 Go home</Link>
    </div>
  );
}
