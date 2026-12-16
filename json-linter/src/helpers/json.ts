type JsonError = {
  message: string;
  line: number;
  column: number;
};

const lineColumnRegex = /line (\d+) column (\d+)/;
const positionRegex = /position (\d+)/;
const locationSuffixRegex = /\s*\(line \d+ column \d+\)$/;

const getMessage = (err: unknown) => {
  if (err instanceof Error) {
    return err.message.replace(locationSuffixRegex, "");
  }

  return String(err);
};

const getLocation = (text: string, message: string) => {
  const lineColumn = lineColumnRegex.exec(message);

  if (lineColumn) {
    return { line: Number(lineColumn[1]), column: Number(lineColumn[2]) };
  }

  const position = positionRegex.exec(message);

  if (position) {
    const lines = text.slice(0, Number(position[1])).split("\n");

    return { line: lines.length, column: lines[lines.length - 1].length + 1 };
  }

  return { line: 1, column: 1 };
};

const validateJson = (text: string): JsonError | null => {
  try {
    JSON.parse(text);
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : String(err);

    return { message: getMessage(err), ...getLocation(text, rawMessage) };
  }

  return null;
};

const formatJson = (text: string, indent: number | string) => {
  return JSON.stringify(JSON.parse(text), null, indent);
};

const minifyJson = (text: string) => {
  return JSON.stringify(JSON.parse(text));
};

export { validateJson, formatJson, minifyJson };
export type { JsonError };
