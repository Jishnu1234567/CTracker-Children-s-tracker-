import LogoMark from './LogoMark';

export default function Loader({ full = false, text = 'Loading…' }) {
  return (
    <div className={`d-flex flex-column align-items-center justify-content-center gap-2 text-secondary fw-bold ${full ? 'min-vh-100' : 'py-5'}`} role="status">
      <LogoMark size={48} className="ct-bounce" />
      <span>{text}</span>
    </div>
  );
}
