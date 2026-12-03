const formatCodeBlock = (lines: string[], language?: string) => {
  return (
    <pre className="my-2 p-2 bg-slate-800 text-slate-200 font-mono overflow-x-auto">
      <code data-language={language || undefined}>{lines.join("\n")}</code>
    </pre>
  );
};

export default formatCodeBlock;
