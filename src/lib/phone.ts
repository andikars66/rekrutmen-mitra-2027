export function normalizeWhatsAppPhone(raw: string): string | null {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 8) return null;

  if (digits.startsWith('0062')) {
    digits = `62${digits.slice(4)}`;
  }

  // Strip accidental repeated country code prefix (e.g., "62628..." or "626278...")
  while (digits.startsWith('6262') && digits.length >= 12) {
    digits = digits.slice(2);
  }

  // Strip accidental leading 0 after country code (e.g., "6208...")
  if (digits.startsWith('620') && digits.length >= 11) {
    digits = `62${digits.slice(3)}`;
  }

  // Strip accidental typo digit before 8 (e.g., "62285...", "62685...")
  const typoPrefix = digits.match(/^62[26](8\d{8,11})$/);
  if (typoPrefix) {
    digits = `62${typoPrefix[1]}`;
  }

  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith('8')) {
    digits = `62${digits}`;
  }

  // Restore missing '8' after '62' for Indonesian mobile operator prefixes
  if (
    !digits.startsWith('628') &&
    /^62(1[1-9]|2[1-3]|3[1-38]|5[1-35-9]|7[78]|9[5-9])\d{6,10}$/.test(digits)
  ) {
    digits = `628${digits.slice(2)}`;
  }

  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

export function formatWhatsAppDisplay(
  waPhone: string | null,
  fallbackRaw?: string
): string {
  if (waPhone && waPhone.startsWith('628') && waPhone.length >= 10) {
    const local = waPhone.slice(2);
    const p1 = local.slice(0, 3);
    const p2 = local.slice(3, 7);
    const p3 = local.slice(7);
    return p3 ? `+62 ${p1}-${p2}-${p3}` : `+62 ${p1}-${p2}`;
  }
  const trimmed = String(fallbackRaw || '').trim();
  return trimmed || '-';
}

export function buildWhatsAppUrl(waPhone: string, message: string): string {
  return `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(message)}`;
}
