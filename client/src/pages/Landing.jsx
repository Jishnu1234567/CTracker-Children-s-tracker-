import { Link } from 'react-router-dom';
import LazyLottie from '../components/LazyLottie';
import { useAuth } from '../context/auth-context';
import { homeFor } from '../lib/roles';
import LogoMark from '../components/LogoMark';
import LoopVideo from '../components/LoopVideo';
import heroArt from './assets/Location tracking-bro.svg';
import peoplesImg from './assets/peoples.png';
import locationClip from './assets/Location.mp4';
import contactClip from './assets/contact.mp4';
import waveBg from './assets/Wave-Loop.jpg';
import networkGif from './assets/logo2.gif';
import logoFull from './assets/logo-small.png';

const FEATURES = [
  { media: <LoopVideo src={locationClip} className="ct-feat-media" />, tint: 'sky', title: 'Live location', text: 'See where your child is on a live map, with the path they took today.' },
  { media: <div className="ct-feat-media ct-feat-emoji">🏠🏫</div>, tint: 'mint', title: 'Safe places', text: 'Mark Home, School or Tuition. Get told the moment they arrive or leave.' },
  { media: <LazyLottie load={() => import('./assets/alert-animation.json')} className="ct-feat-media" />, tint: 'coral', title: 'One-tap SOS', text: 'A big red button that alerts the whole family with their exact location.' },
  { media: <div className="ct-feat-media ct-feat-emoji">👍🚌</div>, tint: 'sun', title: 'Happy check-ins', text: '“Reached school”, “On my way home”: little updates that give big peace of mind.' },
  { media: <LoopVideo src={contactClip} className="ct-feat-media" />, tint: 'violet', title: 'Trusted helpers', text: 'Teachers, aunts or neighbours also get SOS emails, no app needed.' },
  { media: <img src={peoplesImg} alt="" className="ct-feat-media" loading="lazy" />, tint: 'sky', title: 'Share for a while', text: 'Send a link that shows your location for an hour, then switches off by itself.' },
];

const STEPS = {
  parent: [
    { e: '📝', t: 'Create a Parent account' },
    { e: '💌', t: 'Send a request to your child’s email' },
    { e: '🛡️', t: 'Add safe places like Home and School' },
    { e: '😌', t: 'Relax: you’ll be told if anything needs you' },
  ],
  child: [
    { e: '📝', t: 'Create a Child account' },
    { e: '✅', t: 'Accept your parent’s request' },
    { e: '📡', t: 'Turn on “Share my location”' },
    { e: '👋', t: 'Check in, or press SOS if you ever need help' },
  ],
};

