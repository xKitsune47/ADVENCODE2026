import type { ReactNode } from "react";
import { parseLinkToken, splitInlineTokens } from "./regexes";

const formatInline = (text: string): ReactNode[] => {
  return splitInlineTokens(text).map((part, index) => {
    if (index % 2 === 0) {
      return part;
    }

    if (part.startsWith("`")) {
      return (
        <code key={index} className="px-1 bg-slate-400 font-mono">
          {formatInline(part.slice(1, -1))}
        </code>
      );
    }

    if (part.startsWith("![")) {
      const { text: alt, url } = parseLinkToken(part);

      return (
        <img key={index} src={url} alt={alt} className="inline max-w-full" />
      );
    }

    if (part.startsWith("[")) {
      const { text: linkText, url } = parseLinkToken(part);

      return (
        <a
          key={index}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-blue-700 underline"
        >
          {formatInline(linkText)}
        </a>
      );
    }

    if (part.startsWith("**") || part.startsWith("__")) {
      return <strong key={index}>{formatInline(part.slice(2, -2))}</strong>;
    }

    if (part.startsWith("~~")) {
      return <del key={index}>{formatInline(part.slice(2, -2))}</del>;
    }

    return <em key={index}>{formatInline(part.slice(1, -1))}</em>;
  });
};

export default formatInline;
