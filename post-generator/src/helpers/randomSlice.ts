import randomInt from "./randomInt";

const randomSlice = (arr: string[], count: number) => {
  const start = randomInt(Math.max(arr.length - count + 1, 1));

  return arr.slice(start, start + count);
};

export default randomSlice;
