import { Link } from 'react-router-dom';
import logo from './assets/logo.png'; // Adjust the path if needed

export default function Landing() {
  return (
    <div
      className="vh-100 vw-100 d-flex flex-column justify-content-center align-items-center text-center position-relative"
      style={{
        backgroundImage:
          'url("https://31.media.tumblr.com/66a6e65c487254ef4f94f060481ea0a5/tumblr_mr8c9b2HGa1rf78nfo1_400.gif")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        overflow: 'hidden',
        padding: '20px',
      }}
    >
     


      {/* 🌟 Open Welcome Content */}
      <div
        className="text-white px-3"
        style={{
          animation: 'fadeUp 1s ease-out forwards',
        }}
      >
        <h1
          className="display-3 fw-bold mb-4"
          style={{
            color: '#d5f478ff',
            textShadow: '0 0 8px #121818ff',
            animation: 'fadeUp 1s ease-out 0.2s both',
          }}
        >
          Welcome to C-Tracker
        </h1>

        <p
          className="lead mb-5"
          style={{
            maxWidth: '700px',
            margin: '0 auto',
            fontSize: '1.3rem',
            animation: 'fadeUp 1s ease-out 0.4s both',
          }}
        >
           Track real-time locations <br />
           Stay safe with instant panic alerts <br />
           Connect securely with your trusted contacts
        </p>

        <div
          className="d-flex justify-content-center gap-3 flex-wrap"
          style={{ animation: 'fadeUp 1s ease-out 0.6s both' }}
        >
          <Link
            to="/register"
            className="btn btn-success btn-lg rounded-pill px-5 shadow"
            style={{
              backdropFilter: 'blur(8px)',
              backgroundColor: 'rgba(0, 255, 0, 0.6)',
              border: 'none',
            }}
          >
             Get Started
          </Link>
          <Link
            to="/login"
            className="btn btn-outline-light btn-lg rounded-pill px-5 shadow"
            style={{
              backdropFilter: 'blur(8px)',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              border: '2px solid white',
            }}
          >
            🔐 Login
          </Link>
        </div>
      </div>

      {/* 🎨 Animations */}
      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.9; }
        }

        @keyframes slideIn {
          from { transform: translateX(-100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
