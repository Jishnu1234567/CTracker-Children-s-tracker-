import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/auth/register', form);
      navigate('/login');
    } catch (err) {
      alert('Email already registered');
    }
  };

  return (
    <div
      className="d-flex justify-content-center align-items-center vh-100 vw-100"
      style={{
        backgroundImage: 'url("https://techcrunch.com/wp-content/uploads/2019/03/location-tracking-2.gif")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        overflow: 'hidden',
        position: 'relative',
       
        
      }}
    >
      {/* 📝 Registration Form */}
      <div
        className="card shadow-lg p-4 rounded-4"
        style={{
          width: '100%',
          maxWidth: '400px',
          backgroundColor: 'rgba(221, 182, 149, 0.92)',
          zIndex: 1,
           opacity:0.75
        }}
      >
        <div className="text-center mb-3">
          <img
            src="https://img.freepik.com/premium-photo/3d-gps-icon-pin-marker-location-map-pointers_1135385-79334.jpg"
            alt="Register"
            width={70}
            className="mb-2"
          />
          <h4 className="fw-bold text-primary">
             Register to <span className="text-dark">C-Tracker</span>
          </h4>
        </div>

        <form onSubmit={handleSubmit}>
          <input
            className="form-control mb-3 rounded-pill"
            placeholder="👤 Name"
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            className="form-control mb-3 rounded-pill"
            placeholder="📧 Email"
            type="email"
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <input
            className="form-control mb-4 rounded-pill"
            placeholder="🔒 Password"
            type="password"
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          <button className="btn btn-primary w-100 rounded-pill fw-bold">
             Register
          </button>
        </form>

        <div className="text-center mt-3">
          <small>
            Already have an account?{' '}
            <Link to="/login" className="text-decoration-none">Login</Link>
          </small>
        </div>
      </div>
    </div>
  );
}
