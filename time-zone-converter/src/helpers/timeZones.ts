const LOCAL_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

const TIME_ZONES = [
  ...new Set(["UTC", LOCAL_TIME_ZONE, ...Intl.supportedValuesOf("timeZone")]),
];

const LOCALE = "en-GB";

const offsetRegex = /^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/;

const getOffsetLabel = (date: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat(LOCALE, {
    timeZone,
    timeZoneName: "longOffset",
  }).formatToParts(date);

  return parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT";
};

const getOffset = (date: Date, timeZone: string) => {
  const match = offsetRegex.exec(getOffsetLabel(date, timeZone));

  if (!match) {
    return 0;
  }

  const [, sign, hours, minutes, seconds = "0"] = match;
  const total = Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);

  return (sign === "-" ? -total : total) * 1000;
};

const getNowValue = (timeZone: string) => {
  const now = new Date();

  return new Date(now.getTime() + getOffset(now, timeZone))
    .toISOString()
    .slice(0, 16);
};

const parseZonedTime = (value: string, timeZone: string): Date | null => {
  const utc = Date.parse(`${value}Z`);

  if (Number.isNaN(utc)) {
    return null;
  }

  const guess = utc - getOffset(new Date(utc), timeZone);

  return new Date(utc - getOffset(new Date(guess), timeZone));
};

const formatTime = (date: Date, timeZone: string) => {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const formatDate = (date: Date, timeZone: string) => {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatZoneName = (timeZone: string) => {
  return timeZone.replaceAll("_", " ");
};

export {
  LOCAL_TIME_ZONE,
  TIME_ZONES,
  getOffsetLabel,
  getNowValue,
  parseZonedTime,
  formatTime,
  formatDate,
  formatZoneName,
};
