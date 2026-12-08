import type { SelectHTMLAttributes } from "react";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import { cn } from "@/utils/cn";
import { controlClass } from "./Input";

export interface Option<V extends string = string> {
  value: V;
  label: string;
}

export function Select({
  options,
  placeholder,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { options: Option[]; placeholder?: string }) {
  return (
    <div className={cn("relative", className)}>
      <select className={cn(controlClass, "h-12 cursor-pointer appearance-none pr-10")} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-foreground/50"
      />
    </div>
  );
}

/**
 * Opções em botões grandes (radio) — mais rápido de tocar no celular do que
 * um select, para listas curtas como porte ou espécie.
 */
export function ChoiceGroup<V extends string>({
  name,
  value,
  onChange,
  options,
  invalid,
  describedBy,
  columns,
}: {
  name: string;
  value: V | null | undefined;
  onChange: (value: V) => void;
  options: Option<V>[];
  invalid?: boolean;
  describedBy?: string;
  columns?: number;
}) {
  return (
    <div
      role="radiogroup"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${columns ?? Math.min(options.length, 3)}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <label
            key={option.value}
            className={cn(
              "flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 px-2 py-2 text-center text-sm font-bold transition-colors",
              checked
                ? "border-primary bg-primary text-primary-foreground"
                : "border-transparent bg-input hover:border-primary/40",
              invalid && !checked && "border-destructive/50",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        );
      })}
    </div>
  );
}

export function Switch({
  id,
  checked,
  onChange,
  label,
  description,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl bg-input px-4 py-3"
    >
      <span>
        <span className="block text-sm font-bold">{label}</span>
        {description && <span className="block text-sm text-muted-foreground">{description}</span>}
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-ring",
          checked ? "bg-primary" : "bg-foreground/20",
        )}
      >
        <span
          className={cn(
            "absolute top-1 size-5 rounded-full bg-card shadow transition-[left]",
            checked ? "left-6" : "left-1",
          )}
        />
      </span>
    </label>
  );
}

/** Seleção múltipla de etiquetas com sugestões pré-definidas e opção de digitar outra. */
export function TagPicker({
  id,
  value,
  onChange,
  suggestions,
  max = 12,
}: {
  id: string;
  value: string[];
  onChange: (value: string[]) => void;
  suggestions: string[];
  max?: number;
}) {
  const all = [...suggestions, ...value.filter((tag) => !suggestions.includes(tag))];
  const toggle = (tag: string) =>
    onChange(value.includes(tag) ? value.filter((item) => item !== tag) : [...value, tag].slice(0, max));

  function addCustom(input: HTMLInputElement) {
    const tag = input.value.trim();
    if (tag && !value.includes(tag)) onChange([...value, tag].slice(0, max));
    input.value = "";
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {all.map((tag) => {
          const active = value.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(tag)}
              className={cn(
                "inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 px-3.5 text-sm font-bold transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-transparent bg-input hover:border-primary/40",
              )}
            >
              {active ? <Check className="size-4" aria-hidden /> : null}
              {tag}
              {active && !suggestions.includes(tag) ? <X className="size-3.5" aria-hidden /> : null}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          id={id}
          type="text"
          maxLength={40}
          placeholder="Outra característica…"
          className={cn(controlClass, "h-11 text-sm")}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addCustom(event.currentTarget);
            }
          }}
        />
        <button
          type="button"
          aria-label="Adicionar característica"
          onClick={(event) =>
            addCustom(event.currentTarget.previousElementSibling as HTMLInputElement)
          }
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary font-bold"
        >
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
