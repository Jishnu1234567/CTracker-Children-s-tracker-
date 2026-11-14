import { Link } from 'react-router-dom';
import LazyLottie from '../components/LazyLottie';
import LogoMark from '../components/LogoMark';

// Split-screen frame for login/register: an animated illustration panel + the form.
export default function AuthShell({ loadAnimation, sideTitle, sideText, title, subtitle, children }) {
  return (
    <div className="ct-auth-page">
      <div className="ct-auth-wrap">
        <aside className="ct-auth-side">
          <Link to="/" className="d-flex align-items-center gap-2 text-white text-decoration-none">
            <LogoMark size={40} />
            <span className="ct-display fs-3">C-Tracker</span>
          </Link>
          <LazyLottie load={loadAnimation} className="ct-auth-anim" />
          <div>
            <h2 className="h3 mb-1">{sideTitle}</h2>
            <p className="mb-0 opacity-75">{sideText}</p>
          </div>
        </aside>

        <main className="ct-auth-main">
          <Link to="/" className="d-flex d-lg-none align-items-center gap-2 text-decoration-none mb-3">
            <LogoMark size={34} />
            <span className="ct-display fs-4" style={{ color: '#0a6cff' }}>C-Tracker</span>
          </Link>
          <h1 className="mb-1">{title}</h1>
          <p className="text-secondary mb-4">{subtitle}</p>
          {children}
        </main>
      </div>
    </div>
  );
}
