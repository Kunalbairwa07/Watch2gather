import { useEffect, useState } from 'react';

const clock = (s) => {
  const t = Math.floor(s || 0), h = Math.floor(t / 3600);
  const m = String(Math.floor(t / 60) % 60).padStart(h ? 2 : 1, '0');
  return (h ? h + ':' : '') + m + ':' + String(t % 60).padStart(2, '0');
};

export default function Controls({ info, control, video, stage }) {
  const [volume, setVolume] = useState(1);
  const seekable = info.duration > 0;
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : stage.current.requestFullscreen?.());

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, button, label')) return;
      if (e.code === 'Space') { e.preventDefault(); control('toggle'); }
      if (e.code === 'ArrowLeft') control('skip', -10);
      if (e.code === 'ArrowRight') control('skip', 10);
      if (e.code === 'KeyF') full();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const btn = 'rounded-full px-2 py-1 hover:bg-white/15 disabled:opacity-30';
  return (
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-3 pb-2 pt-8 text-sm">
      {seekable && (
        <input type="range" aria-label="Seek" className="w-full" min="0" max={info.duration} step="1" value={info.time}
          onChange={(e) => control('seek', Number(e.target.value))} />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} disabled={!seekable} onClick={() => control('skip', -10)}>⏪ 10s</button>
        <button className={btn + ' text-lg'} disabled={!seekable} aria-label="Play or pause" onClick={() => control('toggle')}>{info.paused ? '▶️' : '⏸️'}</button>
        <button className={btn} disabled={!seekable} onClick={() => control('skip', 10)}>10s ⏩</button>
        <span className="mr-auto tabular-nums text-white/70">{seekable ? `${clock(info.time)} / ${clock(info.duration)}` : ''}</span>
        <span aria-hidden="true">🔊</span>
        <input type="range" aria-label="Volume" className="w-20" min="0" max="1" step="0.05" value={volume}
          onChange={(e) => { setVolume(Number(e.target.value)); video.current.volume = Number(e.target.value); }} />
        <button className={btn} onClick={full}>⛶ Fullscreen</button>
      </div>
    </div>
  );
}
