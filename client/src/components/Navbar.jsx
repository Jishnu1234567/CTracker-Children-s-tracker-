import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { FiLogOut } from 'react-icons/fi';
import LogoMark from './LogoMark';
import { useAuth } from '../context/auth-context';
import Avatar from './Avatar';

// Emoji icons keep the app friendly for children.
const NAV_LINKS = {
  parent: [
    { to: '/dashboard', label: 'Home', emoji: '🏡' },
    { to: '/alerts', label: 'Activity', emoji: '🔔' },
    { to: '/profile', label: 'Me', emoji: '🙂' },
  ],
  child: [
    { to: '/dashboard', label: 'Home', emoji: '🏡' },
    { to: '/contacts', label: 'Helpers', emoji: '🤝' },
    { to: '/share-links', label: 'Share', emoji: '🔗' },
    { to: '/alerts', label: 'Activity', emoji: '🔔' },
    { to: '/profile', label: 'Me', emoji: '🙂' },
  ],
  admin: [
    { to: '/admin', label: 'Admin', emoji: '🛡️' },
    { to: '/alerts', label: 'Alerts', emoji: '🔔' },
    { to: '/profile', label: 'Me', emoji: '🙂' },
  ],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = NAV_LINKS[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <nav className="navbar navbar-expand-lg ct-topbar sticky-top">
        <div className="container">
          <Link className="navbar-brand d-flex align-items-center gap-2" to={user?.role === 'admin' ? '/admin' : '/dashboard'}>
            <LogoMark size={38} />
            C-Tracker
          </Link>

          {/* On phones the bottom tab bar is used instead; this just shows the user + logout */}
          <div className="d-flex d-lg-none align-items-center gap-2">
            <Avatar name={user?.name} size={34} />
            <button className="btn btn-sm btn-soft" onClick={handleLogout} aria-label="Log out"><FiLogOut /></button>
          </div>

          <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
            <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
              {links.map(({ to, label, emoji }) => (
                <li className="nav-item" key={to}>
                  <NavLink to={to} onClick={() => setOpen(false)} className="nav-link d-flex align-items-center gap-2">
                    <span aria-hidden="true">{emoji}</span> {label}
                  </NavLink>
                </li>
              ))}
              <li className="nav-item ms-lg-3 d-flex align-items-center gap-2">
                <Avatar name={user?.name} size={36} />
                <div className="lh-sm me-2">
                  <div className="fw-bold small">{user?.name}</div>
                  <div className="text-secondary text-capitalize" style={{ fontSize: '0.75rem' }}>{user?.role}</div>
                </div>
                <button onClick={handleLogout} className="btn btn-sm btn-soft d-flex align-items-center gap-1">
                  <FiLogOut /> Logout
                </button>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <nav className="ct-tabbar d-lg-none" aria-label="Main">
        {links.map(({ to, label, emoji }) => (
          <NavLink key={to} to={to}>
            <span className="ct-tab-ico" aria-hidden="true">{emoji}</span>
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
