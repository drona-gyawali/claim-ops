import { jsPDF } from "jspdf";
import type { ClaimDetail } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/formatters";

const ACCENT = [149, 101, 37] as const;
const SLATE = [33, 29, 24] as const;
const MUTED = [116, 106, 91] as const;
const LINE = [230, 221, 208] as const;

function ascii(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/\u2022/g, "-")
    .replace(/\u20AC/g, "EUR");
}

function drawLetterhead(doc: jsPDF, claim: ClaimDetail, title: string) {
  const width = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...ACCENT);
  doc.text("ATHON BEHAVIORAL HEALTH", 56, 58);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text("Revenue Cycle & Appeals", 56, 71);

  doc.setFontSize(8);
  doc.text("Generated via Athon Billing", width - 56, 58, { align: "right" });
  doc.text(title, width - 56, 71, { align: "right" });

  doc.setDrawColor(...ACCENT);
  doc.setLineWidth(1);
  doc.line(56, 80, width - 56, 80);

  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.5);
  doc.line(56, 83, width - 56, 83);
}

export function downloadAppealLetterPdf(claim: ClaimDetail, letter: string) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const maxWidth = width - 112;

  drawLetterhead(doc, claim, "Appeal Letter");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...SLATE);
  doc.text(
    ascii(`Re: Claim ${claim.id.slice(0, 8).toUpperCase()} - ${claim.patientName}`),
    56,
    106,
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(
    ascii(
      `${claim.insurerLabel}  |  Service date ${formatDate(claim.serviceDate)}  |  ${formatCurrency(claim.amountBilled)} billed`,
    ),
    56,
    121,
  );

  doc.setDrawColor(...LINE);
  doc.line(56, 132, width - 56, 132);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...SLATE);
  const lines = doc.splitTextToSize(ascii(letter), maxWidth) as string[];
  let y = 154;
  const lineHeight = 14.5;

  for (const line of lines) {
    if (y > height - 70) {
      doc.addPage();
      y = 66;
    }
    doc.text(line, 56, y);
    y += lineHeight;
  }

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...LINE);
    doc.line(56, height - 50, width - 56, height - 50);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(
      `Athon Billing  |  Appeal packet for claim ${claim.id.slice(0, 8).toUpperCase()}  |  Demo document`,
      56,
      height - 36,
    );
    doc.text(`Page ${page} of ${pageCount}`, width - 56, height - 36, {
      align: "right",
    });
  }

  doc.save(`appeal-letter-${claim.id.slice(0, 8)}.pdf`);
}

export function downloadAppealReceiptPdf(
  claim: ClaimDetail,
  receipt: {
    appealReference: string;
    payerAck: string;
    submittedAt: string;
    payer: string;
  },
) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const width = doc.internal.pageSize.getWidth();

  drawLetterhead(doc, claim, "Submission Receipt");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(...SLATE);
  doc.text("Appeal submission receipt", 56, 116);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...MUTED);
  doc.text(
    ascii(
      `Submitted electronically to ${receipt.payer} Appeals Department via the Athon secure gateway.`,
    ),
    56,
    134,
    { maxWidth: width - 112 },
  );

  const rows: Array<[string, string]> = [
    ["Patient", claim.patientName],
    ["Claim", claim.id.slice(0, 8).toUpperCase()],
    ["Payer", claim.insurerLabel],
    ["Service date", formatDate(claim.serviceDate)],
    ["Amount billed", formatCurrency(claim.amountBilled)],
    ["Appeal reference", receipt.appealReference],
    ["Payer acknowledgement", receipt.payerAck],
    ["Submitted at", receipt.submittedAt],
    ["Deadline", formatDate(claim.appealDeadline)],
    ["Status", "Appeal in progress"],
  ];

  let y = 168;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(56, y - 20, width - 112, 274, 8, 8, "F");
  doc.setDrawColor(...LINE);
  doc.roundedRect(56, y - 20, width - 112, 274, 8, 8, "S");

  for (const [label, value] of rows) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(label, 72, y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...SLATE);
    doc.text(ascii(value), 220, y, { maxWidth: width - 292 });
    y += 25;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(
    "This is a simulated submission receipt generated for the Athon Billing demonstration. No live payer was contacted.",
    56,
    480,
    { maxWidth: width - 112 },
  );

  doc.save(`appeal-receipt-${claim.id.slice(0, 8)}.pdf`);
}
