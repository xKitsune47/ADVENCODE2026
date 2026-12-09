import { Reactions } from "../types/types";
import randomInt from "./randomInt";

const generateReactions = (
  likesMax: number,
  dislikesMax: number,
): Reactions => {
  return {
    likes: randomInt(likesMax),
    dislikes: randomInt(dislikesMax),
  };
};

export default generateReactions;
