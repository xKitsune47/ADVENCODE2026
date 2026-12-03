import formatInline from "./formatInline";

const formatHeader = (line: string, level?: 1 | 2) => {
  if (!line) {
    return;
  }

  const headingText = !level
    ? line
        .split(" ")
        .filter((el) => el !== "")
        .slice(1)
        .join(" ")
    : line;

  if (line.includes("######")) {
    return (
      <>
        <h6 className="text-md font-bold">{formatInline(headingText)}</h6>
        <hr className="mt-2 h-px border-slate-500" />
      </>
    );
  }

  if (line.includes("#####")) {
    return (
      <>
        <h5 className="text-lg font-bold">{formatInline(headingText)}</h5>
      </>
    );
  }

  if (line.includes("####")) {
    return (
      <>
        <h4 className="text-xl font-bold">{formatInline(headingText)}</h4>
        <hr className="mt-2 h-px border-slate-500" />
      </>
    );
  }

  if (line.includes("###")) {
    return (
      <>
        <h3 className="text-2xl font-bold">{formatInline(headingText)}</h3>
        <hr className="mt-2 h-px border-slate-500" />
      </>
    );
  }

  if (line.includes("##") || (level && level === 2)) {
    return (
      <>
        <h2 className="text-3xl font-bold">{formatInline(headingText)}</h2>
        <hr className="mt-2 h-px border-slate-500" />
      </>
    );
  }

  if (line.includes("#") || (level && level === 1)) {
    return (
      <>
        <h1 className="text-4xl font-bold">{formatInline(headingText)}</h1>
        <hr className="mt-2 h-px border-slate-500" />
      </>
    );
  }
};

export default formatHeader;
