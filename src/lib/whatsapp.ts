/**
 * Converte um telefone digitado livremente no formato aceito pelo wa.me.
 *
 * O DDI 55 não pode ser deduzido pelo começo do número: 55 também é um DDD
 * (Santa Maria, RS). O que decide é o tamanho: 10 ou 11 dígitos são um número
 * nacional com DDD; 12 ou 13 começando por 55 já trazem o código do país.
 */
export function toWhatsAppNumber(phone?: string | null): string | null {
  if (!phone) return null;
  const international = phone.trim().startsWith("+");
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  if (international)
    return digits.length >= 8 && digits.length <= 15 ? digits : null;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55"))
    return digits;
  return null;
}

export function whatsAppUrl(
  phone: string | null | undefined,
  text: string,
): string | null {
  const number = toWhatsAppNumber(phone);
  return number
    ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
    : null;
}

/** "5569999998888" -> "(69) 99999-8888"; números de outros países ficam com +. */
export function formatPhone(phone?: string | null): string {
  const number = toWhatsAppNumber(phone);
  if (!number) return phone?.trim() || "";
  const national = number.startsWith("55") ? number.slice(2) : "";
  if (national.length !== 10 && national.length !== 11) return `+${number}`;
  const split = national.length - 4;
  return `(${national.slice(0, 2)}) ${national.slice(2, split)}-${national.slice(split)}`;
}
