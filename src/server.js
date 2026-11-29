const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

let moduleState = {
  semRecuo: false,
  semDispersao: false,
  autoHeadshot: false,
  trocaRapida: false,
  antiban: false,
  speedHack: false,
};

function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) client.send(msg);
  });
}

app.get('/api/state', (req, res) => {
  res.json({ ok: true, state: moduleState });
});

app.post('/api/toggle', (req, res) => {
  const { module, value } = req.body;
  if (module in moduleState) {
    moduleState[module] = value;
    broadcast({ type: 'state', state: moduleState });
    res.json({ ok: true, state: moduleState });
  } else {
    res.status(400).json({ ok: false, error: 'invalid module' });
  }
});

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'state', state: moduleState }));
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.type === 'toggle' && msg.module in moduleState) {
        moduleState[msg.module] = msg.value;
        broadcast({ type: 'state', state: moduleState });
      }
    } catch (e) {}
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`running on port ${PORT}`);
});
