import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import Peer from 'peerjs';
import EmojiPicker from 'emoji-picker-react';
import Controls from './Controls';

const SERVER = new URL(import.meta.env.VITE_SERVER_URL || 'http://localhost:4000');

export default function Room({ id }) {
  const host = !!sessionStorage.getItem('host:' + id);
  const [name, setName] = useState('');
  const [joined, setJoined] = useState(false);
  const [status, setStatus] = useState('');
  const [people, setPeople] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [floats, setFloats] = useState([]);
  const [chat, setChat] = useState(true);
  const [picker, setPicker] = useState(false);
  const [stream, setStream] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const [info, setInfo] = useState({ time: 0, duration: 0, paused: true });
  const socket = useRef(), peer = useRef(), video = useRef(), stage = useRef(), end = useRef();

  const partner = people.find((p) => p.host !== host);

  function join(e) {
    e.preventDefault();
    if (!name.trim() || peer.current) return;
    setStatus('Connect ho raha hai... free server ko jaagne mein 1 minute lag sakta hai.');
    const p = (peer.current = new Peer({
      host: SERVER.hostname,
      port: Number(SERVER.port) || (SERVER.protocol === 'https:' ? 443 : 80),
      secure: SERVER.protocol === 'https:',
      path: '/peerjs',
    }));
    p.on('error', () => setStatus('Connection mein dikkat aayi. Page refresh karo.'));
    p.on('disconnected', () => !p.destroyed && setTimeout(() => p.reconnect(), 2000));
    p.on('call', (call) => {
      call.answer();
      call.on('stream', (s) => {
        video.current.srcObject = s;
        video.current.play().catch(() => setBlocked(true));
      });
    });
    p.once('open', (peerId) => {
      const s = (socket.current = io(SERVER.origin));
      s.on('connect', () =>
        s.emit('join', { room: id, name, host, peerId }, (err) => {
          setStatus(err || '');
          setJoined(!err);
        })
      );
      s.on('peers', setPeople);
      s.on(host ? 'control' : 'state', host ? apply : setInfo);
      s.on('chat', (m) => setMessages((all) => [...all, m]));
      s.on('react', (emoji) => {
        const f = { key: Math.random(), emoji, left: 10 + Math.random() * 80 };
        setFloats((all) => [...all, f]);
        setTimeout(() => setFloats((all) => all.filter((x) => x.key !== f.key)), 3000);
      });
    });
  }

  // Host: partner aur stream dono ready hon to call karo
  useEffect(() => {
    if (!host || !stream || !partner) return;
    const call = peer.current.call(partner.peerId, stream);
    return () => call?.close();
  }, [stream, partner?.peerId]);

  // Guest: host chala gaya to screen saaf
  useEffect(() => {
    if (!host && !partner && video.current) video.current.srcObject = null;
  }, [partner]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, chat]);

  function apply({ type, value } = {}) {
    const v = video.current;
    if (v.srcObject || !v.getAttribute('src')) return; // tab share mein seek nahi hota
    if (type === 'toggle') v.paused ? v.play() : v.pause();
    if (type === 'skip') v.currentTime += value;
    if (type === 'seek') v.currentTime = value;
  }
  const control = (type, value) => (host ? apply({ type, value }) : socket.current?.emit('control', { type, value }));

  function report() {
    const v = video.current;
    if (!host) return;
    const file = !v.srcObject && Number.isFinite(v.duration);
    const next = { time: file ? v.currentTime : 0, duration: file ? v.duration : 0, paused: v.paused };
    setInfo(next);
    socket.current?.emit('state', next);
  }

  // naya partner aaye to use current timing bhejo
  useEffect(() => {
    if (host && partner) report();
    if (!host && !partner) setInfo({ time: 0, duration: 0, paused: true });
  }, [partner?.peerId]);

  function reset() {
    const v = video.current;
    v.srcObject?.getTracks().forEach((t) => t.stop());
    stream?.getTracks().forEach((t) => t.stop());
    v.srcObject = null;
    v.removeAttribute('src');
    setStream(null);
    const empty = { time: 0, duration: 0, paused: true };
    setInfo(empty);
    socket.current?.emit('state', empty);
  }

  function pickFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    reset();
    video.current.muted = false;
    video.current.src = URL.createObjectURL(file);
    video.current.play().catch(() => {});
  }

  async function shareTab() {
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      reset();
      video.current.muted = true; // host ko double awaaz na aaye
      video.current.srcObject = s;
      video.current.play();
      s.getVideoTracks()[0].onended = () => setStream(null);
      setStream(s);
      setStatus(s.getAudioTracks().length ? '' : 'Awaaz share nahi hui. "Also share tab audio" on karke dobara share karo.');
    } catch {
      setStatus('Screen share cancel ho gaya ya is browser mein supported nahi hai.');
    }
  }

  // Local file chalte hi uski live stream banao
  function onPlaying() {
    const v = video.current;
    if (!host || v.srcObject) return;
    if (stream && stream.getTracks().every((t) => t.readyState === 'live')) return;
    const capture = v.captureStream || v.mozCaptureStream;
    if (capture) setStream(capture.call(v));
    else setStatus('File stream karne ke liye Chrome ya Edge use karo.');
  }

  function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    socket.current.emit('chat', text);
    setText('');
    setPicker(false);
  }

  return (
    <main className="glow flex h-dvh flex-col md:flex-row">
      {!joined && (
        <form onSubmit={join} className="glow fixed inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#0f0f11] p-6 text-center">
          <p className="beat text-4xl">❤️</p>
          <h1 className="serif text-5xl">{host ? 'Your room is ready' : 'Someone is waiting for you'}</h1>
          <input className="field" placeholder="Aapka naam" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn">Join</button>
          <p className="text-sm text-white/60">{status}</p>
        </form>
      )}

      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-2 p-3">
          <span className="serif mr-auto text-xl">{partner ? `You ❤ ${partner.name}` : 'Waiting for your person…'}</span>
          {host && (
            <>
              <label className="ghost cursor-pointer">Choose video<input type="file" accept="video/*,.mkv" onChange={pickFile} className="sr-only" /></label>
              <button className="ghost" onClick={shareTab}>Share tab</button>
              <button className="ghost" onClick={() => navigator.clipboard.writeText(location.href).then(() => setStatus('Link copy ho gaya.'))}>Copy link</button>
            </>
          )}
          <button className="ghost" onClick={() => setChat(!chat)}>{chat ? 'Hide chat' : 'Show chat'}</button>
        </header>
        {joined && status && <p className="px-3 pb-2 text-sm text-[#e8798e]">{status}</p>}

        <div ref={stage} className="relative min-h-0 flex-1 overflow-hidden bg-black">
          <video ref={video} onPlaying={onPlaying} onTimeUpdate={report} onDurationChange={report} onPlay={report} onPause={report} onSeeked={report}
            onDoubleClick={(e) => control('skip', e.nativeEvent.offsetX < e.currentTarget.clientWidth / 2 ? -10 : 10)}
            autoPlay playsInline className="h-full w-full object-contain" />
          {blocked && (
            <button className="btn absolute left-1/2 top-1/2 -translate-x-1/2" onClick={() => { video.current.play(); setBlocked(false); }}>Tap to play</button>
          )}
          <Controls info={info} control={control} video={video} stage={stage} />
          {floats.map((f) => <span key={f.key} className="float" style={{ left: f.left + '%' }}>{f.emoji}</span>)}
        </div>

        <div className="flex justify-center gap-4 p-2 text-2xl">
          {['❤️', '😂', '🥺', '🔥'].map((e) => (
            <button key={e} aria-label={'React ' + e} className="transition active:scale-150" onClick={() => socket.current.emit('react', e)}>{e}</button>
          ))}
        </div>
      </section>

      {chat && (
        <aside className="relative flex h-[40dvh] flex-col border-white/10 md:h-full md:w-80 md:border-l">
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
            {!messages.length && <p className="text-sm text-white/40">Pehla message bhejo ❤️</p>}
            {messages.map((m, i) => (
              <div key={i} className={m.host === host ? 'text-right' : ''}>
                <p className="text-xs text-white/40">{m.name}</p>
                <p className={'inline-block max-w-[85%] break-words rounded-2xl px-3 py-2 text-left ' + (m.host === host ? 'rounded-br-sm bg-[#e8798e] text-[#0f0f11]' : 'rounded-bl-sm bg-white/10')}>{m.text}</p>
              </div>
            ))}
            <div ref={end} />
          </div>
          {picker && (
            <div className="absolute bottom-16 right-2 z-10">
              <EmojiPicker theme="dark" width={290} height={320} onEmojiClick={(e) => setText((t) => t + e.emoji)} />
            </div>
          )}
          <form onSubmit={send} className="flex gap-2 p-3">
            <button type="button" aria-label="Emoji picker" onClick={() => setPicker(!picker)}>😊</button>
            <input className="field flex-1" placeholder="Kuch kaho…" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn">Send</button>
          </form>
        </aside>
      )}
    </main>
  );
}
