import { useRef, useState, type ChangeEvent } from "react";
import Input from "./components/Input";

const characters = "abcdefghijklmnopqrstuwvxyz";
const specialCharacters = "!@#$%^&*()_+-=/?.>,<";
const uppercaseCharacters = characters.toUpperCase();
const MAX_PASSWD_LENGTH = 99;

const App = () => {
  const [curCharacters, setCurCharacters] = useState<string>(characters);
  const [curSpecialCharacters, setCurSpecialCharacters] =
    useState<string>(specialCharacters);
  const [curPasswordLength, setCurPasswordLength] = useState<number>(12);
  const [generatedPassword, setGeneratedPassword] = useState<string>(
    "Your generated password will be shown here",
  );
  const [copied, setCopied] = useState<boolean>(false);
  const timer = useRef<number>(0);

  const onCharactersChange = (e: ChangeEvent<HTMLInputElement>) => {
    setCurCharacters(
      [
        ...new Set(
          e.target.value
            .split("")
            .filter((el) => ![...curSpecialCharacters].includes(el))
            .filter((el) => el !== " "),
        ),
      ].join(""),
    );
  };

  const onSpecialCharactersChange = (e: ChangeEvent<HTMLInputElement>) => {
    setCurSpecialCharacters(
      [
        ...new Set(
          e.target.value
            .split("")
            .filter(
              (el) => ![...characters, ...uppercaseCharacters].includes(el),
            )
            .filter((el) => el !== " "),
        ),
      ].join(""),
    );
  };

  const onPasswordLengthChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    if (!/^\d*$/.test(value)) {
      return;
    }

    const length = Number(value);

    if (length > MAX_PASSWD_LENGTH) {
      return;
    }

    setCurPasswordLength(length);
  };

  const onChangeIncludeUppercase = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setCurCharacters(curCharacters + uppercaseCharacters);

      return;
    }

    setCurCharacters(
      curCharacters
        .split("")
        .filter((el) => !uppercaseCharacters.includes(el))
        .filter((el) => el !== " ")
        .join(""),
    );
  };

  const onGeneratePassword = () => {
    if (!curPasswordLength) {
      return;
    }

    let tempPasswd: string[] = [];
    const charactersArray = [...curCharacters, ...curSpecialCharacters];
    const charactersArrayLength = charactersArray.length;

    for (let i = 0; i < curPasswordLength; i++) {
      const position = Math.floor(Math.random() * charactersArrayLength);
      tempPasswd = [...tempPasswd, charactersArray[position]];
    }

    setGeneratedPassword(tempPasswd.join(""));
  };

  const onCopyPassword = async () => {
    setCopied(true);

    clearTimeout(timer.current);
    const type = "text/plain";
    const clipboardItemData = {
      [type]: generatedPassword,
    };
    const clipboardItem = new ClipboardItem(clipboardItemData);
    await navigator.clipboard.write([clipboardItem]);

    timer.current = setTimeout(() => {
      setCopied(false);
    }, 2500);
  };

  return (
    <div className="w-dvw h-dvh bg-slate-900 flex items-center justify-center">
      <div className="md:h-2/3 md:min-h-150 md:w-1/4 md:min-w-120 w-9/10 h-2/3 bg-orange-600 shadow-xl flex flex-col justify-between p-4 gap-4 text-slate-100">
        <div className="flex flex-col gap-4">
          <h1 className="text-center font-bold text-2xl">Password generator</h1>

          <Input
            label={"Characters"}
            curValue={curCharacters}
            type="text"
            onChange={onCharactersChange}
            addCheckbox={true}
            checkboxText="Include uppercase?"
            onCheckboxChange={onChangeIncludeUppercase}
          />
          <Input
            label={"Special characters"}
            curValue={curSpecialCharacters}
            type="text"
            onChange={onSpecialCharactersChange}
          />
          <Input
            label={"Password length"}
            curValue={curPasswordLength}
            type="number"
            onChange={onPasswordLengthChange}
          />
        </div>

        <div className="flex flex-col gap-2">
          <button
            className="bg-slate-100 text-slate-900 w-full font-bold py-2 border border-slate-900 cursor-pointer"
            onClick={onGeneratePassword}>
            Generate password
          </button>

          <div className="bg-slate-100 text-slate-900 font-semibold p-1 flex flex-row justify-between items-center">
            <span>{generatedPassword}</span>
            <span
              onClick={onCopyPassword}
              className="text-slate-900 cursor-pointer">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-8">
                {copied ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0 1 18 18.75h-2.25m-7.5-10.5H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V18.75m-7.5-10.5h6.375c.621 0 1.125.504 1.125 1.125v9.375m-8.25-3 1.5 1.5 3-3.75"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 7.5V6.108c0-1.135.845-2.098 1.976-2.192.373-.03.748-.057 1.123-.08M15.75 18H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08M15.75 18.75v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5A3.375 3.375 0 0 0 6.375 7.5H5.25m11.9-3.664A2.251 2.251 0 0 0 15 2.25h-1.5a2.251 2.251 0 0 0-2.15 1.586m5.8 0c.065.21.1.433.1.664v.75h-6V4.5c0-.231.035-.454.1-.664M6.75 7.5H4.875c-.621 0-1.125.504-1.125 1.125v12c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V16.5a9 9 0 0 0-9-9Z"
                  />
                )}
              </svg>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
