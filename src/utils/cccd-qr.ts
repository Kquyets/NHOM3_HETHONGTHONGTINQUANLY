export interface ParsedCccdQrData {
  nationalId: string;
  legacyCmnd: string | null;
  fullName: string;
  birthDate: string; // YYYY-MM-DD
  gender: string | null;
  permanentAddress: string;
  issueDate: string | null; // YYYY-MM-DD
}

function parseDdmmyyyyToIso(rawDate: string | undefined): string | null {
  const clean = rawDate?.trim();
  if (!clean || !/^\d{8}$/.test(clean)) return null;
  const day = clean.slice(0, 2);
  const month = clean.slice(2, 4);
  const year = clean.slice(4, 8);
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${year}-${month}-${day}`;
}

/**
 * Parse Vietnamese chip-based CCCD QR payload:
 * Standard format: `CCCD|CMND|HoVaTen|DDMMYYYY|GioiTinh|DiaChiThuongTru|NgayCapDDMMYYYY`
 */
export function parseCccdQrPayload(rawText: string): ParsedCccdQrData | null {
  const trimmed = rawText?.trim();
  if (!trimmed) return null;

  const parts = trimmed.split("|");
  if (parts.length < 6) return null;

  const nationalId = parts[0]?.replace(/\s+/g, "");
  if (!nationalId || !/^\d{9,12}$/.test(nationalId)) return null;

  const legacyCmnd = parts[1]?.trim() || null;
  const fullName = parts[2]?.trim() || "";
  const birthDate = parseDdmmyyyyToIso(parts[3]);
  const gender = parts[4]?.trim() || null;
  const permanentAddress = parts[5]?.trim() || "";
  const issueDate = parseDdmmyyyyToIso(parts[6]);

  if (!fullName || !birthDate || !permanentAddress) {
    return null;
  }

  return {
    nationalId,
    legacyCmnd,
    fullName,
    birthDate,
    gender,
    permanentAddress,
    issueDate,
  };
}
