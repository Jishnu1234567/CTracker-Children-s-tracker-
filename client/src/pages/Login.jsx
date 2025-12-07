import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:5000/api/auth/login', form);
      localStorage.setItem('token', res.data.token);
      navigate('/dashboard');
    } catch (err) {
      alert('Invalid login');
    }
  };

  return (
    <div
      className="d-flex justify-content-center align-items-center vh-100 vw-100"
      style={{
        backgroundImage: 'url("https://media1.tenor.com/m/ZNYv-XVE6e0AAAAd/radar-scanner.gif")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        overflow: 'hidden',
      }}
    >
      <div
        className="card shadow-lg p-4 rounded-4"
        style={{
          width: '100%',
          maxWidth: '400px',
          backgroundColor: 'rgba(189, 217, 191, 0.92)',
          zIndex: 1,
          opacity:0.75
        }}
      >
        <div className="text-center mb-3">
          <img
            src="https://cdn-icons-png.flaticon.com/512/3064/3064197.png"
            alt="Login Icon"
            width={65}
            className="mb-2"
          />
          <h4 className="fw-bold text-success">
            🔐 Login to <span className="text-dark">C-Tracker</span>
          </h4>
        </div>

        <form onSubmit={handleLogin}>
          <input
            className="form-control mb-3 rounded-pill"
            type="email"
            placeholder="📧 Email"
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <input
            className="form-control mb-4 rounded-pill"
            type="password"
            placeholder="🔒 Password"
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          <button className="btn btn-success w-100 rounded-pill fw-bold">
             Login
          </button>
        </form>

        <div className="text-center mt-3">
          <small>
            Don’t have an account?{' '}
            <Link to="/register" className="text-decoration-none">Register</Link>
          </small>
        </div>
      </div>
    </div>
  );
}
