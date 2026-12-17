type ChatMessage = {
  type: "message" | "system";
  name: string;
  text: string;
  time: number;
};

type ServerEvent =
  | { type: "message"; name: string; text: string; time: number }
  | { type: "system"; text: string; users: number; time: number };

const parseEvent = (data: string): ServerEvent | null => {
  try {
    const event = JSON.parse(data) as ServerEvent | null;

    if (event?.type === "message" || event?.type === "system") {
      return event;
    }
  } catch {
    return null;
  }

  return null;
};

const formatTime = (time: number) => {
  const date = new Date(time);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
};

export { parseEvent, formatTime };
export type { ChatMessage, ServerEvent };
