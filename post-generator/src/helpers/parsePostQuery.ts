import {
  baseCommentsNum,
  baseLikeDislikeMultiplier,
  baseMaxCommentsWordsNum,
  baseParagraphsNum,
  basePostNum,
  baseTitleWordsNum,
} from "../constants";
import { PostOptions, PostQuery } from "../types/types";
import toNumber from "./toNumber";

const parsePostQuery = (query: PostQuery): PostOptions => {
  return {
    postNum: toNumber(query.postNum, basePostNum),
    paragraphsNum: toNumber(query.paragraphs, baseParagraphsNum),
    titleWordsNum: toNumber(query.titleWordsNum, baseTitleWordsNum),
    likeDislikeMultiplier: toNumber(
      query.likeMultiplier,
      baseLikeDislikeMultiplier,
    ),
    commentsNum: toNumber(query.comments, baseCommentsNum),
    maxCommentsWordsNum: toNumber(
      query.maxCommentWords,
      baseMaxCommentsWordsNum,
    ),
  };
};

export default parsePostQuery;
