import {
  PaperAirplaneIcon,
  SignalIcon,
  SignalSlashIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useRef, useState } from "react";
import MessageRow from "./components/MessageRow";
import ToolButton from "./components/ToolButton";
import { parseEvent, type ChatMessage } from "./helpers/chat";

type Status = "disconnected" | "connecting" | "connected";

const SERVER_PORT = 3001;

const STATUS_LABELS: Record<Status, string> = {
  disconnected: "Disconnected",
  connecting: "Connecting...",
  connected: "Connected",
};

const App = () => {
  const [name, setName] = useState<string>("");
  const [status, setStatus] = useState<Status>("disconnected");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<number>(0);
  const [draft, setDraft] = useState<string>("");
  const socketRef = useRef<WebSocket | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const nick = name.trim();
  const isDisconnected = status === "disconnected";
  const canSend = status === "connected" && draft.trim() !== "";

  useEffect(() => {
    return () => {
      socketRef.current?.close();
    };
  }, []);

  useEffect(() => {
    const list = listRef.current;

    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages]);

  const onConnect = () => {
    const socket = new WebSocket(`ws://${location.hostname}:${SERVER_PORT}`);
    socketRef.current = socket;
    setStatus("connecting");

    socket.onopen = () => {
      setStatus("connected");
      socket.send(JSON.stringify({ type: "join", name: nick }));
    };

    socket.onmessage = (e: MessageEvent<string>) => {
      const event = parseEvent(e.data);

      if (!event) {
        return;
      }

      if (event.type === "system") {
        setUsers(event.users);
      }

      setMessages((prev) => [
        ...prev,
        {
          type: event.type,
          name: event.type === "message" ? event.name : "",
          text: event.text,
          time: event.time,
        },
      ]);
    };

    socket.onclose = () => {
      if (socketRef.current !== socket) {
        return;
      }

      socketRef.current = null;
      setStatus("disconnected");
      setUsers(0);
    };
  };

  const onDisconnect = () => {
    socketRef.current?.close();
  };

  const onSend = () => {
    if (!canSend) {
      return;
    }

    socketRef.current?.send(
      JSON.stringify({ type: "message", text: draft.trim() }),
    );
    setDraft("");
  };

  return (
    <div className="w-dvw h-dvh flex flex-col bg-slate-800">
      <h1 className="text-slate-200 text-center p-2 font-bold text-2xl font-mono">
        LAN chat
      </h1>
      <div className="bg-slate-300 p-2 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1 font-bold text-sm text-slate-900">
          Nick
          <input
            type="text"
            title="Nick"
            value={name}
            maxLength={20}
            disabled={!isDisconnected}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your nick..."
            className="bg-slate-100 p-1 border border-slate-900 text-sm font-normal text-slate-900 focus:outline-none disabled:opacity-40"
          />
        </label>

        {isDisconnected ? (
          <ToolButton
            title="Connect to chat"
            disabled={nick === ""}
            onClick={onConnect}
          >
            <SignalIcon className="size-6" />
            Connect
          </ToolButton>
        ) : (
          <ToolButton title="Disconnect from chat" onClick={onDisconnect}>
            <SignalSlashIcon className="size-6" />
            Disconnect
          </ToolButton>
        )}

        <div className="ml-auto flex items-center gap-2 text-sm">
          <span className="font-bold text-slate-900">Users: {users}</span>
          <span
            className={`px-2 py-1 font-bold ${isDisconnected ? "bg-orange-600 text-slate-100" : "text-slate-900"}`}
          >
            {STATUS_LABELS[status]}
          </span>
        </div>
      </div>
      <div className="flex flex-col p-2 flex-1 min-h-0 gap-2">
        <div
          ref={listRef}
          className="bg-slate-300 flex-1 min-h-0 overflow-y-auto py-1"
        >
          {messages.length === 0 && (
            <p className="px-2 py-1 font-mono text-sm text-slate-600">
              No messages yet
            </p>
          )}
          {messages.map((message, index) => (
            <MessageRow
              key={index}
              message={message}
              own={message.type === "message" && message.name === nick}
            />
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
          className="bg-slate-300 p-2 flex items-center gap-2"
        >
          <input
            type="text"
            title="Message"
            value={draft}
            disabled={status !== "connected"}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 min-w-0 bg-slate-100 p-1 border border-slate-900 text-sm font-normal text-slate-900 focus:outline-none disabled:opacity-40"
          />
          <ToolButton title="Send message" disabled={!canSend} onClick={onSend}>
            <PaperAirplaneIcon className="size-6" />
            Send
          </ToolButton>
        </form>
      </div>
    </div>
  );
};

export default App;
