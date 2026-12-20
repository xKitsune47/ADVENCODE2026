import type { ReactNode } from "react";

type Props = {
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
};

const ToolButton = ({
  title,
  active = false,
  disabled = false,
  onClick,
  children,
}: Props) => {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center gap-1 p-1 font-bold border border-slate-900 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${active ? "bg-orange-600 text-slate-100" : "bg-slate-100 text-slate-900"}`}
    >
      {children}
    </button>
  );
};

export default ToolButton;
