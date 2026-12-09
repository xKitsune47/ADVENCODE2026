type Post = {
  title: string;
  description: string;
  image: string;
  likes: number;
  dislikes: number;
  comments: Comment[];
};

type Comment = {
  name: string;
  description: string;
  likes: number;
  dislikes: number;
};

type PostQuery = {
  postNum?: string;
  paragraphs?: string;
  titleWordsNum?: string;
  likeMultiplier?: string;
  comments?: string;
  maxCommentWords?: string;
};

type PostOptions = {
  postNum: number;
  paragraphsNum: number;
  titleWordsNum: number;
  likeDislikeMultiplier: number;
  commentsNum: number;
  maxCommentsWordsNum: number;
};

type Reactions = {
  likes: number;
  dislikes: number;
};

export { Post, Comment, PostQuery, PostOptions, Reactions };
