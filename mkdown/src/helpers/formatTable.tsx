import formatInline from "./formatInline";

const splitTableRow = (line: string) => {
  return line
    .trim()
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
};

const getAlignment = (cell: string) => {
  if (cell.startsWith(":") && cell.endsWith(":")) {
    return "center";
  }

  if (cell.endsWith(":")) {
    return "right";
  }

  return "left";
};

const formatTable = (lines: string[]) => {
  if (lines.length < 2) {
    return;
  }

  const headerCells = splitTableRow(lines[0]);
  const alignments = splitTableRow(lines[1]).map(getAlignment);
  const bodyRows = lines.slice(2).map(splitTableRow);

  return (
    <table className="my-2 border-collapse">
      <thead>
        <tr>
          {headerCells.map((cell, index) => (
            <th
              key={index}
              style={{ textAlign: alignments[index] }}
              className="border border-slate-500 px-2 py-1"
            >
              {formatInline(cell)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {bodyRows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {headerCells.map((_, index) => (
              <td
                key={index}
                style={{ textAlign: alignments[index] }}
                className="border border-slate-500 px-2 py-1"
              >
                {formatInline(row[index] ?? "")}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default formatTable;
