import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';

// Fix Leaflet marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl: markerIcon });

export default function SharedLocation() {
  const { email } = useParams();
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [error, setError] = useState(null);
  const hasShownErrorRef = useRef(false); // Prevent repeat toast
  const token = localStorage.getItem('token');

  const fetchLocation = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/location/shared/${email}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data && res.data.latitude && res.data.longitude) {
        setLocation({ latitude: res.data.latitude, longitude: res.data.longitude });
        setError(null);
        hasShownErrorRef.current = false; // Reset error flag
      } else {
        throw new Error('No location found');
      }
    } catch (err) {
      console.error(err);
      setLocation(null);
      setError('Location not available or not shared yet.');

      if (!hasShownErrorRef.current) {
        toast.error('❌ Failed to fetch location');
        hasShownErrorRef.current = true;
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocation();

    let interval;
    if (autoRefresh) {
      interval = setInterval(() => {
        fetchLocation();
      }, 15000);
    }

    return () => clearInterval(interval);
  }, [email, autoRefresh]);

  return (
    <div
      className="vh-100 vw-100 d-flex align-items-center justify-content-center text-light"
      style={{
        backgroundImage: 'linear-gradient(to right, #141e30, #243b55)',
        backgroundSize: 'cover',
        overflowY: 'auto',
        padding: '30px',
      }}
    >
      <ToastContainer position="top-right" />
      <div
        className="w-100 rounded-4 shadow-lg p-4"
        style={{
          maxWidth: '1100px',
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <div className="text-center mb-4">
          <h2 className="fw-bold text-info">📍 Live Location of {email}</h2>
          <div className="form-check form-switch d-flex justify-content-center align-items-center">
            <input
              className="form-check-input"
              type="checkbox"
              checked={autoRefresh}
              onChange={() => setAutoRefresh(!autoRefresh)}
              id="autoRefreshSwitch"
            />
            <label className="form-check-label ms-2" htmlFor="autoRefreshSwitch">
              Auto-refresh every 15s
            </label>
          </div>
        </div>

        <div className="rounded-4 overflow-hidden" style={{ height: '500px' }}>
          {loading ? (
            <div className="text-center text-light pt-5">⏳ Loading location...</div>
          ) : location ? (
            <MapContainer
              center={[location.latitude, location.longitude]}
              zoom={14}
              scrollWheelZoom={true}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="&copy; OpenStreetMap contributors"
              />
              <Marker position={[location.latitude, location.longitude]}>
                <Popup>📍 Live Location of {email}</Popup>
              </Marker>
            </MapContainer>
          ) : (
            <div className="text-warning text-center pt-5">
              ⚠️ {error || 'No location data available.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
