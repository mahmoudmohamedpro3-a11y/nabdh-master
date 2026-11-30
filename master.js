import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" }
});

app.use(express.json());

const PORT = process.env.PORT || 3000;

let accounts = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  name: `FakeAccount_${i + 1}`,
  status: "idle",
  completedActivities: 0
}));

let logs = [];

app.get("/", (req, res) => {
  res.json({
    service: "nabdh-master",
    status: "online",
    accountsCount: accounts.length,
    logsCount: logs.length
  });
});

app.get("/accounts", (req, res) => {
  res.json({ accounts });
});

app.post("/run-batch", (req, res) => {
  const requestedCount = Number(req.body?.count) || 20;
  const count = Math.min(Math.max(requestedCount, 20), 50);

  for (let i = 0; i < count; i++) {
    const acc = accounts[i % accounts.length];
    acc.status = "active";
    acc.completedActivities += 1;

    const entry = {
      id: logs.length + 1,
      accountId: acc.id,
      accountName: acc.name,
      activity: `Activity #${acc.completedActivities}`,
      timestamp: new Date().toISOString()
    };
    logs.push(entry);
  }

  accounts.forEach((acc) => {
    acc.status = "idle";
  });

  io.emit("batch_completed", { count, accounts, logs: logs.slice(-20) });
  res.json({ ok: true, executed: count, accounts });
});

io.on("connection", (socket) => {
  socket.emit("init", { accounts, logs: logs.slice(-20) });
});

httpServer.listen(PORT, () => {
  console.log(`Nabdh master server running on port ${PORT}`);
});
