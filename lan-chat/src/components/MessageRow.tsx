import { formatTime, type ChatMessage } from "../helpers/chat";

type Props = {
  message: ChatMessage;
  own: boolean;
};

const MessageRow = ({ message, own }: Props) => {
  return (
    <div className="flex gap-2 px-2 py-1 font-mono text-sm">
      <span className="text-slate-600">{formatTime(message.time)}</span>
      {message.type === "system" ? (
        <span className="italic text-slate-600">{message.text}</span>
      ) : (
        <>
          <span
            className={`font-bold ${own ? "text-orange-600" : "text-slate-900"}`}
          >
            {message.name}
          </span>
          <span className="min-w-0 text-slate-900 break-words whitespace-pre-wrap">
            {message.text}
          </span>
        </>
      )}
    </div>
  );
};

export default MessageRow;
