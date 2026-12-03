import formatInline from "./formatInline";
import { isTaskItem } from "./regexes";

const formatList = (lines: string[], ordered?: boolean) => {
  if (!lines.length) {
    return;
  }

  const listItems = lines.map((line, index) => {
    const itemText = line
      .split(" ")
      .filter((el) => el !== "")
      .slice(1)
      .join(" ");

    if (isTaskItem(itemText)) {
      const isChecked = itemText[1] === "x";

      return (
        <li key={index} className="list-none">
          <input
            type="checkbox"
            checked={isChecked}
            readOnly
            className="mr-2"
          />
          {formatInline(itemText.slice(4))}
        </li>
      );
    }

    return <li key={index}>{formatInline(itemText)}</li>;
  });

  if (ordered) {
    return (
      <ol start={parseInt(lines[0])} className="list-decimal list-inside">
        {listItems}
      </ol>
    );
  }

  return <ul className="list-disc list-inside">{listItems}</ul>;
};

export default formatList;
