import { fmtDateTime } from '../lib/format';
import { QUICK_RANGES, todayStr } from '../lib/trail';

/** Range buttons + "Pick a day" date/time inputs. */
export function RangePicker({ view, onChange }) {
  const set = (patch) => onChange({ ...view, ...patch });
  return (
    <div className="d-flex flex-column gap-2 w-100">
      <div className="d-flex flex-wrap gap-2 align-items-center">
        <div className="btn-group btn-group-sm" role="group" aria-label="Trail period">
          {QUICK_RANGES.map((r) => (
            <button key={r.key} type="button" className={`btn ${view.mode === r.key ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => set({ mode: r.key })}>
              {r.label}
            </button>
          ))}
        </div>
        <button type="button" className={`btn btn-sm ${view.mode === 'day' ? 'btn-primary' : 'btn-soft'}`} onClick={() => set({ mode: 'day' })}>
          📅 Pick a day
        </button>
      </div>
      {view.mode === 'day' && (
        <div className="ct-daypick">
          <label>
            <span>Day</span>
            <input type="date" className="form-control form-control-sm" value={view.day} max={todayStr()}
              onChange={(e) => e.target.value && set({ day: e.target.value })} />
          </label>
          <label>
            <span>From</span>
            <input type="time" className="form-control form-control-sm" value={view.fromTime}
              onChange={(e) => e.target.value && set({ fromTime: e.target.value })} />
          </label>
          <label>
            <span>To</span>
            <input type="time" className="form-control form-control-sm" value={view.toTime}
              onChange={(e) => e.target.value && set({ toTime: e.target.value })} />
          </label>
          <div className="d-flex gap-1 flex-wrap align-self-end">
            {[['Morning', '06:00', '12:00'], ['School hours', '08:00', '16:00'], ['Evening', '16:00', '22:00'], ['Whole day', '00:00', '23:59']].map(([l, f, t]) => (
              <button key={l} type="button" className="ct-chip py-1 px-2 small" onClick={() => set({ fromTime: f, toTime: t })}>{l}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Play/pause, speed and a scrubber for replaying the trail point by point. */
export function ReplayBar({ points, replay, onChange }) {
  if (points.length < 2) return null;
  const idx = replay?.idx ?? points.length - 1;
  const current = points[idx];
  const playing = Boolean(replay?.playing);

  const toggle = () => {
    if (playing) return onChange({ ...replay, playing: false });
    const startAt = !replay || idx >= points.length - 1 ? 0 : idx;
    onChange({ idx: startAt, playing: true, speed: replay?.speed || 4 });
  };

  return (
    <div className="ct-replay">
      <button type="button" className="btn btn-primary btn-sm ct-replay-btn" onClick={toggle} aria-label={playing ? 'Pause replay' : 'Play replay'}>
        {playing ? '⏸' : '▶'}
      </button>
      <div className="flex-grow-1 min-w-0">
        <input type="range" className="form-range" min={0} max={points.length - 1} value={idx} aria-label="Replay position"
          onChange={(e) => onChange({ idx: Number(e.target.value), playing: false, speed: replay?.speed || 4 })} />
        <div className="d-flex justify-content-between small text-secondary">
          <span>🟢 {fmtDateTime(points[0].timestamp)}</span>
          <span className="fw-bold text-body">{replay ? `📍 ${fmtDateTime(current.timestamp)}` : 'Press ▶ to replay the journey'}</span>
          <span>🟣 {fmtDateTime(points[points.length - 1].timestamp)}</span>
        </div>
      </div>
      <select className="form-select form-select-sm w-auto" value={replay?.speed || 4} aria-label="Replay speed"
        onChange={(e) => onChange({ idx, playing, speed: Number(e.target.value) })}>
        {[1, 2, 4, 8, 16].map((s) => <option key={s} value={s}>{s}×</option>)}
      </select>
      {replay && (
        <button type="button" className="btn btn-sm btn-soft" onClick={() => onChange(null)}>Reset</button>
      )}
    </div>
  );
}
