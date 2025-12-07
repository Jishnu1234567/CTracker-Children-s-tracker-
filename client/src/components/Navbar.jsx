import { Link, useLocation, useNavigate } from 'react-router-dom';
import logo from '../pages/assets/logo.png';
import { FaHome, FaUserFriends, FaUserCircle } from 'react-icons/fa';
import { FiLogOut } from 'react-icons/fi';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const hiddenPaths = ['/', '/login', '/register'];
  const showOnlyLogo = hiddenPaths.includes(location.pathname);

  const handleLogout = () => {
    localStorage.removeItem('token');
    sessionStorage.clear();
    navigate('/login');
  };

  const Logo = () => (
    <Link to="/" className="navbar-brand d-flex align-items-center position-relative">
      <img
        src={logo}
        alt="C-Tracker Logo"
        style={{
          width: '120px',
          height: 'auto',
          objectFit: 'contain',
          animation: 'pulse 2s infinite ease-in-out',
        }}
      />
    </Link>
  );

  if (showOnlyLogo) {
    return (
      <div className="position-absolute" style={{ top: '10px', left: '20px', zIndex: 1000 }}>
        <Logo />
      </div>
    );
  }

  return (
    <div className="position-relative">
      {/* Navbar with background image */}
      <nav
        className="navbar navbar-expand-lg navbar-light shadow-lg px-4 py-1" // reduced height here
        style={{
          backgroundImage: `url("https://newsroom.arm.com/wp-content/uploads/2024/10/GettyImages-1372155500.jpg")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: '1rem',
          margin: '20px',
        }}
      >
        <div className="container d-flex align-items-center justify-content-between">
          <Link className="navbar-brand d-flex align-items-center" to="/dashboard">
            <img
              src={logo}
              alt="C-Tracker Logo"
              style={{
                width: '70px',
                height: 'auto',
                objectFit: 'contain',
                animation: 'pulse 2s infinite ease-in-out',
                marginRight: '10px',
              }}
            />
          </Link>

          <div className="collapse navbar-collapse justify-content-end">
            <ul className="navbar-nav align-items-center gap-3">
              <li className="nav-item">
                <Link to="/dashboard" className="nav-link text-danger d-flex align-items-center gap-2 hover-underline">
                  <FaHome /> Home
                </Link>
              </li>
              <li className="nav-item">
                <Link
                  to="/trusted-contacts"
                  className="nav-link text-danger d-flex align-items-center gap-2 hover-underline"
                >
                  <FaUserFriends /> Trusted Contacts
                </Link>
              </li>
              {/* <li className="nav-item">
                <Link
                  to="/profile"
                  className="nav-link text-danger d-flex align-items-center gap-2 hover-underline"
                >
                  <FaUserCircle /> Profile
                </Link>
              </li> */}
              <li className="nav-item">
                <button
                  onClick={handleLogout}
                  className="btn btn-outline-light btn-sm d-flex align-items-center gap-2"
                  style={{ fontSize: '0.9rem' }}
                >
                  <FiLogOut /> Logout
                </button>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      {/* Custom Animations */}
      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.9; }
        }

        .hover-underline:hover {
          text-decoration: underline;
          color: #ffc107 !important;
        }
      `}</style>
    </div>
  );
}
