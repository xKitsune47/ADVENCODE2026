import {
  ArrowsPointingInIcon,
  Bars3BottomLeftIcon,
  CheckIcon,
  ClipboardDocumentIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useRef, useState } from "react";
import ToolButton from "./components/ToolButton";
import { formatJson, minifyJson, validateJson } from "./helpers/json";

type IndentOption = {
  value: string;
  label: string;
  indent: number | string;
};

const COPIED_TIMEOUT = 1500;

const INDENTS: IndentOption[] = [
  { value: "2", label: "2 spaces", indent: 2 },
  { value: "4", label: "4 spaces", indent: 4 },
  { value: "tab", label: "Tab", indent: "\t" },
];

const App = () => {
  const [input, setInput] = useState<string>("");
  const [output, setOutput] = useState<string>("");
  const [indent, setIndent] = useState<string>(INDENTS[0].value);
  const [copied, setCopied] = useState<boolean>(false);
  const copiedTimerRef = useRef<number>(0);
  const isEmpty = input.trim() === "";
  const error = isEmpty ? null : validateJson(input);
  const canTransform = !isEmpty && !error;

  useEffect(() => {
    return () => {
      window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const onFormat = () => {
    const option = INDENTS.find((item) => item.value === indent) ?? INDENTS[0];
    setOutput(formatJson(input, option.indent));
  };

  const onMinify = () => {
    setOutput(minifyJson(input));
  };

  const onCopy = () => {
    void navigator.clipboard.writeText(output).then(() => {
      window.clearTimeout(copiedTimerRef.current);
      setCopied(true);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, COPIED_TIMEOUT);
    });
  };

  const onClear = () => {
    setInput("");
    setOutput("");
  };

  return (
    <div className="w-dvw h-dvh flex flex-col bg-slate-800">
      <h1 className="text-slate-200 text-center p-2 font-bold text-2xl font-mono">
        JSON linter
      </h1>
      <div className="bg-slate-300 p-2 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <ToolButton
            title="Format JSON"
            disabled={!canTransform}
            onClick={onFormat}
          >
            <Bars3BottomLeftIcon className="size-6" />
            Format
          </ToolButton>
          <ToolButton
            title="Minify JSON"
            disabled={!canTransform}
            onClick={onMinify}
          >
            <ArrowsPointingInIcon className="size-6" />
            Minify
          </ToolButton>
        </div>

        <label className="flex items-center gap-1 font-bold text-sm text-slate-900">
          Indent
          <select
            title="Indentation"
            value={indent}
            onChange={(e) => setIndent(e.target.value)}
            className="bg-slate-100 p-1 border border-slate-900 text-sm font-normal text-slate-900 cursor-pointer focus:outline-none"
          >
            {INDENTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-1">
          <ToolButton
            title="Copy output"
            disabled={output === ""}
            onClick={onCopy}
          >
            {copied ? (
              <CheckIcon className="size-6" />
            ) : (
              <ClipboardDocumentIcon className="size-6" />
            )}
            {copied ? "Copied" : "Copy"}
          </ToolButton>
          <ToolButton title="Clear input and output" onClick={onClear}>
            <TrashIcon className="size-6" />
            Clear
          </ToolButton>
        </div>

        <div className="ml-auto text-sm">
          {isEmpty && <span className="text-slate-900">Paste JSON</span>}
          {canTransform && (
            <span className="font-bold text-slate-900">Valid JSON</span>
          )}
          {error && (
            <span className="bg-orange-600 text-slate-100 px-2 py-1 font-bold">
              Line {error.line}, column {error.column}: {error.message}
            </span>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 p-2 flex-1 min-h-0 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste JSON here..."
          spellCheck={false}
          className="p-2 bg-slate-300 h-full resize-none font-mono text-sm"
        />
        <pre className="p-2 bg-slate-300 h-full overflow-auto font-mono text-sm whitespace-pre-wrap break-all">
          {output}
        </pre>
      </div>
    </div>
  );
};

export default App;
