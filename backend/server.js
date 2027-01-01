import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';
import { ExpressPeerServer } from 'peer';
import { WebSocketServer } from 'ws';

const origin = process.env.CLIENT_URL?.replace(/\/$/, '') || '*';
const app = express();
app.use(cors({ origin }));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin }, destroyUpgrade: false });

// PeerJS aur Socket.io ek hi port par: PeerJS ke upgrade requests hum khud route karte hain
let wss;
app.use('/peerjs', ExpressPeerServer(server, {
  path: '/',
  createWebSocketServer: () => (wss = new WebSocketServer({ noServer: true })),
}));
server.on('upgrade', (req, socket, head) => {
  if (req.url.startsWith('/peerjs'))
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});

app.get('/', (_, res) => res.send('Watch Party backend chal raha hai ❤️'));

const members = async (room) => (await io.in(room).fetchSockets()).map((s) => s.data);

io.on('connection', (socket) => {
  socket.on('join', async ({ room, name, host, peerId } = {}, reply) => {
    if (!room || !name || typeof reply !== 'function') return;
    const list = await members(room);
    if (list.length >= 2 || (host && list.some((m) => m.host)))
      return reply('Ye room full hai. Yahan sirf do log aa sakte hain.');
    socket.data = { room, name: String(name).slice(0, 24), host: !!host, peerId };
    await socket.join(room);
    reply();
    io.to(room).emit('peers', await members(room));
  });
  socket.on('chat', (text) => {
    const { room, name, host } = socket.data;
    if (room) io.to(room).emit('chat', { name, host, text: String(text).slice(0, 500) });
  });
  socket.on('react', (emoji) => {
    if (socket.data.room) io.to(socket.data.room).emit('react', String(emoji).slice(0, 8));
  });
  // player sync: guest ke commands host tak, host ki timing guest tak
  for (const event of ['control', 'state'])
    socket.on(event, (data) => {
      if (socket.data.room) socket.to(socket.data.room).emit(event, data);
    });
  socket.on('disconnect', async () => {
    const { room } = socket.data;
    if (room) io.to(room).emit('peers', await members(room));
  });
});

server.listen(process.env.PORT || 4000, () => console.log('Backend ready'));
