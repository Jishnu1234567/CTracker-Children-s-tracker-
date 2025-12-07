import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Register from './pages/Register';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Navbar from './components/Navbar';
import SharedLocation from './pages/SharedLocation';
import GenerateShare from './pages/GenerateShare';
import Panic from './pages/Panic';
import TrustedContacts from './pages/TrustedContacts';
import './App.css';
import UserProfile from './pages/UserProfile';


function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/shared-location/:email" element={<SharedLocation />} />

<Route path="/generate-share" element={<GenerateShare />} />
<Route path="/panic" element={<Panic />} />
<Route path="/trusted-contacts" element={<TrustedContacts />} />
{/* <Route path="/profile" element={<UserProfile />} /> */}

      </Routes>
    </Router>
  );
}

export default App;
