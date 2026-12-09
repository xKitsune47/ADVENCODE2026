import { Comment } from "../types/types";
import capitalize from "./capitalize";
import generateReactions from "./generateReactions";
import getWords from "./getWords";
import randomSlice from "./randomSlice";

const generateComments = (
  text: string,
  commentsNum: number,
  maxCommentsWordsNum: number,
  likeDislikeMultiplier: number,
): Comment[] => {
  const words = getWords(text);

  return Array.from({ length: commentsNum }, () => {
    const commentWordsNum = Math.ceil(Math.random() * maxCommentsWordsNum);

    return {
      name: randomSlice(words, 2).join(" ").replace(/[.,]/g, ""),
      description: capitalize(randomSlice(words, commentWordsNum).join(" ")),
      ...generateReactions(
        likeDislikeMultiplier * 0.5,
        likeDislikeMultiplier * 0.5,
      ),
    };
  });
};

export default generateComments;
