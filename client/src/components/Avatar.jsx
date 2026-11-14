import { avatarColor } from '../lib/fun';

export default function Avatar({ name = '?', size = 44, ring, className = '' }) {
  const color = avatarColor(name);
  return (
    <div
      className={`ct-av ${className}`}
      style={{ width: size, height: size, flexBasis: size, fontSize: size * 0.42, background: color, boxShadow: ring ? `0 0 0 3px #fff, 0 0 0 6px ${ring}` : undefined }}
      aria-hidden="true"
    >
      {name.trim()[0]?.toUpperCase() || '?'}
    </div>
  );
}
