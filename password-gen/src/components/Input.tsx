import { type ChangeEvent } from "react";

type Props = {
  label: string;
  curValue: string | number;
  type: string;
  addCheckbox?: boolean;
  checkboxText?: string;
  onCheckboxChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
};

const Input = ({
  label,
  curValue,
  type,
  addCheckbox = false,
  checkboxText,
  onCheckboxChange,
  onChange,
}: Props) => {
  return (
    <div className="flex flex-col">
      <div className="flex flex-row justify-between">
        <span className="text-slate-100 font-semibold text-lg">{label}</span>
        {addCheckbox && (
          <div className="flex flex-row text-slate-100 font-semibold text-xs items-center">
            <div>{checkboxText}</div>
            <input type="checkbox" onChange={onCheckboxChange} />
          </div>
        )}
      </div>

      {type === "number" ? (
        <input
          value={curValue}
          type={type}
          onChange={onChange}
          step={1}
          className="bg-slate-100 p-2 border border-slate-900 active:outline-none active:border focus:outline-none focus:border text-sm text-slate-900"
        />
      ) : (
        <input
          value={curValue}
          type={type}
          onChange={onChange}
          className="bg-slate-100 p-2 border border-slate-900 active:outline-none active:border focus:outline-none focus:border text-sm text-slate-900"
        />
      )}
    </div>
  );
};

export default Input;
