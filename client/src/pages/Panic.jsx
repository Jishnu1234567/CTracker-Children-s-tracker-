import { useState } from 'react';
import axios from 'axios';

export default function Panic() {
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');

  const handlePanic = () => {
    if (!navigator.geolocation) {
      alert('Geolocation not supported');
      return;
    }

    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      try {
        const token = localStorage.getItem('token');
        await axios.post('http://localhost:5000/api/panic/trigger',
          { latitude, longitude, message },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setSent(true);
      } catch (err) {
        alert('Error sending panic alert');
      }
    });
  };

  return (
    <div className="container mt-5 text-center">
      <h3 className="mb-4 text-danger">🚨 Panic Alert</h3>
      <textarea
        className="form-control mb-3"
        rows="3"
        placeholder="Optional message (e.g. emergency, help needed)"
        onChange={(e) => setMessage(e.target.value)}
      />
      <button className="btn btn-danger btn-lg" onClick={handlePanic}>
        Send Panic Alert
      </button>
      {sent && <div className="alert alert-warning mt-4">Panic alert sent!</div>}
    </div>
  );
}
