import { createRoot } from 'react-dom/client';
import Room from './Room';
import './index.css';

function create() {
  const id = Math.random().toString(36).slice(2, 10);
  sessionStorage.setItem('host:' + id, '1');
  location.assign('/room/' + id);
}
const id = location.pathname.match(/^\/room\/([\w-]+)/)?.[1];

createRoot(document.getElementById('root')).render(
  id ? <Room id={id} /> : (
    <main className="glow flex h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <p className="beat text-5xl">❤️</p>
      <h1 className="serif text-6xl">Just us two</h1>
      <p className="text-white/60">Door ho, phir bhi saath movie dekho for BUBU & DUDU.</p>
      <button className="btn" onClick={create}>Create Room</button>
    </main>
  )
);
