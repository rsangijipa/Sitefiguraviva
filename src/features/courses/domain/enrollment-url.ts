/** Link externo de inscrição (ex.: Google Forms) de um curso, se for https. */
export function readEnrollmentUrl(details: unknown): string | undefined {
  if (!details || typeof details !== "object") return undefined;
  const value = (details as Record<string, unknown>).enrollmentUrl;
  if (typeof value !== "string" || !value.trim() || value.length > 500)
    return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}
