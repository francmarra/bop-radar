import { useEffect, useId, useRef, useState } from "react";
import type { CarSummaryDto } from "../api/client";
import { useCarSearch } from "../api/queries";
import { useDebounced } from "../hooks/useDebounced";
import { classLabel } from "../lib/site";
import { useLang } from "../state/lang";
import { CarImg } from "./CarImg";
import "./CarPicker.css";

const MAX_CARS = 4;

type Props = {
  selected: { id: string; label: string }[];
  onAdd(car: CarSummaryDto): void;
  onRemove(id: string): void;
};

export function CarPicker({ selected, onAdd, onRemove }: Props) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [moved, setMoved] = useState(-1); // where the arrow keys went; -1 = not used yet
  const debounced = useDebounced(text, 250);
  const search = useCarSearch(debounced);
  const base = useId();
  const full = selected.length >= MAX_CARS;
  const chips = useRef<HTMLUListElement>(null);
  const refocus = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const refocusInput = useRef(false);
  // After removing a chip its button disappears; put focus back on the (re-enabled) input.
  useEffect(() => {
    if (!refocusInput.current) return;
    refocusInput.current = false;
    input.current?.focus();
  }, [selected.length]);
  // A disabled input drops focus to body; hand it to the last chip button instead.
  useEffect(() => {
    if (!refocus.current || !full) return;
    refocus.current = false;
    chips.current?.querySelector<HTMLButtonElement>("li:last-child button")?.focus();
  }, [full]);
  // Only show results for the text currently in the debounce window, never an older query's.
  const results = text === debounced ? (search.data ?? []) : [];
  const expanded = open && results.length > 0;
  // Like the site's search, Enter takes the first result (that can still be added) without pressing an arrow.
  const active = moved >= 0 ? moved : results.findIndex((r) => !selected.some((s) => s.id === r.id));
  const nothing = open && text.trim().length >= 2 && text === debounced && search.isSuccess && results.length === 0;
  const optionId = (i: number) => `${base}-opt-${i}`;

  function choose(car: CarSummaryDto) {
    if (selected.some((s) => s.id === car.id)) return;
    refocus.current = selected.length + 1 >= MAX_CARS;
    onAdd(car);
    setText("");
    setOpen(false);
    setMoved(-1);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!expanded) {
        if (e.key === "ArrowDown" && results.length > 0) {
          e.preventDefault();
          setOpen(true);
        }
        return;
      }
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setMoved((Math.max(active, 0) + (active < 0 ? 0 : step) + results.length) % results.length);
    } else if (e.key === "Enter" && expanded && active >= 0) {
      e.preventDefault();
      choose(results[active]!);
    } else if (e.key === "Escape") {
      setOpen(false);
      setMoved(-1);
    }
  }

  return (
    <div className="car-picker">
      {selected.length > 0 && (
        <ul className="chips" ref={chips}>
          {selected.map((s) => (
            <li key={s.id}>
              {s.label}
              <button
                type="button"
                aria-label={t.remove(s.label)}
                onClick={() => {
                  refocusInput.current = true;
                  onRemove(s.id);
                }}
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <label htmlFor={`${base}-input`}>{t.search}</label>
      <div className="search">
        <input
          id={`${base}-input`}
          ref={input}
          role="combobox"
          aria-expanded={expanded}
          aria-controls={`${base}-list`}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          disabled={full}
          placeholder={full ? undefined : t.searchPh}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setMoved(-1);
          }}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
        />
        {expanded && (
          <ul id={`${base}-list`} className="suggest" role="listbox" aria-label={t.results}>
            {results.map((car, i) => (
              <li
                key={car.id}
                id={optionId(i)}
                ref={i === moved ? (li) => li?.scrollIntoView?.({ block: "nearest" }) : undefined}
                role="option"
                aria-label={`${car.name} · ${car.maker} · ${classLabel(car.group)}`}
                aria-selected={i === active}
                aria-disabled={selected.some((s) => s.id === car.id) || undefined}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(car)}
              >
                <CarImg id={car.id} />
                <span><b>{car.name}</b> <span className="muted">{car.maker} · {classLabel(car.group)}</span></span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="muted small" role="status">{full ? t.max : nothing ? t.noResults(text.trim()) : ""}</p>
    </div>
  );
}
