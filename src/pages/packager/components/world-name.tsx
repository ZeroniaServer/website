import { useRef, useState } from "react";
import { FormStep } from "./form";
import { readRecentWorldNames } from "../workflow";
import storageUrl from "../../../assets/sprites/storage.png";
const nameColors = [
  ["0", "Black", "#000000"], ["1", "Dark blue", "#0000aa"],
  ["2", "Dark green", "#00aa00"], ["3", "Dark aqua", "#00aaaa"],
  ["4", "Dark red", "#aa0000"], ["5", "Dark purple", "#aa00aa"],
  ["6", "Gold", "#ffaa00"], ["7", "Gray", "#aaaaaa"],
  ["8", "Dark gray", "#555555"], ["9", "Blue", "#5555ff"],
  ["a", "Green", "#55ff55"], ["b", "Aqua", "#55ffff"],
  ["c", "Red", "#ff5555"], ["d", "Light purple", "#ff55ff"],
  ["e", "Yellow", "#ffff55"], ["f", "White", "#ffffff"],
] as const;

type NameStyle = {
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  obfuscated: boolean;
};
type NameCharacter = { text: string; style: NameStyle };
const defaultStyle = (): NameStyle => ({
  color: "",
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  obfuscated: false,
});

function parseName(value: string): NameCharacter[] {
  let style = defaultStyle();
  const characters: NameCharacter[] = [];
  for (let index = 0; index < value.length; index++) {
    const code = value[index + 1]?.toLowerCase();
    if (value[index] === "§" && code && /^[0-9a-fk-or]$/.test(code)) {
      index++;
      if (/^[0-9a-f]$/.test(code)) style = { ...defaultStyle(), color: code };
      else if (code === "r") style = defaultStyle();
      else if (code === "l") style = { ...style, bold: true };
      else if (code === "o") style = { ...style, italic: true };
      else if (code === "n") style = { ...style, underline: true };
      else if (code === "m") style = { ...style, strike: true };
      else if (code === "k") style = { ...style, obfuscated: true };
    } else characters.push({ text: value[index], style });
  }
  return characters;
}

function serializeName(characters: NameCharacter[]): string {
  let previous = JSON.stringify(defaultStyle());
  let result = "";
  for (const { text, style } of characters) {
    const current = JSON.stringify(style);
    if (current !== previous) {
      result += "§r" +
        (style.color ? `§${style.color}` : "") +
        (style.obfuscated ? "§k" : "") +
        (style.bold ? "§l" : "") +
        (style.strike ? "§m" : "") +
        (style.underline ? "§n" : "") +
        (style.italic ? "§o" : "");
      previous = current;
    }
    result += text;
  }
  return result;
}

function editName(characters: NameCharacter[], nextText: string): NameCharacter[] {
  const previous = characters.map((character) => character.text).join("");
  let start = 0;
  while (start < previous.length && start < nextText.length && previous[start] === nextText[start]) start++;
  let end = 0;
  while (end < previous.length - start && end < nextText.length - start && previous[previous.length - 1 - end] === nextText[nextText.length - 1 - end]) end++;
  const style = characters[start - 1]?.style ?? characters[start]?.style ?? defaultStyle();
  const inserted = nextText.slice(start, nextText.length - end).split("").map((text) => ({ text, style }));
  return [...characters.slice(0, start), ...inserted, ...characters.slice(previous.length - end)];
}

