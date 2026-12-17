import { WebSocketServer, type RawData, type WebSocket } from "ws";

type ClientEvent = {
  type?: unknown;
  name?: unknown;
  text?: unknown;
};

const PORT = 3001;
const HOST = "0.0.0.0";

const server = new WebSocketServer({ port: PORT, host: HOST });
const clients = new Map<WebSocket, string>();

const broadcast = (event: object) => {
  const data = JSON.stringify(event);

  for (const socket of clients.keys()) {
    if (socket.readyState === socket.OPEN) {
      socket.send(data);
    }
  }
};

const broadcastSystem = (text: string) => {
  broadcast({ type: "system", text, users: clients.size, time: Date.now() });
};

const parseEvent = (data: RawData): ClientEvent | null => {
  try {
    const event: unknown = JSON.parse(data.toString());

    if (typeof event === "object" && event !== null) {
      return event as ClientEvent;
    }
  } catch {
    return null;
  }

  return null;
};

const readText = (value: unknown) => {
  return typeof value === "string" ? value.trim() : "";
};

server.on("connection", (socket) => {
  socket.on("message", (data) => {
    const event = parseEvent(data);

    if (!event) {
      return;
    }

    if (event.type === "join") {
      const name = readText(event.name);

      if (!name || clients.has(socket)) {
        return;
      }

      clients.set(socket, name);
      broadcastSystem(`${name} joined`);

      return;
    }

    if (event.type === "message") {
      const name = clients.get(socket);
      const text = readText(event.text);

      if (!name || !text) {
        return;
      }

      broadcast({ type: "message", name, text, time: Date.now() });
    }
  });

  socket.on("close", () => {
    const name = clients.get(socket);

    if (!name) {
      return;
    }

    clients.delete(socket);
    broadcastSystem(`${name} left`);
  });
});

server.on("listening", () => {
  console.log(`Chat server running on ws://${HOST}:${PORT}`);
});
