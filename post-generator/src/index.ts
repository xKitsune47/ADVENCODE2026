import express, { Request } from "express";
import getText from "./helpers/getText";
import generatePost from "./helpers/generatePost";
import { PostQuery } from "./types/types";
import { baseImageURL } from "./constants";
import parsePostQuery from "./helpers/parsePostQuery";
import generateTitle from "./helpers/generateTitle";
import generateDescription from "./helpers/generateDescription";
import generateImage from "./helpers/generateImage";
import generateComments from "./helpers/generateComments";
import generateReactions from "./helpers/generateReactions";

const app = express();
const PORT = 3000;

app.use(express.json());

const endpoints = [
  {
    path: "/api/posts",
    description: "Generates a list of posts",
    query: [
      "postNum",
      "paragraphs",
      "titleWordsNum",
      "likeMultiplier",
      "comments",
      "maxCommentWords",
    ],
  },
  {
    path: "/api/post/title",
    description: "Generates a post title",
    query: ["titleWordsNum"],
  },
  {
    path: "/api/post/description",
    description: "Generates a post description",
    query: ["paragraphs"],
  },
  {
    path: "/api/post/image",
    description: "Generates a post image URL",
    query: [],
  },
  {
    path: "/api/post/comments",
    description: "Generates a list of post comments",
    query: ["comments", "maxCommentWords", "likeMultiplier"],
  },
  {
    path: "/api/post/likes",
    description: "Generates post likes and dislikes",
    query: ["likeMultiplier"],
  },
];

app.get("/", (req: Request<{}, unknown, unknown, PostQuery>, res) => {
  res.json({
    endpoints,
  });
});

app.get(
  "/api/posts",
  async (req: Request<{}, unknown, unknown, PostQuery>, res) => {
    const options = parsePostQuery(req.query);
    const data = await getText();

    const posts = Array.from({ length: options.postNum }, () =>
      generatePost(data, options, baseImageURL),
    );

    res.json({
      posts,
    });
  },
);

app.get(
  "/api/post/title",
  async (req: Request<{}, unknown, unknown, PostQuery>, res) => {
    const options = parsePostQuery(req.query);
    const data = await getText();

    res.json({
      title: generateTitle(data, options.titleWordsNum),
    });
  },
);

app.get(
  "/api/post/description",
  async (req: Request<{}, unknown, unknown, PostQuery>, res) => {
    const options = parsePostQuery(req.query);
    const data = await getText();

    res.json({
      description: generateDescription(data, options.paragraphsNum),
    });
  },
);

app.get(
  "/api/post/image",
  (req: Request<{}, unknown, unknown, PostQuery>, res) => {
    res.json({
      image: generateImage(baseImageURL),
    });
  },
);

app.get(
  "/api/post/comments",
  async (req: Request<{}, unknown, unknown, PostQuery>, res) => {
    const options = parsePostQuery(req.query);
    const data = await getText();

    res.json({
      comments: generateComments(
        data,
        options.commentsNum,
        options.maxCommentsWordsNum,
        options.likeDislikeMultiplier,
      ),
    });
  },
);

app.get(
  "/api/post/likes",
  (req: Request<{}, unknown, unknown, PostQuery>, res) => {
    const options = parsePostQuery(req.query);

    res.json({
      ...generateReactions(
        options.likeDislikeMultiplier,
        options.likeDislikeMultiplier / 2,
      ),
    });
  },
);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
