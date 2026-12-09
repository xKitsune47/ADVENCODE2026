const generateImage = (imageURL: string): string => {
  return `${imageURL}${Math.ceil(Math.random() * 100)}`;
};

export default generateImage;
