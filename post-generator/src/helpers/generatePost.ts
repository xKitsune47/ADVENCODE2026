import { Post, PostOptions } from "../types/types";
import generateComments from "./generateComments";
import generateDescription from "./generateDescription";
import generateImage from "./generateImage";
import generateReactions from "./generateReactions";
import generateTitle from "./generateTitle";

const generatePost = (
  text: string,
  options: PostOptions,
  imageURL: string,
): Post => {
  return {
    title: generateTitle(text, options.titleWordsNum),
    description: generateDescription(text, options.paragraphsNum),
    image: generateImage(imageURL),
    ...generateReactions(
      options.likeDislikeMultiplier,
      options.likeDislikeMultiplier / 2,
    ),
    comments: generateComments(
      text,
      options.commentsNum,
      options.maxCommentsWordsNum,
      options.likeDislikeMultiplier,
    ),
  };
};

export default generatePost;
