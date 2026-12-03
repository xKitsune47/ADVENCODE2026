import formatInline from "./formatInline";
import { stripBlockquote } from "./regexes";

const formatBlockquote = (lines: string[]) => {
  if (!lines.length) {
    return;
  }

  return (
    <blockquote className="my-2 pl-2 border-l-4 border-slate-500 italic">
      {lines.map((line, index) => (
        <p key={index}>{formatInline(stripBlockquote(line))}</p>
      ))}
    </blockquote>
  );
};

export default formatBlockquote;
