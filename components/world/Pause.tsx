export type MotionWords = { motionStop: string; motionGo: string; render: string };

/** Anything that keeps moving can be stopped. */
export default function Pause({ d, live, paused, onClick }: { d: MotionWords; live: boolean; paused: boolean; onClick: () => void }) {
  return (
    <p className="w3-foot wrap">
      <span className="note-r">{d.render}</span>
      {live && (
        <button type="button" className="w3-pause" onClick={onClick} aria-label={paused ? d.motionGo : d.motionStop} title={paused ? d.motionGo : d.motionStop}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">{paused ? <path d="M7 5l12 7-12 7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}</svg>
        </button>
      )}
    </p>
  );
}
