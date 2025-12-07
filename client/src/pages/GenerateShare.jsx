import { useState } from 'react';
import axios from 'axios';

export default function GenerateShare() {
  const [link, setLink] = useState('');
  const [password, setPassword] = useState('');
  const [expiresIn, setExpiresIn] = useState(10);

  const generate = async () => {
    const token = localStorage.getItem('token');
    const res = await axios.post('http://localhost:5000/api/share/create',
      { password, expiresInMinutes: expiresIn },
      { headers: { Authorization: `Bearer ${token}` } });
    setLink(res.data.link);
  };

  return (
    <div className="container mt-5">
      <h3>🔗 Generate Secure Share Link</h3>
      <input className="form-control mt-3" placeholder="Optional password" onChange={(e) => setPassword(e.target.value)} />
      <input className="form-control mt-2" type="number" value={expiresIn} onChange={(e) => setExpiresIn(e.target.value)} placeholder="Expires in (minutes)" />
      <button className="btn btn-primary mt-3" onClick={generate}>Generate Link</button>

      {link && (
        <div className="alert alert-success mt-4">
          Share this link: <a href={link} target="_blank" rel="noreferrer">{link}</a>
        </div>
      )}
    </div>
  );
}
