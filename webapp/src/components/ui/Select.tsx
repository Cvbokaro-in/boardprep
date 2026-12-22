"use client";

import {
  Children,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

/**
 * Drop-in replacement for a native <select>: same props (value, onChange with e.target.value,
 * <option> children), but renders a themed button + listbox instead of the browser's own menu.
 * The menu is portalled to <body> so table/card overflow never clips it.
 */

type Opt = { value: string; label: ReactNode; text: string; disabled: boolean };

type SelectProps = {
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
  name?: string;
  disabled?: boolean;
  required?: boolean;
  title?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function collectOptions(children: ReactNode, out: Opt[] = []): Opt[] {
  Children.forEach(children, (child) => {
    if (!isValidElement<{ children?: ReactNode; value?: string | number; disabled?: boolean }>(child)) return;
    if (child.type === Fragment || child.type === "optgroup") {
      collectOptions(child.props.children, out);
      return;
    }
    if (child.type !== "option") return;
    const text = textOf(child.props.children);
    out.push({
      value: child.props.value != null ? String(child.props.value) : text,
      label: child.props.children,
      text,
      disabled: Boolean(child.props.disabled),
    });
  });
  return out;
}

export default function Select({
  value,
  defaultValue,
  onChange,
  children,
  className,
  style,
  id,
  name,
  disabled,
  title,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: SelectProps) {
  const options = collectOptions(children);
  const controlled = value !== undefined;
  const [inner, setInner] = useState(() =>
    defaultValue != null ? String(defaultValue) : options[0]?.value ?? "",
  );
  const current = controlled ? String(value) : inner;
  const selected = options.find((o) => o.value === current) ?? (controlled ? undefined : options[0]);

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; up: boolean; maxH: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ buf: "", t: 0 });
  const listId = useId();

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const gap = 6;
    const below = window.innerHeight - r.bottom - gap - 8;
    const above = r.top - gap - 8;
    const up = below < 180 && above > below;
    setPos({
      top: up ? r.top - gap : r.bottom + gap,
      left: r.left,
      width: r.width,
      up,
      maxH: Math.max(120, Math.min(300, up ? above : below)),
    });
  }, []);

  const openMenu = () => {
    if (disabled || options.length === 0) return;
    place();
    const idx = options.findIndex((o) => o.value === selected?.value);
    setActive(idx >= 0 ? idx : options.findIndex((o) => !o.disabled));
    setOpen(true);
  };

  const close = (focus = true) => {
    setOpen(false);
    if (focus) triggerRef.current?.focus();
  };

  const choose = (opt: Opt) => {
    if (opt.disabled) return;
    close();
    if (opt.value === current) return;
    if (!controlled) setInner(opt.value);
    const target = { value: opt.value, name: name ?? "", id: id ?? "" };
    onChange?.({ target, currentTarget: target } as unknown as ChangeEvent<HTMLSelectElement>);
  };

  useLayoutEffect(() => {
    if (!open) return;
    // While scrolling, move the menu directly instead of rendering again for every scroll event.
    let frame = 0;
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = triggerRef.current?.getBoundingClientRect();
        const menu = menuRef.current;
        if (!r || !menu) return;
        menu.style.left = `${r.left}px`;
        if (menu.classList.contains("is-up")) menu.style.bottom = `${window.innerHeight - r.top + 6}px`;
        else menu.style.top = `${r.bottom + 6}px`;
      });
    };
    const onMove = () => place();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", follow, true);
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      window.removeEventListener("resize", onMove);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", follow, true);
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, [open, place]);

  // keep the highlighted option in view
  useEffect(() => {
    if (!open || active < 0) return;
    menuRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const step = (from: number, dir: 1 | -1) => {
    let i = from;
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length;
      if (!options[i].disabled) return i;
    }
    return from;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const k = e.key;
    if (!open) {
      if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || k === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (k === "Escape" || k === "Tab") {
      if (k === "Escape") e.preventDefault();
      close(k === "Escape");
    } else if (k === "ArrowDown") {
      e.preventDefault();
      setActive((a) => step(a, 1));
    } else if (k === "ArrowUp") {
      e.preventDefault();
      setActive((a) => step(a, -1));
    } else if (k === "Home") {
      e.preventDefault();
      setActive(step(-1, 1));
    } else if (k === "End") {
      e.preventDefault();
      setActive(step(0, -1));
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      if (options[active]) choose(options[active]);
    } else if (k.length === 1) {
      const ta = typeahead.current;
      const now = Date.now();
      ta.buf = now - ta.t > 600 ? k.toLowerCase() : ta.buf + k.toLowerCase();
      ta.t = now;
      const hit = options.findIndex((o) => !o.disabled && o.text.toLowerCase().startsWith(ta.buf));
      if (hit >= 0) setActive(hit);
    }
  };

  const menu =
    open && pos
      ? createPortal(
          <ul
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            className={`cselect-menu${pos.up ? " is-up" : ""}`}
            style={{
              top: pos.up ? undefined : pos.top,
              bottom: pos.up ? window.innerHeight - pos.top : undefined,
              left: pos.left,
              minWidth: pos.width,
              maxHeight: pos.maxH,
            }}
          >
            {options.map((o, i) => {
              const isSel = o.value === selected?.value;
              return (
                <li
                  key={`${o.value}-${i}`}
                  data-idx={i}
                  role="option"
                  aria-selected={isSel}
                  aria-disabled={o.disabled || undefined}
                  className={`cselect-opt${i === active ? " is-active" : ""}${isSel ? " is-selected" : ""}`}
                  onPointerEnter={() => !o.disabled && setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o)}
                >
                  <span className="cselect-opt-label">{o.label}</span>
                  {isSel && (
                    <svg className="cselect-check" viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </li>
              );
            })}
          </ul>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        title={title}
        disabled={disabled}
        className={`cselect ${className ?? ""}${open ? " is-open" : ""}`}
        style={style}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKeyDown}
      >
        <span className="cselect-value">{selected ? selected.label : " "}</span>
        <svg className="cselect-chevron" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {menu}
      {name && <input type="hidden" name={name} value={selected?.value ?? ""} />}
    </>
  );
}
