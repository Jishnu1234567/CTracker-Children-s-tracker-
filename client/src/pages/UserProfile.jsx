import React, { useState, useEffect } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

const UserProfile = () => {
  const [userData, setUserData] = useState(null);
  const [formData, setFormData] = useState({ name: "", email: "" });
  const [editable, setEditable] = useState(false);
  const [contacts, setContacts] = useState([]);

  const token = localStorage.getItem("token");

  // 🔹 Fetch user profile and trusted contacts
  useEffect(() => {
    const fetchProfileAndContacts = async () => {
      try {
        const profileRes = await axios.get("/api/users/me", {
          headers: { Authorization: `Bearer ${token}` },
        });

        setUserData(profileRes.data);
        setFormData({
          name: profileRes.data.name || "",
          email: profileRes.data.email || "",
        });

        const contactsRes = await axios.get("/api/users/trusted", {
          headers: { Authorization: `Bearer ${token}` },
        });

        setContacts(contactsRes.data || []);
      } catch (err) {
        console.error("Failed to load profile or contacts", err);
      }
    };

    fetchProfileAndContacts();
  }, [token]);

  // 🔹 Input change handler
  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  // 🔹 Save updated profile
  const handleSave = async () => {
    try {
      const res = await axios.put(
        "/api/users/me",
        { name: formData.name, email: formData.email },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setUserData(res.data.user);
      setEditable(false);
    } catch (err) {
      console.error("Error saving profile", err);
    }
  };

  if (!userData) return <div className="text-white">Loading...</div>;

  return (
    <div className="container mt-5">
      <h2 className="mb-4">👤 User Profile</h2>

      <div className="mb-3">
        <label>Name:</label>
        <input
          className="form-control"
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          readOnly={!editable}
        />
      </div>

      <div className="mb-3">
        <label>Email:</label>
        <input
          className="form-control"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          readOnly={!editable}
        />
      </div>

      {editable ? (
        <>
          <button className="btn btn-success me-2" onClick={handleSave}>
            Save ✅
          </button>
          <button className="btn btn-secondary" onClick={() => setEditable(false)}>
            Cancel ❌
          </button>
        </>
      ) : (
        <button className="btn btn-primary" onClick={() => setEditable(true)}>
          Edit Profile ✏️
        </button>
      )}

      <hr />

{Array.isArray(contacts) && contacts.length > 0 ? (
  <ul className="list-group mb-3">
    {contacts.map((contact) => (
      <li className="list-group-item d-flex justify-content-between" key={contact._id}>
        <span>{contact.name} - {contact.email}</span>
          <button
          className="btn btn-sm btn-danger"
          onClick={() => handleRemoveContact(contact._id)}
        >
          ❌ Remove
        </button>
      </li>
    ))}
  </ul>
) : (
  <p className="text-muted fst-italic">No trusted contacts added yet.</p>
)}


<Link to="/add-contact" className="btn btn-outline-primary">
  ➕ Add New Contact
</Link>

    </div>
  );
};

export default UserProfile;
