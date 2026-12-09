import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const getText = async (): Promise<string> => {
  const filePath = resolve(__dirname, "../../public/lorem_ipsum.txt");

  return readFile(filePath, "utf-8");
};

export default getText;
