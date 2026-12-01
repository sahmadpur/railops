"use client";

import { useRef } from "react";

import { toLocalInputValue } from "@/lib/format";

type Props = {
  name: string;
  /** `YYYY-MM-DDTHH:mm`, the same value a `datetime-local` input takes. */
  defaultValue?: string;
  required?: boolean;
  disabled?: boolean;
  /** Fill in the current date and time when an empty box is focused. */
  stampOnFocus?: boolean;
  className?: string;
};

const TIME_PATTERN = "([01][0-9]|2[0-3]):[0-5][0-9]";
const TIME_RE = new RegExp(`^${TIME_PATTERN}$`);

/** "930" -> "09:30", "1430" -> "14:30", "9:5" -> "09:05"; anything else is left as typed. */
function normaliseTime(raw: string): string {
  const value = raw.trim();
  const colon = /^(\d{1,2}):(\d{1,2})$/.exec(value);
  if (colon) return `${colon[1].padStart(2, "0")}:${colon[2].padStart(2, "0")}`;
  if (/^\d{3,4}$/.test(value)) {
    const padded = value.padStart(4, "0");
    return `${padded.slice(0, 2)}:${padded.slice(2)}`;
  }
  return value;
}

/**
 * A date box plus a 24-hour hh:mm box, submitted under `name` as one `datetime-local`-style value.
 * The native `datetime-local` picker follows the operating system's clock setting and shows AM/PM
 * on 12-hour machines; the journal always reads 24-hour time, so the time half is a plain text box.
 */
export default function DateTimeInput({ name, defaultValue = "", required, disabled, stampOnFocus, className }: Props) {
  const [defaultDate = "", defaultTime = ""] = defaultValue.split("T");
  const dateRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);

  const sync = () => {
    const date = dateRef.current;
    const time = timeRef.current;
    const hidden = hiddenRef.current;
    if (!date || !time || !hidden) return;
    // A date with no time (or the reverse) would silently drop the entry; make the half that is missing required.
    time.required = Boolean(required || date.value);
    date.required = Boolean(required || time.value);
    hidden.value = date.value && TIME_RE.test(time.value) ? `${date.value}T${time.value}` : "";
  };

  const stamp = () => {
    if (!stampOnFocus) return;
    const date = dateRef.current;
    const time = timeRef.current;
    if (!date || !time || date.value || time.value) return;
    const [d, t] = toLocalInputValue(new Date()).split("T");
    date.value = d;
    time.value = t;
    sync();
  };

  return (
    <span className={`inline-flex items-center gap-1 ${className ?? ""}`}>
      <input
        ref={dateRef}
        type="date"
        defaultValue={defaultDate}
        required={required || Boolean(defaultTime)}
        disabled={disabled}
        onFocus={stamp}
        onInput={sync}
        className="field w-auto"
      />
      <input
        ref={timeRef}
        type="text"
        defaultValue={defaultTime}
        required={required || Boolean(defaultDate)}
        disabled={disabled}
        onFocus={stamp}
        onInput={sync}
        onBlur={(event) => {
          event.target.value = normaliseTime(event.target.value);
          sync();
        }}
        inputMode="numeric"
        autoComplete="off"
        placeholder="00:00"
        pattern={TIME_PATTERN}
        maxLength={5}
        title="hh:mm (00:00–23:59)"
        className="field w-[70px] tabular-nums"
      />
      <input ref={hiddenRef} type="hidden" name={name} defaultValue={defaultValue} disabled={disabled} />
    </span>
  );
}
