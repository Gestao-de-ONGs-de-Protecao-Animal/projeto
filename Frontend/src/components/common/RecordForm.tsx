import type { ReactNode } from "react";
import {
  Controller,
  type FieldErrors,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from "react-hook-form";
import { cn } from "@/utils/cn";
import { Button } from "./Button";
import { describedBy, Field, Input, Textarea } from "./Input";
import { ChoiceGroup, Select, Switch, TagPicker, type Option } from "./Select";

type ControlType =
  | "text"
  | "email"
  | "password"
  | "tel"
  | "url"
  | "number"
  | "date"
  | "textarea"
  | "select"
  | "choice"
  | "switch"
  | "tags";

export interface FieldConfig<T extends FieldValues> {
  name: Path<T>;
  label: string;
  type?: ControlType;
  options?: Option[];
  placeholder?: string;
  hint?: ReactNode;
  required?: boolean;
  /** Ocupa a linha inteira (padrão para textarea, choice, switch e tags). */
  wide?: boolean;
  hidden?: boolean;
  autoComplete?: string;
  inputMode?: "numeric" | "decimal" | "tel" | "email" | "text";
  min?: number;
  max?: number;
  columns?: number;
  suggestions?: string[];
  /** Texto de apoio exibido dentro do switch. */
  description?: string;
  mask?: (value: string) => string;
}

export interface FormSection {
  section: string;
  description?: string;
}

export type FormItem<T extends FieldValues> = FieldConfig<T> | FormSection;

const isSection = <T extends FieldValues>(item: FormItem<T>): item is FormSection => "section" in item;

function errorAt<T extends FieldValues>(errors: FieldErrors<T>, name: string): string | undefined {
  let node: unknown = errors;
  for (const part of name.split(".")) {
    if (!node || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  const message = (node as { message?: unknown } | undefined)?.message;
  return typeof message === "string" ? message : undefined;
}

const WIDE_BY_DEFAULT: ControlType[] = ["textarea", "choice", "switch", "tags"];

/**
 * Formulário declarativo: recebe a instância do `useForm` e a lista de campos
 * (`name`, não `value`/`onChange`) e busca as mensagens no `formState`.
 */
export function RecordForm<T extends FieldValues>({
  form,
  fields,
  onSubmit,
  submitLabel = "Salvar",
  onCancel,
  cancelLabel = "Cancelar",
  isSubmitting,
  before,
  children,
  className,
  idPrefix = "field",
}: {
  form: UseFormReturn<T>;
  fields: FormItem<T>[];
  onSubmit: (values: T) => void;
  submitLabel?: ReactNode;
  onCancel?: () => void;
  cancelLabel?: string;
  isSubmitting?: boolean;
  /** Conteúdo antes dos campos (ex.: seletor de fotos). */
  before?: ReactNode;
  /** Conteúdo depois dos campos, antes dos botões. */
  children?: ReactNode;
  className?: string;
  idPrefix?: string;
}) {
  const { register, control, formState } = form;

  function renderControl(field: FieldConfig<T>, id: string, error?: string) {
    const a11y = describedBy(id, error, field.hint);
    switch (field.type ?? "text") {
      case "textarea":
        return <Textarea {...a11y} placeholder={field.placeholder} {...register(field.name)} />;
      case "select":
        return (
          <Select
            {...a11y}
            options={field.options ?? []}
            placeholder={field.placeholder ?? "Selecione…"}
            {...register(field.name)}
          />
        );
      case "choice":
        return (
          <Controller
            control={control}
            name={field.name}
            render={({ field: controller }) => (
              <ChoiceGroup
                name={id}
                value={controller.value}
                onChange={controller.onChange}
                options={field.options ?? []}
                invalid={Boolean(error)}
                describedBy={a11y["aria-describedby"]}
                columns={field.columns}
              />
            )}
          />
        );
      case "tags":
        return (
          <Controller
            control={control}
            name={field.name}
            render={({ field: controller }) => (
              <TagPicker
                id={id}
                value={(controller.value as string[] | undefined) ?? []}
                onChange={controller.onChange}
                suggestions={field.suggestions ?? []}
              />
            )}
          />
        );
      default:
        const registration = register(field.name);
         return (
          <Input
            {...a11y}
            type={field.type ?? "text"}
            placeholder={field.placeholder}
            autoComplete={field.autoComplete}
            inputMode={field.inputMode}
            min={field.min}
            max={field.max}
            {...registration}
            onChange={(event) => {
              if (field.mask) {
                event.target.value = field.mask(event.target.value);
              }

              registration.onChange(event);
            }}
          />
        );
    }
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      className={cn("grid gap-x-4 gap-y-5 sm:grid-cols-2", className)}
    >
      {before && <div className="sm:col-span-2">{before}</div>}
      {fields.map((item, index) => {
        if (isSection(item)) {
          return (
            <div key={`section-${index}`} className={cn("sm:col-span-2", (index > 0 || before) && "pt-3")}>
              <h2 className="text-lg font-semibold">{item.section}</h2>
              {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
            </div>
          );
        }
        if (item.hidden) return null;
        const id = `${idPrefix}-${item.name.replace(/\./g, "-")}`;
        const error = errorAt(formState.errors, item.name);
        const wide = item.wide ?? WIDE_BY_DEFAULT.includes(item.type ?? "text");
        if (item.type === "switch") {
          return (
            <div key={item.name} className={cn(wide && "sm:col-span-2")}>
              <Controller
                control={control}
                name={item.name}
                render={({ field: controller }) => (
                  <Switch
                    id={id}
                    checked={Boolean(controller.value)}
                    onChange={controller.onChange}
                    label={item.label}
                    description={item.description}
                  />
                )}
              />
              {error && (
                <p role="alert" className="mt-1.5 text-sm font-semibold text-destructive">
                  {error}
                </p>
              )}
            </div>
          );
        }
        return (
          <Field
            key={item.name}
            id={id}
            as={item.type === "choice" ? "fieldset" : "div"}
            label={item.label}
            error={error}
            hint={item.hint}
            required={item.required}
            className={cn(wide && "sm:col-span-2")}
          >
            {renderControl(item, id, error)}
          </Field>
        );
      })}

      {children && <div className="sm:col-span-2">{children}</div>}

      <div className="flex flex-col-reverse gap-3 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="ghost" size="lg" onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
        <Button type="submit" size="lg" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
