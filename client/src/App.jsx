import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import AuthProvider from './context/AuthProvider';
import ProtectedRoute, { GuestRoute } from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import Loader from './components/Loader';

// Each page is its own download, fetched the first time it is opened.
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ChildDetail = lazy(() => import('./pages/ChildDetail'));
const Alerts = lazy(() => import('./pages/Alerts'));
const Contacts = lazy(() => import('./pages/Contacts'));
const ShareLinks = lazy(() => import('./pages/ShareLinks'));
const PhoneSetup = lazy(() => import('./pages/PhoneSetup'));
const PublicShare = lazy(() => import('./pages/PublicShare'));
const Profile = lazy(() => import('./pages/Profile'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const NotFound = lazy(() => import('./pages/NotFound'));

const page = (el) => <Suspense fallback={<Loader />}>{el}</Suspense>;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<Loader full />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/share/:token" element={<PublicShare />} />

            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              {/* The navbar stays on screen while the inner page loads */}
              <Route element={<AppLayout />}>
                <Route path="/alerts" element={page(<Alerts />)} />
                <Route path="/profile" element={page(<Profile />)} />

                <Route element={<ProtectedRoute roles={['parent', 'child']} />}>
                  <Route path="/dashboard" element={page(<Dashboard />)} />
                </Route>
                <Route element={<ProtectedRoute roles={['parent']} />}>
                  <Route path="/child/:id" element={page(<ChildDetail />)} />
                </Route>
                <Route element={<ProtectedRoute roles={['child']} />}>
                  <Route path="/contacts" element={page(<Contacts />)} />
                  <Route path="/share-links" element={page(<ShareLinks />)} />
                  <Route path="/phone-setup" element={page(<PhoneSetup />)} />
                </Route>
                <Route element={<ProtectedRoute roles={['admin']} />}>
                  <Route path="/admin" element={page(<AdminDashboard />)} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <ToastContainer position="top-right" autoClose={4000} newestOnTop />
    </AuthProvider>
  );
}
