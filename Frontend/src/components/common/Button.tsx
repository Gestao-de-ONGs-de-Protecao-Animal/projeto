import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/utils/cn";
import { Spinner } from "./Feedback";

/** Variantes da identidade visual: clay (principal), butter, ink, whatsapp… */
export const buttonVariants = cva(
  "inline-flex cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap font-bold transition-[transform,background-color,box-shadow] disabled:pointer-events-none disabled:opacity-55 [&_svg]:pointer-events-none [&_svg]:size-[1.1em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        clay: "rounded-xl bg-primary text-primary-foreground shadow-clay hover:-translate-y-0.5 active:translate-y-1 active:shadow-none",
        butter:
          "rounded-full bg-secondary text-secondary-foreground shadow-butter hover:-translate-y-0.5 active:translate-y-1 active:shadow-none",
        ink: "rounded-xl bg-foreground text-background shadow-ink hover:-translate-y-0.5 active:translate-y-1 active:shadow-none",
        whatsapp:
          "rounded-xl bg-whatsapp text-white shadow-whatsapp hover:-translate-y-0.5 active:translate-y-1 active:shadow-none",
        soft: "rounded-xl bg-card text-foreground shadow-card hover:-translate-y-0.5",
        outline: "rounded-xl border-2 border-border bg-card text-foreground hover:bg-background",
        ghost: "rounded-xl text-foreground hover:bg-foreground/5",
        danger: "rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90",
        link: "rounded-md text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-3 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-12 px-7 text-base",
        icon: "size-11 text-base",
        iconSm: "size-9 text-sm",
      },
    },
    defaultVariants: { variant: "clay", size: "md" },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  loading,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
