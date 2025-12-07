import { useEffect, useState } from 'react';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import { Link } from 'react-router-dom';
import { Player } from '@lottiefiles/react-lottie-player';
import 'react-toastify/dist/ReactToastify.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import peoples from './assets/peoples.png'


export default function TrustedContacts() {
  const [contacts, setContacts] = useState([]);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [hasTriedLocation, setHasTriedLocation] = useState(false);
  const [selectedEmails, setSelectedEmails] = useState([]);
  const token = localStorage.getItem('token');

  const fetchContacts = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/user/trusted', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setContacts(res.data);
    } catch (err) {
      console.error('Error fetching contacts:', err);
      setMessage('⚠️ Could not load contacts.');
    }
  };

  const addContact = async () => {
    if (!email.trim()) return;
    try {
      await axios.post(
        'http://localhost:5000/api/user/add-trusted',
        { email, name: email.split('@')[0] },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage('✅ Contact added successfully');
      setEmail('');
      fetchContacts();
    } catch (err) {
      console.error('Error adding contact:', err);
      setMessage('❌ Failed to add contact. Make sure email is valid.');
    }
  };

  const shareLocation = () => {
    if (!navigator.geolocation) {
      toast.error('❌ Geolocation not supported');
      return;
    }
    if (hasTriedLocation || selectedEmails.length === 0) {
      toast.warning('⚠️ Please select at least one contact.');
      return;
    }

    setHasTriedLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          await axios.post(
            'http://localhost:5000/api/location/share',
            {
              latitude,
              longitude,
              sharedWithEmails: selectedEmails,
            },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          toast.success('📍 Location shared successfully!');
          setSelectedEmails([]);
          setShowModal(false);
        } catch (err) {
          toast.error('❌ Failed to share location');
        } finally {
          setHasTriedLocation(false);
        }
      },
      (err) => {
        console.error('Geolocation error:', err);
        toast.error('❌ Failed to fetch your location');
        setHasTriedLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const toggleEmail = (email) => {
    if (selectedEmails.includes(email)) {
      setSelectedEmails(selectedEmails.filter((e) => e !== email));
    } else {
      setSelectedEmails([...selectedEmails, email]);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  return (
    <div
      className="vh-100 vw-100 d-flex justify-content-center align-items-start text-light p-4"
      style={{
        backgroundImage: 'url("https://neenjames.com/wp-content/uploads/2017/05/trust-trustworthy.jpg")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        overflowY: 'auto',
        backdropFilter: 'blur(5px)',
      }}
    >
      <ToastContainer position="top-right" />

      <div
        className="w-100 shadow-lg rounded-4 p-4"
        style={{
          maxWidth: '1200px',
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        {/* Header Section with Animation */}
        <div className="text-center mb-4">
        <img
  src={peoples}
  alt="Trusted Contacts Animation"
  style={{ height: '160px', margin: '0 auto', display: 'block' }}
/>


          <h2 className="fw-bold text-info mt-3">👥 Trusted Contacts</h2>
        <p className="text-white fst-italic">
  Add, manage, and share your live location with people you trust.
</p>

        </div>

        {/* Add Contact + Share Button */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div className="input-group" style={{ maxWidth: '400px' }}>
            <input
              type="email"
              placeholder="Enter contact's email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="btn btn-success fw-bold" onClick={addContact}>
              ➕ Add
            </button>
          </div>
          <button
            className="btn btn-outline-info fw-bold"
            onClick={() => setShowModal(true)}
            style={{ borderRadius: '25px' }}
          >
            📍 Share My Location
          </button>
        </div>

        {/* Message Feedback */}
        {message && <div className="alert alert-info text-center">{message}</div>}

        {/* Contact Cards */}
        <div className="row">
          {contacts.length === 0 ? (
            <div className="text-muted text-center">No trusted contacts yet.</div>
          ) : (
            contacts.map((contact, index) => (
              <div key={index} className="col-md-6 col-lg-4 mb-4">
                <div className="card bg-secondary text-light border-0 shadow-sm h-100 position-relative">
                  <div className="card-body">
                    <h5 className="card-title text-warning">👤 {contact.name || 'Unnamed'}</h5>
                    <p className="card-text">📧 {contact.email}</p>
                    <p className="small text-muted">Trusted Contact #{index + 1}</p>
                    <Link
                      to={`/shared-location/${encodeURIComponent(contact.email)}`}
                      className="btn btn-outline-light btn-sm mt-2"
                    >
                      🧭 View Location
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Share Location Modal */}
      {showModal && (
        <div
          className="modal fade show"
          style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.7)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-dark text-light border-info shadow">
              <div className="modal-header border-0">
                <h5 className="modal-title">Select Contacts to Share Location</h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => {
                    setShowModal(false);
                    setSelectedEmails([]);
                  }}
                ></button>
              </div>
              <div className="modal-body">
                {contacts.map((contact, idx) => (
                  <div key={idx} className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id={`contact-${idx}`}
                      checked={selectedEmails.includes(contact.email)}
                      onChange={() => toggleEmail(contact.email)}
                    />
                    <label className="form-check-label" htmlFor={`contact-${idx}`}>
                      {contact.email}
                    </label>
                  </div>
                ))}
              </div>
              <div className="modal-footer border-0">
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setSelectedEmails([]);
                  }}
                >
                  Cancel
                </button>
                <button className="btn btn-success" onClick={shareLocation}>
                  ✅ Share Location
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
