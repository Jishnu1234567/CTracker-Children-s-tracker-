// Keep your imports as is
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Modal, Button } from 'react-bootstrap';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import alertBg from './assets/alert-bg.jpg';
import contactAnim from './assets/contact.mp4';
import locationBg from './assets/location-bg.jpg';
import markerIcon from 'leaflet/dist/images/marker-icon.png';

import './Dashboard.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl: markerIcon });

export default function Dashboard() {
  const [location, setLocation] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showPanicModal, setShowPanicModal] = useState(false);
  const token = localStorage.getItem('token');

  const shareLocation = () => {
    if (!navigator.geolocation) return toast.error('❌ Geolocation not supported');

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude, longitude } = coords;
        setLocation({ latitude, longitude });

        try {
          await axios.post(
            'http://localhost:5000/api/location/share',
            { latitude, longitude },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          toast.success('📍 Location shared successfully!');
          fetchHistory();
        } catch {
          toast.error('❌ Failed to share location');
        }
      },
      () => toast.error('❌ Failed to get location'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const fetchHistory = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/location/history', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHistory(res.data || []);
    } catch {
      setError('Failed to load location history');
    }
  };

  useEffect(() => {
    if (token) fetchHistory();
    else setError('You must be logged in');

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [token]);

  const handlePanicAlert = () => {
    if (!navigator.geolocation) return toast.error('❌ Geolocation not supported');

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude, longitude } = coords;

        try {
          await axios.post(
            'http://localhost:5000/api/location/panic',
            { latitude, longitude },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          toast.success('🚨 Panic alert sent to your trusted contacts!');
        } catch {
          toast.error('❌ Failed to send panic alert');
        }
      },
      () => toast.error('❌ Failed to fetch location'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100vw',
        background: 'linear-gradient(to bottom, #dce5e8ff, #969bd4ff, #e6f63cc7)',
        color: '#fff',
        paddingTop: '60px',
        paddingBottom: '20px',
        overflowX: 'hidden',
        position: 'relative',
      }}
    >
      <ToastContainer position="top-right" />

      {/* 🧠 Floating Safety Marquee */}
      <div
        className="safety-marquee"
        data-text="🧠 Stay alert and safe — Keep your contacts updated, trust your instincts and use panic alert in emergency! 🛡️"
      />

      <div className="container-fluid">
       <div
  className="rounded p-4 mb-4 text-center"
  style={{
    backgroundColor: '#121212', // Dark background
    boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
  }}
>
  <h2
    style={{
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      fontWeight: '700',
      color: '#ffc107', // Gold text
      textShadow: '2px 2px 6px rgba(0,0,0,0.6)',
    }}
  >
    🌐 Welcome to <span style={{ color: '#17a2b8' }}>C-Tracker</span> 🛰️
  </h2>
  <p
    className="text-light mt-2"
    style={{
      fontSize: '1rem',
      fontStyle: 'italic',
      letterSpacing: '0.5px',
      color: '#ccc',
    }}
  >
    Your personal safety & location companion 🚶‍♂️📍
  </p>
</div>


       {/* 🚨 Panic Alert Section with Background Image */}
<div
  className="row g-4 p-3 rounded mb-4"
  style={{
    backgroundImage: 'url("https://data.textstudio.com/output/sample/animated/0/5/1/5/emergency-5-15150.gif")',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
    borderRadius: '12px',
    color: '#fff', // Optional: ensures text is visible
  }}
>

          <div className="col-md-6 d-flex">
            <div className="flex-grow-1 pe-3">
              
             
            </div>
            <div className="d-flex flex-column justify-content-center ps-3" style={{ flex: 3 }}>
              <h5 className="text-warning">🚨 Panic Alert</h5>
              <p className="text-light bg-dark bg-opacity-50 p-2 rounded">
                "1.Use this button to instantly notify your trusted contacts and get help during an emergency situation. Your safety is just a click away!"
                <br></br>

<p>"2.Press this button to alert your trusted contacts immediately in case of an emergency. Stay connected and secure when it matters most."</p>

<p>"3.In an emergency, use this button to quickly reach out to your trusted contacts for assistance. Help is just one tap away!"</p>
              </p>
              <Button variant="danger" onClick={() => setShowPanicModal(true)} className="align-self-start">
                Send Panic Alert
              </Button>
            </div>
          </div>

          {/* 🎥 Animated Right Side */}
          <div className="col-md-6 d-flex align-items-center justify-content-center">
            
          </div>
        </div>

        {/* 📡 Share Location Section */}
        <section
          className="d-flex flex-column flex-md-row align-items-start justify-content-between bg-dark text-light p-4 rounded mb-4"
          style={{ minHeight: '300px' }}
        >
          <div className="mb-4 mb-md-0 pe-md-4" style={{ flex: 1 }}>
            <h3 className="text-warning mb-3">📡 Share Location</h3>
            <p>
              Share your real-time location with emergency contacts using our secure system.
              Your trusted circle can track your position live for safety.
            </p>
            <Button onClick={shareLocation} className="btn btn-outline-warning mt-2">
              📍 Share Now
            </Button>
          </div>

          <div className="bg-dark p-3 rounded shadow" style={{ flex: 1 }}>
            <h5 className="text-white mb-3">🌍 Your Current Location</h5>
            {location && location.latitude ? (
              <MapContainer
                center={[location.latitude, location.longitude]}
                zoom={13}
                style={{ height: '200px', width: '100%' }}
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={[location.latitude, location.longitude]}>
                  <Popup>Your location</Popup>
                </Marker>
              </MapContainer>
            ) : (
              <div className="text-muted">Fetching location...</div>
            )}
          </div>
        </section>

        {/* 📜 Location History */}
        <div className="col-md-12 d-flex mt-4">
          <div className="flex-grow-1 pe-3">
            <img src={"https://i.makeagif.com/media/3-14-2017/8dpxJ9.gif"} alt="history" style={{ width: '100%', height: '250px', borderRadius: '8px' }} />
          </div>
          <div
            className="ps-3"
            style={{
              flex: 1,
              height: '250px',
              overflowY: 'auto',
            }}
          >
            <h5 className="text-warning">📜 Location History</h5>
            <p className="text-light bg-dark bg-opacity-50 p-2 rounded">Check your recent location updates below:</p>
            {history.length === 0 ? (
              <p>No history</p>
            ) : (
              <ul className="list-group list-group-flush">
                {history.map((loc, idx) => (
                  <li key={idx} className="list-group-item bg-transparent text-light border-bottom">
                    <span style={{ color: 'black' }}>{loc.latitude}, {loc.longitude}</span>
                    <br />
                    <small>{new Date(loc.timestamp).toLocaleString()}</small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-dark text-center text-white py-4 mt-5 border-top border-light">
        <div>
          <h6 className="mb-1">🚀 C-Tracker</h6>
          <p className="mb-1">Securely tracking with trust and technology.</p>
          <small>&copy; {new Date().getFullYear()} All rights reserved.</small>
        </div>
      </footer>

      {/* Panic Modal */}
      <Modal show={showPanicModal} onHide={() => setShowPanicModal(false)} centered backdrop="static">
        <Modal.Header closeButton className="bg-dark text-light">
          <Modal.Title>🚨 Confirm Panic Alert</Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-light">
          Are you sure you want to send a <strong>panic alert</strong>?
        </Modal.Body>
        <Modal.Footer className="bg-dark">
          <Button variant="secondary" onClick={() => setShowPanicModal(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setShowPanicModal(false);
              handlePanicAlert();
            }}
          >
            🚨 Send Alert
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
