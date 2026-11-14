// Small silent looping clip used as an animated illustration.
export default function LoopVideo({ src, className = '', style }) {
  return (
    <video className={className} style={style} src={src} autoPlay loop muted playsInline preload="metadata" aria-hidden="true" />
  );
}
