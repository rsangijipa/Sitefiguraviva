import type { SignupField } from "@/features/operations/domain/signup-fields";

const control =
  "mt-1 block w-full rounded-md border border-border bg-paper p-3 text-base font-normal text-text focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/15";

export default function SignupQuestion({
  field,
  error,
}: {
  field: SignupField;
  error?: string;
}) {
  const name = `q-${field.id}`;
  const title = field.required ? field.label : `${field.label} (opcional)`;
  const help = field.help && (
    <span className="mt-1 block whitespace-pre-wrap text-sm font-normal text-text/75">
      {field.help}
    </span>
  );
  const problem = error && (
    <span role="alert" className="mt-1 block text-sm font-normal text-terra">
      {error}
    </span>
  );

  if (
    field.type === "text" ||
    field.type === "textarea" ||
    field.type === "date"
  )
    return (
      <label className="block text-sm font-bold text-text">
        {title}
        {help}
        {field.type === "textarea" ? (
          <textarea name={name} rows={3} maxLength={2000} className={control} />
        ) : (
          <input
            name={name}
            type={field.type}
            maxLength={2000}
            className={control}
          />
        )}
        {problem}
      </label>
    );

  const type =
    field.type === "multiple"
      ? "checkbox"
      : field.type === "single"
        ? "radio"
        : "checkbox";
  const options = field.type === "notice" ? ["on"] : field.options;
  const row =
    "flex min-h-11 items-start gap-3 py-2 text-sm font-normal text-text";
  const box = "mt-0.5 h-5 w-5 shrink-0 accent-primary";
  return (
    <fieldset className="rounded-md border border-border p-3">
      <legend className="px-1 text-sm font-bold text-text">{title}</legend>
      {help}
      {options.map((option) => (
        <label key={option} className={row}>
          <input type={type} name={name} value={option} className={box} />
          <span>{field.type === "notice" ? "Li e estou ciente" : option}</span>
        </label>
      ))}
      {field.allowOther && field.type !== "notice" && (
        <div className={row}>
          <input
            type={type}
            name={name}
            value="__outro__"
            aria-label="Outro"
            className={box}
          />
          <input
            name={`${name}-outro`}
            aria-label={`Outro: ${field.label}`}
            placeholder="Outro"
            maxLength={300}
            className={control}
          />
        </div>
      )}
      {problem}
    </fieldset>
  );
}
