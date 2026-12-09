import capitalize from "./capitalize";
import getParagraphs from "./getParagraphs";
import randomSlice from "./randomSlice";

const generateDescription = (text: string, paragraphsNum: number): string => {
  return capitalize(
    randomSlice(getParagraphs(text), paragraphsNum).join("\n"),
  );
};

export default generateDescription;
