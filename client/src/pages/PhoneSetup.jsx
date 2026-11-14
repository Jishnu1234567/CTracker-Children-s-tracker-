import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { errMsg } from '../lib/api';
import usePolling from '../hooks/usePolling';
import Loader from '../components/Loader';
import { isOnline, timeAgo } from '../lib/format';

const PLAY_STORE = 'https://play.google.com/store/apps/details?id=org.traccar.client';
const APP_STORE = 'https://apps.apple.com/app/traccar-client/id843156974';

async function copy(text, what) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
  } catch {
    window.prompt(`Copy the ${what.toLowerCase()}:`, text);
  }
}

function CopyField({ label, value }) {
  return (
    <div className="mb-2">
      <div className="small fw-bold text-secondary">{label}</div>
      <div className="ct-copy">
        <code className="text-break">{value}</code>
        <button type="button" className="btn btn-sm btn-soft" onClick={() => copy(value, label)}>Copy</button>
      </div>
    </div>
  );
}

// Lets a child keep sharing their location while the phone is locked, via the free Traccar Client app.
export default function PhoneSetup() {
  const [setup, setSetup] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/device/setup');
      setSetup(res.data);
      setError('');
    } catch (err) {
      setError(errMsg(err));
    }
  };
  usePolling(load, 10000);

  const regenerate = async () => {
    if (!window.confirm('Make a new device ID? The phone app will stop working until you paste the new one into it.')) return;
    try {
      const res = await api.post('/device/setup/regenerate');
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  if (error && !setup) return <div className="alert alert-warning rounded-4">{error}</div>;
  if (!setup) return <Loader />;

  const loc = setup.lastLocation;
  const fromPhone = loc?.source === 'device';
  const reportUrl = (base) => `${base}/api/device/report`;

  return (
    <>
      <Link to="/dashboard" className="small fw-bold d-inline-block mb-3">← Back home</Link>
      <section className="ct-hero mb-4">
        <h1>📱 Keep sharing when your phone is locked</h1>
        <p className="ct-hero-sub mb-0 mt-1" style={{ maxWidth: 680 }}>
          Websites can only see your location while their page is open. To stay safe even when your phone is
          in your pocket, install a small free helper app that sends your location to C-Tracker in the background.
        </p>
      </section>

      <div className={`ct-phone-status mb-4 ${fromPhone && isOnline(loc) ? 'is-on' : ''}`}>
        <span className="fs-3" aria-hidden="true">{fromPhone && isOnline(loc) ? '✅' : '⏳'}</span>
        <div>
          {fromPhone
            ? <><b>Phone app connected.</b> Last update {timeAgo(loc.updatedAt)}.</>
            : <><b>Waiting for the phone app…</b> Follow the steps below; this turns green as soon as the first location arrives.</>}
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="ct-step-card">
            <div className="ct-step-badge">1</div>
            <h2 className="h4">Install “Traccar Client”</h2>
            <p className="text-secondary">A free, open-source app for Android and iPhone.</p>
            <div className="d-flex flex-wrap gap-2">
              <a className="btn btn-primary" href={PLAY_STORE} target="_blank" rel="noreferrer">▶ Google Play</a>
              <a className="btn btn-soft" href={APP_STORE} target="_blank" rel="noreferrer"> App Store</a>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ct-step-card">
            <div className="ct-step-badge">2</div>
            <h2 className="h4">Paste these into the app’s settings</h2>
            <CopyField label="Device identifier" value={setup.deviceKey} />
            {setup.serverUrls.map((u, i) => (
              <CopyField key={u} label={i === 0 ? 'Server URL' : 'Server URL (other network)'} value={reportUrl(u)} />
            ))}
            <div className="small text-secondary">
              Also set <b>Location accuracy: High</b>, <b>Frequency: 30</b> seconds and <b>Distance: 20</b> metres.
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ct-step-card">
            <div className="ct-step-badge">3</div>
            <h2 className="h4">Turn it on</h2>
            <ul className="mb-0 ps-3">
              <li>Switch <b>Service status</b> (or <b>Tracking</b>) on.</li>
              <li>Allow location <b>“All the time”</b>, not just “While using the app”.</li>
              <li>On Android, set the app’s battery usage to <b>Unrestricted</b> so the phone doesn’t stop it.</li>
            </ul>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ct-step-card ct-step-note">
            <div className="ct-step-badge">!</div>
            <h2 className="h4">Can the phone reach C-Tracker?</h2>
            <p className="mb-2">
              Right now C-Tracker runs on this computer, so the phone must be on the <b>same Wi-Fi</b> and use the
              Server URL above (allow Node.js through Windows Firewall if asked).
            </p>
            <p className="mb-0 small text-secondary">
              Once C-Tracker is put online (for example on Render), set <code>PUBLIC_API_URL</code> on the server and the
              phone will work from anywhere, on mobile data too.
            </p>
          </div>
        </div>
      </div>

      <div className="text-center mt-4">
        <button type="button" className="btn btn-link text-secondary small" onClick={regenerate}>
          Lost your phone? Make a new device ID
        </button>
      </div>
    </>
  );
}
