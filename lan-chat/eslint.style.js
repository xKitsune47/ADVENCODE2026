export default {
  files: ["**/*.{ts,tsx}"],
  rules: {
    curly: ["error", "all"],
    quotes: ["error", "double", { avoidEscape: true }],
    semi: ["error", "always"],
    "padding-line-between-statements": [
      "error",
      { blankLine: "always", prev: "*", next: "return" },
      { blankLine: "always", prev: "*", next: "if" },
      { blankLine: "always", prev: "block-like", next: "*" },
    ],
  },
};
