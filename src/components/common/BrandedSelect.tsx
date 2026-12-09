import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type BrandedSelectOption = { value: string; label: string };
type Props = {
  name?: string;
  options: BrandedSelectOption[];
  placeholder: string;
  required?: boolean;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
  invalid?: boolean;
  describedBy?: string;
};

/** Shared DMC dropdown: supports both native form-owned and controlled React usage. */
export function BrandedSelect({
  name, options, placeholder, required = false, value: controlledValue,
  defaultValue = "", onChange, disabled = false, id, ariaLabel, className = "", invalid = false, describedBy,
}: Props) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const generatedId = useId();
  const triggerId = id || generatedId;
  const isControlled = controlledValue !== undefined;
  const value = isControlled ? controlledValue : uncontrolledValue;
  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  function commitValue(nextValue: string) {
    if (!isControlled) setUncontrolledValue(nextValue);
    onChange?.(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function openMenu() {
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }

  function moveActive(direction: number) {
    if (!options.length) return;
    setActive((index) => (index + direction + options.length) % options.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) openMenu();
      else moveActive(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (!open) setOpen(true);
      setActive(event.key === "Home" ? 0 : Math.max(0, options.length - 1));
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) openMenu();
      else if (options[active]) commitValue(options[active].value);
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "Tab") setOpen(false);
  }

  return <div className={`branded-select${open ? " is-open" : ""}${disabled ? " is-disabled" : ""}${invalid ? " is-invalid" : ""}${className ? " " + className : ""}`} ref={rootRef}>
    <select className="branded-select-native" name={name} value={value} required={required} disabled={disabled} tabIndex={-1} aria-hidden="true" onChange={(event) => commitValue(event.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
    </select>
    <button
      ref={triggerRef}
      id={triggerId}
      type="button"
      className="branded-select-trigger"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={listId}
      aria-activedescendant={open && options[active] ? `${listId}-option-${active}` : undefined}
      aria-required={required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      aria-label={ariaLabel || placeholder}
      disabled={disabled}
      onClick={() => open ? setOpen(false) : openMenu()}
      onKeyDown={handleKeyDown}
    >
      <span className={selected ? "has-value" : "is-placeholder"}>{selected?.label || placeholder}</span>
      <svg className="branded-select-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 7 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
    <div className="branded-select-menu" data-lenis-prevent id={listId} role="listbox" aria-hidden={!open} aria-label={ariaLabel || placeholder}>
      {options.map((option, index) => <button
        id={`${listId}-option-${index}`}
        type="button"
        role="option"
        tabIndex={-1}
        aria-selected={value === option.value}
        className={`branded-select-option${active === index ? " is-active" : ""}`}
        key={option.value}
        onMouseEnter={() => setActive(index)}
        onClick={() => commitValue(option.value)}
      >
        <span>{option.label}</span>{value === option.value && <span className="branded-select-check" aria-hidden="true">✓</span>}
      </button>)}
    </div>
  </div>;
}
