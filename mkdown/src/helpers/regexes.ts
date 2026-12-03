const horizontalLineRegex = /^ *([*_-])(?: *\1){2,} *$/;

const blankLineRegex = /^ *$/;

const firstLevelHeadingRegex = /^=+\s*$/;
const secondLevelHeadingRegex = /^-+\s*$/;

const unorderedListItemRegex = /^ *[-*+] +\S/;
const orderedListItemRegex = /^ *\d+[.)] +\S/;
const taskItemRegex = /^\[[ xX]\] +/;

const codeFenceRegex = /^ *(```|~~~)/;
const blockquoteRegex = /^ *> ?/;

const tableRowRegex = /^ *\|.*\| *$/;
const tableDelimiterRegex = /^ *\|( *:?-+:? *\|)+ *$/;

const linkTokenRegex = /^!?\[([^\]]*)\]\(([^)]*)\)$/;
// order matters: code, image, link, **, __, ~~, *, _ (no intraword _)
const inlineTokenRegex =
  /(`[^`]+`|!\[[^\]]*\]\([^)]*\)|\[[^\]]+\]\([^)]*\)|\*\*[^\s*](?:[^*]*[^\s*])?\*\*|__[^\s_](?:[^_]*[^\s_])?__|~~[^\s~](?:[^~]*[^\s~])?~~|\*[^\s*](?:[^*]*[^\s*])?\*|(?<![\p{L}\p{N}])_[^\s_](?:[^_]*[^\s_])?_(?![\p{L}\p{N}]))/u;

const isHorizontalLine = (line: string) => {
  return horizontalLineRegex.test(line);
};

const isBlankLine = (line: string) => {
  return blankLineRegex.test(line);
};

const isUnorderedListItem = (line: string) => {
  return unorderedListItemRegex.test(line) && !isHorizontalLine(line);
};

const isOrderedListItem = (line: string) => {
  return orderedListItemRegex.test(line);
};

const isTaskItem = (text: string) => {
  return taskItemRegex.test(text);
};

const isCodeFence = (line: string) => {
  return codeFenceRegex.test(line);
};

const isBlockquote = (line: string) => {
  return blockquoteRegex.test(line);
};

const stripBlockquote = (line: string) => {
  return line.replace(blockquoteRegex, "");
};

const isTableRow = (line: string) => {
  return tableRowRegex.test(line);
};

const isTableDelimiter = (line: string) => {
  return tableDelimiterRegex.test(line);
};

const isBlockLine = (line: string) => {
  return (
    isUnorderedListItem(line) ||
    isOrderedListItem(line) ||
    isCodeFence(line) ||
    isBlockquote(line) ||
    isTableRow(line)
  );
};

const isFirstLevelHeading = (line: string, prevLine: string) => {
  return (
    !isBlankLine(prevLine) &&
    !isBlockLine(prevLine) &&
    firstLevelHeadingRegex.test(line)
  );
};

const isSecondLevelHeading = (line: string, prevLine: string) => {
  return (
    !isBlankLine(prevLine) &&
    !isBlockLine(prevLine) &&
    secondLevelHeadingRegex.test(line)
  );
};

const parseLinkToken = (token: string) => {
  const [, text = "", url = ""] = linkTokenRegex.exec(token) ?? [];

  return { text, url };
};

const splitInlineTokens = (text: string) => {
  return text.split(inlineTokenRegex);
};

export {
  isHorizontalLine,
  isBlankLine,
  isFirstLevelHeading,
  isSecondLevelHeading,
  isUnorderedListItem,
  isOrderedListItem,
  isTaskItem,
  isCodeFence,
  isBlockquote,
  stripBlockquote,
  isTableRow,
  isTableDelimiter,
  isBlockLine,
  parseLinkToken,
  splitInlineTokens,
};
