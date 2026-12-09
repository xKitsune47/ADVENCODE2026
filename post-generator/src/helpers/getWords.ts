const getWords = (text: string): string[] => {
  return text.split(/\s+/).filter(Boolean);
};

export default getWords;
