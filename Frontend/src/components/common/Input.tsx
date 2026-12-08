import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

export const controlClass =
  "w-full rounded-xl border-2 border-transparent bg-input px-3.5 text-base text-foreground placeholder:text-foreground/40 transition-colors focus:border-primary focus:bg-card focus:outline-none aria-invalid:border-destructive aria-invalid:bg-destructive/5 disabled:opacity-60";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClass, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlClass, "min-h-28 py-3 leading-relaxed", className)} {...props} />;
}

/** Rótulo + controle + mensagem de erro/ajuda, com ids ligados para leitores de tela. */
export function Field({
  id,
  label,
  error,
  hint,
  required,
  children,
  className,
  as = "div",
}: {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
  as?: "div" | "fieldset";
}) {
  const Wrapper = as;
  const Label = as === "fieldset" ? "legend" : "label";
  return (
    <Wrapper className={cn("min-w-0", className)}>
      <Label
        {...(as === "fieldset" ? {} : { htmlFor: id })}
        className="mb-1.5 block text-sm font-bold"
      >
        {label}
        {required && (
          <span className="text-primary" aria-hidden>
            {" "}
            *
          </span>
        )}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-semibold text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </Wrapper>
  );
}

/** Atributos de acessibilidade para ligar o controle ao Field. */
export const describedBy = (id: string, error?: string, hint?: ReactNode) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
});
