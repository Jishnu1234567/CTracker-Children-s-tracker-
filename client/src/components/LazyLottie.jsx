import { useEffect, useState } from 'react';

/**
 * Loads the Lottie player and the animation JSON only when this component renders,
 * so pages without animations never download them.
 *   <LazyLottie load={() => import('../pages/assets/people.json')} className="..." />
 */
export default function LazyLottie({ load, className = '', style }) {
  const [state, setState] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([import('lottie-react'), load()])
      .then(([lottie, data]) => { if (alive) setState({ Lottie: lottie.default, data: data.default }); })
      .catch(() => {}); // decorative only: ignore failures
    return () => { alive = false; };
    // `load` is an inline arrow, so only run once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!state) return <div className={className} style={style} aria-hidden="true" />;
  const { Lottie, data } = state;
  return <Lottie animationData={data} loop className={className} style={style} aria-hidden="true" />;
}