export default function Landing() {
  const { user } = useAuth();
  const primaryCta = user
    ? <Link to={homeFor(user.role)} className="btn btn-primary btn-lg px-4">Open my home →</Link>
    : <Link to="/register" className="btn btn-primary btn-lg px-4">Get started, it’s free</Link>;

  return (
    <div className="ct-landing-page">
      {/* Top bar */}
      <header className="container d-flex align-items-center py-3">
        <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none">
          <LogoMark size={40} />
          <span className="ct-display fs-3" style={{ color: '#0a6cff' }}>C-Tracker</span>
        </Link>
        <nav className="ms-auto d-flex gap-2">
          {user ? (
            <Link to={homeFor(user.role)} className="btn btn-primary">My home</Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-soft">Log in</Link>
              <Link to="/register" className="btn btn-primary d-none d-sm-inline-block">Sign up</Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="container py-4 py-lg-5">
        <div className="row align-items-center g-5">
          <div className="col-lg-6 ct-fade-up">
            <span className="ct-tag">💜 Made for families</span>
            <h1 className="ct-landing-title mt-3">
              Know your kids are <span className="ct-highlight">safe</span>, wherever they are.
            </h1>
            <p className="lead text-secondary mt-3 mb-4">
              C-Tracker connects parents and children with live location, safe-place alerts,
              friendly check-ins and a one-tap SOS, all in one simple app.
            </p>
            <div className="d-flex flex-wrap gap-2 mb-4">
              {primaryCta}
              <a href="#how" className="btn btn-lg btn-soft px-4">How it works</a>
            </div>
            <div className="d-flex flex-wrap gap-3 small fw-bold text-secondary">
              <span>✔ Free to use</span><span>✔ Works on any phone</span><span>✔ Child gives consent</span>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="ct-hero-art">
              <img src={heroArt} alt="A person following a location pin on a map" className="w-100" />
              <div className="ct-float ct-float-1">✅ <b>Aarav</b> arrived at School</div>
              <div className="ct-float ct-float-2">👍 <b>Riya</b>: “On my way home”</div>
              <div className="ct-float ct-float-3"><span className="ct-live-dot" /> Live · 1 min ago</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container py-5">
        <div className="text-center mb-4">
          <span className="ct-tag">✨ Features</span>
          <h2 className="display-6 mt-2">Everything a family needs to feel safe</h2>
        </div>
        <div className="row g-4">
          {FEATURES.map((f) => (
            <div className="col-sm-6 col-lg-4" key={f.title}>
              <div className={`ct-feature tint-${f.tint}`}>
                <div className="ct-feature-art">{f.media}</div>
                <h3 className="h4 mb-1">{f.title}</h3>
                <p className="text-secondary mb-0">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="container py-5">
        <div className="text-center mb-4">
          <span className="ct-tag">🧭 How it works</span>
          <h2 className="display-6 mt-2">Ready in two minutes</h2>
        </div>
        <div className="row g-4">
          {[
            { key: 'parent', title: 'For parents', emoji: '👩', cls: 'ct-how-parent' },
            { key: 'child', title: 'For kids', emoji: '🧒', cls: 'ct-how-child' },
          ].map((side) => (
            <div className="col-md-6" key={side.key}>
              <div className={`ct-how ${side.cls}`}>
                <div className="d-flex align-items-center gap-2 mb-3">
                  <span className="fs-1">{side.emoji}</span>
                  <h3 className="h3 mb-0">{side.title}</h3>
                </div>
                <ol className="ct-steps">
                  {STEPS[side.key].map((s, i) => (
                    <li key={s.t}><span className="ct-step-num">{i + 1}</span><span className="fs-4">{s.e}</span><span>{s.t}</span></li>
                  ))}
                </ol>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Safety band */}
      <section className="ct-dark-band my-5" style={{ backgroundImage: `linear-gradient(120deg, rgba(20,16,60,0.94), rgba(40,30,110,0.82)), url(${waveBg})` }}>
        <div className="container py-5">
          <div className="row align-items-center g-5">
            <div className="col-lg-7 text-white">
              <span className="ct-tag ct-tag-dark">🔒 Safety & privacy</span>
              <h2 className="display-6 mt-2 mb-4">Built to protect, not to spy</h2>
              <div className="row g-3">
                {[
                  ['🤝', 'Consent first', 'A parent can only see a child who has accepted their request.'],
                  ['🔐', 'Secure accounts', 'Passwords are encrypted, and every request is checked.'],
                  ['⏳', 'Links that expire', 'Shared links switch off automatically, and can be cancelled anytime.'],
                  ['🧹', 'Your data, your call', 'Kids can clear their location history whenever they like.'],
                ].map(([e, t, d]) => (
                  <div className="col-sm-6" key={t}>
                    <div className="ct-dark-card">
                      <div className="fs-3">{e}</div>
                      <div className="fw-bold mt-1">{t}</div>
                      <div className="small opacity-75">{d}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-lg-5 text-center">
              <img src={networkGif} alt="People connected through a safety network" className="ct-network-img" loading="lazy" decoding="async" />
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="container pb-5">
        <div className="ct-cta">
          <img src={logoFull} alt="C-Tracker logo" className="ct-cta-logo" loading="lazy" decoding="async" width="150" height="150" />
          <div className="flex-grow-1">
            <h2 className="mb-1">Give your family peace of mind today</h2>
            <p className="mb-0 opacity-75">Create a free account for yourself and your child.</p>
          </div>
          {user
            ? <Link to={homeFor(user.role)} className="btn btn-light btn-lg">Open my home</Link>
            : <Link to="/register" className="btn btn-light btn-lg">Get started</Link>}
        </div>
      </section>

      <footer className="text-center text-secondary small pb-4">
        Made with 💜 for safer families · C-Tracker © {new Date().getFullYear()}
      </footer>
    </div>
  );
}