export default function WorldName({ value, onNext }: {
  value: string;
  onNext: (value: string) => void;
}) {
  const [characters, setCharacters] = useState(() => parseName(value));
  const [selection, setSelection] = useState<[number, number]>([0, 0]);
  const [recentNames] = useState(readRecentWorldNames);
  const [recentsOpen, setRecentsOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const display = useRef<HTMLDivElement>(null);
  const text = characters.map((character) => character.text).join("");
  const runs: NameCharacter[] = [];
  for (const character of characters) {
    const last = runs[runs.length - 1];
    const a = last?.style;
    const b = character.style;
    if (a && a.color === b.color && a.bold === b.bold && a.italic === b.italic &&
      a.underline === b.underline && a.strike === b.strike && a.obfuscated === b.obfuscated)
      last.text += character.text;
    else runs.push({ ...character });
  }

  function update(next: NameCharacter[]) {
    setCharacters(next);
  }
  function rememberSelection() {
    if (input.current) setSelection([input.current.selectionStart ?? 0, input.current.selectionEnd ?? 0]);
  }
  function applyFormat(change: Partial<NameStyle>) {
    const [start, end] = selection;
    if (start === end) return;
    update(characters.map((character, index) => index >= start && index < end
      ? { ...character, style: { ...character.style, ...change } }
      : character));
    input.current?.focus();
    input.current?.setSelectionRange(start, end);
  }
  function toggleFormat(key: "bold" | "italic" | "underline") {
    const [start, end] = selection;
    const enabled = !characters.slice(start, end).every((character) => character.style[key]);
    applyFormat({ [key]: enabled });
  }

  return (
    <FormStep title="World name" onNext={() => onNext(serializeName(characters))}>
      <div onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setSelection([0, 0]);
      }}>
        <div className="packager__name-editor">
          <div className="packager__name-display" ref={display} aria-hidden="true">
            <span>{runs.map((character, index) => {
              const color = nameColors.find(([code]) => code === character.style.color)?.[2];
              return <span key={index} style={{
                color,
                textShadow: character.style.bold ? "1px 0 currentColor" : undefined,
                fontStyle: character.style.italic ? "italic" : undefined,
                textDecoration: [character.style.underline && "underline", character.style.strike && "line-through"].filter(Boolean).join(" ") || undefined,
              }}>{character.text}</span>;
            })}</span>
          </div>
          <input
            ref={input}
            className="ui-input packager__name-input"
            aria-label="World name"
            value={text}
            onChange={(event) => {
              update(editName(characters, event.target.value));
              const caret = event.target.selectionStart ?? 0;
              setSelection([caret, event.target.selectionEnd ?? caret]);
            }}
            onSelect={rememberSelection}
            onScroll={(event) => { if (display.current) display.current.scrollLeft = event.currentTarget.scrollLeft; }}
            onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); onNext(serializeName(characters)); } }}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <div className="packager__name-toolbar" role="group" aria-label="World name formatting" onKeyDown={(event) => {
          if (event.key === "Escape") setRecentsOpen(false);
        }} onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setRecentsOpen(false);
        }}>
          <div className="packager__name-toolbar-row">
            <div className="packager__name-recents">
              <button type="button" className="packager__name-effect packager__name-recents-button" aria-label="Recent world names" aria-expanded={recentsOpen} aria-controls="packager-recent-names" onClick={() => setRecentsOpen(!recentsOpen)}>
                <img src={storageUrl} alt="" />
              </button>
              {recentsOpen && (
                <div id="packager-recent-names" className="packager__name-recents-menu">
                  {recentNames.length ? recentNames.map((name, index) => (
                    <button key={`${name}-${index}`} type="button" onClick={() => {
                      setCharacters(parseName(name));
                      setSelection([0, 0]);
                      setRecentsOpen(false);
                      input.current?.focus();
                    }}>
                      {parseName(name).map((character, characterIndex) => (
                        <span key={characterIndex} style={{
                          color: nameColors.find(([code]) => code === character.style.color)?.[2],
                          fontWeight: character.style.bold ? "bold" : undefined,
                          fontStyle: character.style.italic ? "italic" : undefined,
                          textDecoration: character.style.underline ? "underline" : undefined,
                        }}>{character.text}</span>
                      ))}
                    </button>
                  )) : <span className="packager__name-recents-empty">No recent names</span>}
                </div>
              )}
            </div>
            {([['bold', 'B', 'Bold'], ['italic', 'I', 'Italic'], ['underline', 'U', 'Underline']] as const).map(([key, letter, label]) => (
              <button key={key} type="button" className={`packager__name-effect packager__name-effect--${key}`} aria-label={label} title={label} disabled={selection[0] === selection[1]} onMouseDown={(event) => event.preventDefault()} onClick={() => toggleFormat(key)}>{letter}</button>
            ))}
            {nameColors.slice(0, 6).map(([code, label, color]) => (
              <button key={code} type="button" className="packager__name-color" style={{ backgroundColor: color }} aria-label={label} title={label} disabled={selection[0] === selection[1]} onMouseDown={(event) => event.preventDefault()} onClick={() => applyFormat({ color: code })} />
            ))}
          </div>
          <div className="packager__name-toolbar-row">
            {nameColors.slice(6).map(([code, label, color]) => (
              <button key={code} type="button" className="packager__name-color" style={{ backgroundColor: color }} aria-label={label} title={label} disabled={selection[0] === selection[1]} onMouseDown={(event) => event.preventDefault()} onClick={() => applyFormat({ color: code })} />
            ))}
          </div>
        </div>
      </div>
    </FormStep>
  );
}
