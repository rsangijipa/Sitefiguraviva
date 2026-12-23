/**
 * O campo de duração é texto livre. Só o número ("5") não diz nada a quem lê,
 * e adivinhar a unidade seria inventar informação: nesse caso, não exibe.
 */
export function formatDurationLabel(value?: string | null): string {
  const label = value?.trim() ?? "";
  return /^\d+([.,]\d+)?$/.test(label) ? "" : label;
}
