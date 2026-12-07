const pad = (value: number) => {
  return String(value).padStart(2, "0");
};

const formatTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);

  return `${pad(hours)}:${pad(minutes)}:${pad(total % 60)}`;
};

const formatDate = (date: Date) => {
  const month = pad(date.getMonth() + 1);

  return `${date.getFullYear()}-${month}-${pad(date.getDate())}`;
};

const formatClock = (date: Date) => {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export { pad, formatDate, formatClock };
export default formatTime;
