import capitalize from "./capitalize";
import getWords from "./getWords";
import randomSlice from "./randomSlice";

const generateTitle = (text: string, titleWordsNum: number): string => {
  return capitalize(randomSlice(getWords(text), titleWordsNum).join(" "));
};

export default generateTitle;
