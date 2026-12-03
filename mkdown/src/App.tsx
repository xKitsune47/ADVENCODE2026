import { useState, type ReactNode } from "react";
import formatBlockquote from "./helpers/formatBlockquote";
import formatCodeBlock from "./helpers/formatCodeBlock";
import formatHeader from "./helpers/formatHeader";
import formatInline from "./helpers/formatInline";
import formatList from "./helpers/formatList";
import formatTable from "./helpers/formatTable";
import {
  isBlankLine,
  isBlockLine,
  isBlockquote,
  isCodeFence,
  isFirstLevelHeading,
  isHorizontalLine,
  isOrderedListItem,
  isSecondLevelHeading,
  isTableDelimiter,
  isTableRow,
  isUnorderedListItem,
} from "./helpers/regexes";

const App = () => {
  const [formattedText, setFormattedText] = useState<ReactNode>();

  const onChangeTextarea = (
    e: React.ChangeEvent<HTMLTextAreaElement, HTMLTextAreaElement>,
  ) => {
    const splitLines = e.target.value.split("\n");
    const tempText: ReactNode[] = [];

    let listLines: string[] = [];
    let isOrderedList = false;

    let codeLines: string[] = [];
    let isInCodeBlock = false;
    let codeFence = "";
    let codeLanguage = "";

    let quoteLines: string[] = [];
    let tableLines: string[] = [];

    const flushList = () => {
      if (!listLines.length) {
        return;
      }

      tempText.push(formatList(listLines, isOrderedList));
      listLines = [];
    };

    const flushCodeBlock = () => {
      tempText.push(formatCodeBlock(codeLines, codeLanguage));
      codeLines = [];
    };

    const flushQuote = () => {
      if (!quoteLines.length) {
        return;
      }

      tempText.push(formatBlockquote(quoteLines));
      quoteLines = [];
    };

    const flushTable = () => {
      if (!tableLines.length) {
        return;
      }

      if (tableLines.length >= 2 && isTableDelimiter(tableLines[1])) {
        tempText.push(formatTable(tableLines));
      } else {
        tableLines.forEach((tableLine) => {
          tempText.push(<p>{formatInline(tableLine)}</p>);
        });
      }

      tableLines = [];
    };

    const flushBlocks = () => {
      flushList();
      flushQuote();
      flushTable();
    };

    splitLines.forEach((line, index) => {
      const prevLine = splitLines[index - 1];
      const isOrderedItem = isOrderedListItem(line);

      if (isInCodeBlock) {
        if (line.trim() === codeFence) {
          flushCodeBlock();
          isInCodeBlock = false;
        } else {
          codeLines.push(line);
        }

        return;
      }

      if (isCodeFence(line)) {
        flushBlocks();
        isInCodeBlock = true;
        codeFence = line.trim().slice(0, 3);
        codeLanguage = line.trim().slice(3).trim();

        return;
      }

      if (isBlockquote(line)) {
        flushList();
        flushTable();
        quoteLines.push(line);

        return;
      }

      if (isTableRow(line)) {
        flushList();
        flushQuote();
        tableLines.push(line);

        return;
      }

      if (isUnorderedListItem(line) || isOrderedListItem(line)) {
        flushQuote();
        flushTable();

        if (isOrderedItem !== isOrderedList) {
          flushList();
        }

        isOrderedList = isOrderedItem;
        listLines.push(line);

        return;
      }

      flushBlocks();

      if (line.split(" ").some((el) => el.includes("#")) && line.length > 2) {
        tempText.push(formatHeader(line));
      } else if (isFirstLevelHeading(line, prevLine)) {
        tempText.pop();
        tempText.push(formatHeader(prevLine, 1));
      } else if (isSecondLevelHeading(line, prevLine)) {
        tempText.pop();
        tempText.push(formatHeader(prevLine, 2));
      } else if (
        isHorizontalLine(line) &&
        (isBlankLine(prevLine) ||
          prevLine.length === 0 ||
          isBlockLine(prevLine))
      ) {
        tempText.push(<hr className="mt-2 border-slate-500" />);
      } else {
        tempText.push(<p>{formatInline(line)}</p>);
      }
    });

    flushBlocks();

    if (isInCodeBlock) {
      flushCodeBlock();
    }

    setFormattedText(tempText);
  };

  return (
    <div className="w-dvw max-h-dvh h-dvh flex flex-col bg-slate-800">
      <h1 className="text-slate-200 text-center p-2 font-bold text-2xl font-mono">
        Markdown editor
      </h1>
      <div className="grid grid-cols-2 p-2 h-full gap-4">
        <textarea
          onChange={onChangeTextarea}
          className="p-2 bg-slate-300 h-full resize-none font-mono"
          placeholder="Write markdown here..."
        />

        <div className="p-2 bg-slate-300 min-h-full max-h-full">
          {formattedText}
        </div>
      </div>
    </div>
  );
};

export default App;
