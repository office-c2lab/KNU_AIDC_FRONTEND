import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';

let nextId = 0;
const createLine = value => ({ id: nextId++, value });

// A list edited one line at a time. Every line is an input with the same name, so the form
// reads them with FormData.getAll. One line always stays, so an emptied list is still sent.
export default function ScenarioLineFields({ name, label, items = [], numbered, placeholder }) {
  const [lines, setLines] = useState(() => (items.length ? items : ['']).map(createLine));
  const listRef = useRef(null);
  const focusIndex = useRef(null);

  useEffect(() => {
    if (focusIndex.current === null) return;
    listRef.current.querySelectorAll('input')[focusIndex.current]?.focus();
    focusIndex.current = null;
  }, [lines]);

  function change(index, value) {
    setLines(lines.map((line, at) => (at === index ? { ...line, value } : line)));
  }

  function addAfter(index) {
    focusIndex.current = index + 1;
    setLines(lines.toSpliced(index + 1, 0, createLine('')));
  }

  function remove(index) {
    focusIndex.current = Math.max(0, index - 1);
    setLines(lines.length > 1 ? lines.toSpliced(index, 1) : [createLine('')]);
  }

  function onKeyDown(event, index) {
    // Enter that only finishes composing a Hangul syllable must not add a line.
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (lines[index].value.trim()) addAfter(index);
    } else if (event.key === 'Backspace' && !lines[index].value && lines.length > 1) {
      event.preventDefault();
      remove(index);
    }
  }

  // Several pasted lines become one item each.
  function onPaste(event, index) {
    const pasted = event.clipboardData
      .getData('text')
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);
    if (pasted.length < 2) return;
    event.preventDefault();
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    const first = value.slice(0, selectionStart) + pasted[0];
    const last = pasted.at(-1) + value.slice(selectionEnd);
    focusIndex.current = index + pasted.length - 1;
    setLines(
      lines.toSpliced(
        index,
        1,
        { ...lines[index], value: first },
        ...[...pasted.slice(1, -1), last].map(createLine)
      )
    );
  }

  return (
    <div className="admin-scenario-lines" role="group" aria-label={label}>
      <div ref={listRef}>
        {lines.map((line, index) => (
          <div className="admin-scenario-line" key={line.id}>
            <span data-numbered={numbered || undefined} aria-hidden="true">
              {numbered && index + 1}
            </span>
            <input
              className="admin-scenario-inline-field"
              name={name}
              value={line.value}
              maxLength={300}
              autoComplete="off"
              aria-label={`${label} ${index + 1}`}
              placeholder={placeholder}
              onChange={event => change(index, event.target.value)}
              onKeyDown={event => onKeyDown(event, index)}
              onPaste={event => onPaste(event, index)}
            />
            <button
              type="button"
              className="admin-scenario-line-remove"
              aria-label={`${label} ${index + 1} 삭제`}
              title="삭제"
              disabled={lines.length === 1 && !line.value}
              onClick={() => remove(index)}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="admin-scenario-line-add"
        aria-label={`${label} 추가`}
        onClick={() => addAfter(lines.length - 1)}
      >
        <Plus size={15} aria-hidden="true" />
        추가
      </button>
    </div>
  );
}
