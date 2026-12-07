import { useEffect, useId, useRef, useState } from "react";

type Option = { value: string; label: string };
type Props = { name: string; options: Option[]; placeholder: string; required?: boolean };

export function BrandedSelect({ name, options, placeholder, required = false }: Props) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function moveActive(direction: number) {
    setActive((current) => (current + direction + options.length) % options.length);
  }

  return <div className={`branded-select${open ? " is-open" : ""}`} ref={rootRef}>
    <select className="branded-select-native" name={name} value={value} required={required} tabIndex={-1} aria-hidden="true" onChange={(event) => setValue(event.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
    </select>
    <button type="button" className="branded-select-trigger" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-required={required} aria-label={placeholder} onClick={() => { setOpen((wasOpen) => !wasOpen); setActive(Math.max(0, options.findIndex((option) => option.value === value))); }} onKeyDown={(event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); if (!open) setOpen(true); moveActive(event.key === "ArrowDown" ? 1 : -1); }
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (!open) setOpen(true); else { setValue(options[active]?.value || ""); setOpen(false); } }
    }}>
      <span className={selected ? "has-value" : "is-placeholder"}>{selected?.label || placeholder}</span>
      <svg className="branded-select-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 7 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
    <div className="branded-select-menu" id={listId} role="listbox" aria-hidden={!open}>
      {options.map((option, index) => <button type="button" role="option" aria-selected={value === option.value} className={`branded-select-option${active === index ? " is-active" : ""}`} key={option.value} onMouseEnter={() => setActive(index)} onClick={() => { setValue(option.value); setOpen(false); }}>
        <span>{option.label}</span>{value === option.value && <span className="branded-select-check" aria-hidden="true">✓</span>}
      </button>)}
    </div>
  </div>;
}
