import { existsSync, readFileSync } from "node:fs";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import {
  getContractSigningSummary,
  resolveContractSigningAccess,
  type ContractAccessContext,
  type ContractSigningSummary,
} from "./contract-signing.service";

const CANDIDATE_TTF_PATHS = [
  "/System/Library/Fonts/Supplemental/Arial.ttf",
  "/System/Library/Fonts/Supplemental/Tahoma.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
];

function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^\x20-\x7E]/g, " ");
}

function formatMoneyVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString("en-US")} VND`;
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function loadUnicodeFontBytes(): Uint8Array | null {
  for (const fontPath of CANDIDATE_TTF_PATHS) {
    try {
      if (existsSync(/*turbopackIgnore: true*/ fontPath)) {
        return new Uint8Array(readFileSync(/*turbopackIgnore: true*/ fontPath));
      }
    } catch {
      // try next path
    }
  }
  return null;
}

function dataUrlToBytes(dataUrl: string): Uint8Array | null {
  const match = dataUrl.match(/^data:image\/png;base64,(.+)$/);
  if (!match) return null;
  try {
    return Uint8Array.from(Buffer.from(match[1], "base64"));
  } catch {
    return null;
  }
}

export async function buildSignedContractPdfBytes(
  ctx: ContractAccessContext,
  summary: ContractSigningSummary,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const fontBytes = loadUnicodeFontBytes();
  let regularFont: PDFFont;
  let unicodeSupported = false;

  if (fontBytes) {
    try {
      regularFont = await pdfDoc.embedFont(fontBytes);
      unicodeSupported = true;
    } catch {
      regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
    }
  } else {
    regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  }

  const boldFont = unicodeSupported
    ? regularFont
    : await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const safeText = (value: string) =>
    unicodeSupported ? value : stripVietnameseDiacritics(value);

  const pageWidth = 595.28; // A4 pt
  const pageHeight = 841.89;
  const margin = 46;
  const maxWidth = pageWidth - margin * 2;

  // ── Page 1: Rental Contract Content ──────────────────────────────────────
  const page1: PDFPage = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const drawCentered = (page: PDFPage, text: string, size: number, bold = false, color = rgb(0.1, 0.12, 0.16)) => {
    const f = bold ? boldFont : regularFont;
    const clean = safeText(text);
    const width = f.widthOfTextAtSize(clean, size);
    page.drawText(clean, { x: Math.max(margin, (pageWidth - width) / 2), y, size, font: f, color });
    y -= size + 6;
  };

  const drawParagraph = (page: PDFPage, text: string, size = 10.5, bold = false, color = rgb(0.15, 0.18, 0.22)) => {
    const f = bold ? boldFont : regularFont;
    const lines = wrapText(safeText(text), f, size, maxWidth);
    for (const line of lines) {
      if (y < margin + 30) break;
      page.drawText(line, { x: margin, y, size, font: f, color });
      y -= size + 4.5;
    }
  };

  drawCentered(page1, "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", 12, true);
  drawCentered(page1, "Độc lập - Tự do - Hạnh phúc", 11, false);
  y -= 8;
  drawCentered(page1, "HỢP ĐỒNG THUÊ PHÒNG TRỌ ĐIỆN TỬ", 15, true, rgb(0.08, 0.25, 0.58));
  drawCentered(
    page1,
    `Mã HĐ: ${ctx.contract.id.slice(0, 8).toUpperCase()} • Phiên bản v${summary.contractVersion}`,
    9.5,
    false,
    rgb(0.4, 0.45, 0.52),
  );
  y -= 10;

  drawParagraph(page1, "1. BÊN CHO THUÊ (BÊN A):", 11, true);
  drawParagraph(
    page1,
    `Họ và tên / Đại diện: ${ctx.landlord?.fullName || "Chủ nhà / Ban quản lý"} | SĐT: ${ctx.landlord?.phone || "Chưa cập nhật"} | Email: ${ctx.landlord?.email || "—"}`,
  );
  drawParagraph(
    page1,
    `Cơ sở cho thuê: ${ctx.contract.propertyName} — Địa chỉ: ${ctx.contract.propertyAddress || "Theo hồ sơ cơ sở"}`,
  );
  y -= 6;

  drawParagraph(page1, "2. BÊN THUÊ PHÒNG (BÊN B):", 11, true);
  if (ctx.tenants.length === 0) {
    drawParagraph(page1, "Chưa gán thông tin người thuê chính thức.");
  } else {
    for (const t of ctx.tenants) {
      drawParagraph(
        page1,
        `• ${t.fullName} | SĐT: ${t.phone || "—"} | CCCD/Định danh: ${t.citizenId || "Đã lưu hồ sơ"}`,
      );
    }
  }
  y -= 6;

  drawParagraph(page1, "3. NỘI DUNG & GIÁ TRỊ HỢP ĐỒNG:", 11, true);
  drawParagraph(page1, `• Phòng thuê: Phòng ${ctx.contract.roomNumber} (${ctx.contract.propertyName})`);
  drawParagraph(page1, `• Thời hạn thuê: Từ ngày ${ctx.contract.startDate} đến ${ctx.contract.endDate || "Không xác định thời hạn"}`);
  drawParagraph(page1, `• Giá thuê hàng tháng: ${formatMoneyVnd(ctx.contract.monthlyRentSnapshot)}`);
  drawParagraph(page1, `• Tiền đặt cọc đảm bảo: ${formatMoneyVnd(ctx.contract.depositSnapshot)}`);
  drawParagraph(page1, `• Chu kỳ thanh toán: ${ctx.contract.paymentCycleMonths || 1} tháng / lần`);
  drawParagraph(
    page1,
    `• Trang thiết bị bàn giao: ${ctx.contract.handoverInventory || "Theo biên bản bàn giao hiện trạng phòng"}`,
  );
  y -= 6;

  drawParagraph(page1, "4. CAM KẾT THỰC HIỆN & GIÁ TRỊ PHÁP LÝ:", 11, true);
  drawParagraph(
    page1,
    "Hai bên thống nhất tuân thủ nội quy khu trọ, thanh toán đúng hạn, giữ gìn tài sản chung và thực hiện nghĩa vụ khai báo tạm trú theo quy định pháp luật hiện hành.",
  );
  drawParagraph(
    page1,
    "Hợp đồng này được giao kết bằng phương thức điện tử phù hợp Luật Giao dịch điện tử 2023. Tính toàn vẹn nội dung được đảm bảo bằng hàm băm mật mã SHA-256 và xác thực OTP hai bên tại Trang xác nhận chữ ký kèm theo.",
  );

  // ── Page 2: Dedicated Electronic Signature Confirmation Page ──────────────
  const page2: PDFPage = pdfDoc.addPage([pageWidth, pageHeight]);
  y = pageHeight - margin;

  drawCentered(
    page2,
    "TRANG XÁC NHẬN CHỮ KÝ ĐIỆN TỬ",
    15,
    true,
    rgb(0.08, 0.25, 0.58),
  );
  drawCentered(
    page2,
    "(Signature Verification & SHA-256 Tamper Audit Record)",
    10,
    false,
    rgb(0.4, 0.45, 0.52),
  );
  y -= 10;

  // Integrity Status Banner Box
  const isTampered = summary.integrity.hashMismatch;
  const boxHeight = 96;
  page2.drawRectangle({
    x: margin,
    y: y - boxHeight,
    width: maxWidth,
    height: boxHeight,
    color: isTampered ? rgb(0.99, 0.93, 0.93) : rgb(0.94, 0.98, 0.96),
    borderColor: isTampered ? rgb(0.86, 0.15, 0.15) : rgb(0.09, 0.64, 0.41),
    borderWidth: 1.2,
  });

  let boxY = y - 18;
  const drawInBox = (line: string, bold = false, color = rgb(0.12, 0.15, 0.2)) => {
    const f = bold ? boldFont : regularFont;
    page2.drawText(safeText(line), { x: margin + 12, y: boxY, size: 9.5, font: f, color });
    boxY -= 15;
  };

  drawInBox(
    `Trạng thái toàn vẹn: ${summary.integrity.message}`,
    true,
    isTampered ? rgb(0.75, 0.1, 0.1) : rgb(0.04, 0.47, 0.28),
  );
  drawInBox(`Mã hợp đồng: ${ctx.contract.id} (Phiên bản: v${summary.contractVersion})`);
  drawInBox(`SHA-256 hiện tại: ${summary.integrity.currentHash}`);
  drawInBox(`SHA-256 đã niêm phong khi ký: ${summary.integrity.sealedHash || "Chưa có chữ ký niêm phong"}`);
  drawInBox(`Thời điểm xuất PDF: ${new Date().toISOString()}`);

  y -= boxHeight + 24;

  const renderSignerBlock = async (roleLabel: string, signerRole: "landlord" | "tenant") => {
    const sig = summary.signatures.find(
      (s) => s.signerRole === signerRole && s.contractVersion === summary.contractVersion,
    );
    const blockH = 190;
    page2.drawRectangle({
      x: margin,
      y: y - blockH,
      width: maxWidth,
      height: blockH,
      color: rgb(0.98, 0.985, 0.995),
      borderColor: sig ? rgb(0.22, 0.47, 0.85) : rgb(0.8, 0.84, 0.88),
      borderWidth: 1,
    });

    let sy = y - 18;
    const drawSigText = (txt: string, bold = false, color = rgb(0.12, 0.15, 0.2)) => {
      page2.drawText(safeText(txt), {
        x: margin + 12,
        y: sy,
        size: 9.5,
        font: bold ? boldFont : regularFont,
        color,
      });
      sy -= 15;
    };

    drawSigText(roleLabel, true, rgb(0.08, 0.25, 0.58));
    if (!sig) {
      drawSigText("Trạng thái: Chưa ký điện tử ở phiên bản hiện tại.", false, rgb(0.5, 0.52, 0.56));
    } else {
      drawSigText(`Người ký: ${sig.signerName}`);
      drawSigText(`Kênh OTP xác thực: ${sig.otpChannel.toUpperCase()} (${sig.signerContact}) • Đã xác thực OTP`);
      drawSigText(`Thời gian ký (UTC): ${sig.signedAt}`);
      drawSigText(`Địa chỉ IP: ${sig.ipAddress} • Phiên bản HĐ: v${sig.contractVersion}`);
      drawSigText(`SHA-256 lúc ký: ${sig.contractHash}`);

      const pngBytes = dataUrlToBytes(sig.signatureDataUrl);
      if (pngBytes) {
        try {
          const pngImage = await pdfDoc.embedPng(pngBytes);
          const targetH = 62;
          const aspect = pngImage.width / Math.max(1, pngImage.height);
          const targetW = Math.min(200, targetH * aspect);
          page2.drawImage(pngImage, {
            x: margin + 16,
            y: y - blockH + 14,
            width: targetW,
            height: targetH,
          });
        } catch {
          drawSigText("[Ảnh chữ ký đã được ghi nhận trong hệ thống]");
        }
      }
    }
    y -= blockH + 16;
  };

  await renderSignerBlock("BÊN A — ĐẠI DIỆN BÊN CHO THUÊ (CHỦ NHÀ / QUẢN LÝ)", "landlord");
  await renderSignerBlock("BÊN B — ĐẠI DIỆN BÊN THUÊ PHÒNG (KHÁCH THUÊ)", "tenant");

  return pdfDoc.save();
}

export async function generateContractPdf(
  userId: string,
  role: string,
  contractId: string,
): Promise<{ pdfBytes: Uint8Array; filename: string }> {
  const ctx = await resolveContractSigningAccess(userId, role, contractId);
  const summary = await getContractSigningSummary(userId, role, contractId);
  const pdfBytes = await buildSignedContractPdfBytes(ctx, summary);
  return {
    pdfBytes,
    filename: `Hop_dong_Phong_${ctx.contract.roomNumber}_v${summary.contractVersion}.pdf`,
  };
}
