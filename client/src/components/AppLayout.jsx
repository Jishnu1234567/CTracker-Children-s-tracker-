import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

export default function AppLayout() {
  return (
    <div className="d-flex flex-column min-vh-100 ct-app-bg">
      <Navbar />
      <main className="container py-4 flex-grow-1 ct-has-tabbar" style={{ maxWidth: 1180 }}>
        <Outlet />
      </main>
      <footer className="text-center text-secondary small py-3 d-none d-lg-block">
        Made with 💜 for safer families · C-Tracker © {new Date().getFullYear()}
      </footer>
    </div>
  );
}
