import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { Claim } from "@/lib/db/schema";
import { paymentReconciliation } from "@/lib/claims/reconciliation";
import { statusLabel } from "@/lib/formatters";
import type { DenialAnalysis } from "@/lib/validators/ai";
import { daysUntil, todayISO } from "@/lib/insurance/rules";
import {
  getOfficialReferences,
  getPayerIntelligence,
} from "@/lib/insurance/payer-notes";

export interface PdfAnalysisContext {
  analysis: DenialAnalysis;
  model: string;
  cached: boolean;
  usedFallback: boolean;
}

export interface ClaimReportOptions {
  analysis?: PdfAnalysisContext | null;
}

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN = 50;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const LINE_HEIGHT = 14;

const NAVY = rgb(0.13, 0.11, 0.09);
const SLATE = rgb(0.29, 0.26, 0.21);
const RED = rgb(0.44, 0.19, 0.12);
const LIGHT_RULE = rgb(0.9, 0.87, 0.82);

function sanitizeText(value: string): string {
  return value
    .replace(/\u2013|\u2014/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2265/g, ">=")
    .replace(/\u2264/g, "<=")
    .replace(/\u2022/g, "-")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "?");
}

function wrapLine(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string[] {
  const words = sanitizeText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  const pushLongWord = (word: string) => {
    let chunk = "";
    for (const char of word) {
      const candidate = chunk + char;
      if (font.widthOfTextAtSize(candidate, size) > maxWidth && chunk) {
        lines.push(chunk);
        chunk = char;
      } else {
        chunk = candidate;
      }
    }
    if (chunk) current = chunk;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    current = "";
    if (font.widthOfTextAtSize(word, size) > maxWidth) {
      pushLongWord(word);
    } else {
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

class ReportWriter {
  private page: PDFPage;
  private y: number;
  readonly pages: PDFPage[] = [];

  constructor(
    private readonly doc: PDFDocument,
    private readonly regular: PDFFont,
    private readonly bold: PDFFont,
  ) {
    this.page = this.addPage();
    this.y = PAGE_HEIGHT - MARGIN;
  }

  private addPage(): PDFPage {
    const page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.pages.push(page);
    return page;
  }

  private ensureSpace(required = LINE_HEIGHT): void {
    if (this.y - required < MARGIN + 16) {
      this.page = this.addPage();
      this.y = PAGE_HEIGHT - MARGIN;
    }
  }

  title(text: string, subtitle?: string): void {
    this.page.drawText(sanitizeText(text), {
      x: MARGIN,
      y: this.y - 18,
      size: 20,
      font: this.bold,
      color: NAVY,
    });
    this.y -= 30;
    if (subtitle) {
      this.page.drawText(sanitizeText(subtitle), {
        x: MARGIN,
        y: this.y - 8,
        size: 10,
        font: this.regular,
        color: SLATE,
      });
      this.y -= 18;
    }
    this.page.drawLine({
      start: { x: MARGIN, y: this.y },
      end: { x: PAGE_WIDTH - MARGIN, y: this.y },
      thickness: 1.5,
      color: NAVY,
    });
    this.y -= 16;
  }

  sectionHeading(text: string): void {
    this.ensureSpace(28);
    this.y -= 8;
    this.page.drawText(sanitizeText(text.toUpperCase()), {
      x: MARGIN,
      y: this.y,
      size: 10,
      font: this.bold,
      color: NAVY,
    });
    this.y -= 5;
    this.page.drawLine({
      start: { x: MARGIN, y: this.y },
      end: { x: PAGE_WIDTH - MARGIN, y: this.y },
      thickness: 0.7,
      color: LIGHT_RULE,
    });
    this.y -= 13;
  }

  keyValue(label: string, value: string): void {
    const labelWidth = 128;
    const lines = wrapLine(
      value,
      this.regular,
      9.5,
      CONTENT_WIDTH - labelWidth,
    );
    this.ensureSpace(lines.length * LINE_HEIGHT);
    this.page.drawText(sanitizeText(label), {
      x: MARGIN,
      y: this.y,
      size: 9.5,
      font: this.bold,
      color: SLATE,
    });
    lines.forEach((line, index) => {
      this.page.drawText(line, {
        x: MARGIN + labelWidth,
        y: this.y - index * LINE_HEIGHT,
        size: 9.5,
        font: this.regular,
        color: SLATE,
      });
    });
    this.y -= lines.length * LINE_HEIGHT + 2;
  }

  paragraph(
    text: string,
    options: { bold?: boolean; color?: typeof NAVY; size?: number } = {},
  ): void {
    const size = options.size ?? 9.5;
    const font = options.bold ? this.bold : this.regular;
    const color = options.color ?? SLATE;
    const paragraphs = text.split(/\n/);

    for (const paragraph of paragraphs) {
      if (!paragraph.trim()) {
        this.y -= LINE_HEIGHT / 2;
        continue;
      }
      const lines = wrapLine(paragraph, font, size, CONTENT_WIDTH);
      for (const line of lines) {
        this.ensureSpace();
        this.page.drawText(line, {
          x: MARGIN,
          y: this.y,
          size,
          font,
          color,
        });
        this.y -= LINE_HEIGHT;
      }
      this.y -= 3;
    }
  }

  bullet(text: string): void {
    const lines = wrapLine(text, this.regular, 9.5, CONTENT_WIDTH - 14);
    lines.forEach((line, index) => {
      this.ensureSpace();
      if (index === 0) {
        this.page.drawText("-", {
          x: MARGIN,
          y: this.y,
          size: 9.5,
          font: this.regular,
          color: SLATE,
        });
      }
      this.page.drawText(line, {
        x: MARGIN + 14,
        y: this.y,
        size: 9.5,
        font: this.regular,
        color: SLATE,
      });
      this.y -= LINE_HEIGHT;
    });
    this.y -= 2;
  }

  link(label: string, url: string, meta?: string | null): void {
    this.paragraph(label, { bold: true, color: NAVY, size: 9.5 });
    this.paragraph(url, { color: SLATE, size: 8.5 });
    if (meta) this.paragraph(meta, { color: SLATE, size: 8 });
  }

  finish(): void {
    const total = this.pages.length;
    this.pages.forEach((page, index) => {
      page.drawLine({
        start: { x: MARGIN, y: MARGIN - 8 },
        end: { x: PAGE_WIDTH - MARGIN, y: MARGIN - 8 },
        thickness: 0.7,
        color: LIGHT_RULE,
      });
      page.drawText(
        sanitizeText(
          `Athon Billing — verify payer policy before submitting. Page ${index + 1} of ${total}`,
        ),
        {
          x: MARGIN,
          y: MARGIN - 22,
          size: 7.5,
          font: this.regular,
          color: SLATE,
        },
      );
    });
  }
}

function money(value: string): string {
  return `$${value}`;
}

function deadlineLine(
  label: string,
  deadline: string | null,
  sourceUrl: string | null,
): string {
  if (!deadline) return `${label}: Not applicable`;
  let days: number | null = null;
  try {
    days = daysUntil(deadline);
  } catch {
    days = null;
  }
  const urgency =
    days === null
      ? ""
      : days < 0
        ? ` — EXPIRED ${Math.abs(days)} day(s) ago`
        : ` — ${days} day(s) remaining`;
  return `${label}: ${deadline}${urgency}${sourceUrl ? `\nSource: ${sourceUrl}` : ""}`;
}

export async function buildClaimReportPdf(
  claim: Claim,
  options: ClaimReportOptions = {},
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Claim ${claim.id} — Denial & Appeal Report`);
  doc.setAuthor("Athon Billing");
  doc.setSubject(
    "Claim summary, deadlines, payer rules and AI-assisted denial analysis",
  );
  doc.setCreationDate(new Date());

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const writer = new ReportWriter(doc, regular, bold);
  const payer = getPayerIntelligence(claim.insurer);
  const references = getOfficialReferences(claim.insurer);

  writer.title(
    "Claim Denial & Appeal Report",
    `Generated ${todayISO()} — Claim ${claim.id}`,
  );

  writer.sectionHeading("Claim Summary");
  writer.keyValue("Patient", claim.patientName);
  writer.keyValue("Member ID", claim.memberId ?? "Not on file");
  writer.keyValue("Provider", claim.providerName);
  writer.keyValue("Insurer", `${claim.insurerLabel} (${claim.insurer})`);
  writer.keyValue("Service date", claim.serviceDate);
  writer.keyValue("Status", statusLabel(claim.status));
  writer.keyValue(
    "Service",
    `${claim.serviceType} — CPT ${claim.cptCode}${
      claim.cptModifier ? `-${claim.cptModifier}` : ""
    }, POS ${claim.placeOfService ?? "not specified"}`,
  );
  writer.keyValue(
    "Diagnosis",
    `${claim.diagnosisLabel} (ICD-10 ${claim.icdCode})`,
  );
  writer.keyValue("Amount billed", money(claim.amountBilled));
  writer.keyValue("Amount paid", money(claim.amountPaid));

  if (
    claim.status === "PAID" ||
    Number.parseFloat(claim.amountPaid) > 0
  ) {
    const reconciliation = paymentReconciliation(claim);
    writer.sectionHeading("Payment Reconciliation");
    writer.keyValue("Remaining balance", money(reconciliation.remainingBalance));
    writer.keyValue(
      "Contractual adjustment",
      money(reconciliation.contractualAdjustment),
    );
    writer.keyValue(
      "Patient responsibility",
      money(reconciliation.patientResponsibility),
    );
    writer.keyValue("Denied amount", money(reconciliation.deniedAmount));
    writer.keyValue("Underpayment", money(reconciliation.underpayment));
    writer.keyValue(
      "Unexplained difference",
      money(reconciliation.unexplainedDifference),
    );
    writer.keyValue(
      "Recoverable at risk",
      money(reconciliation.recoverableAtRisk),
    );
    writer.keyValue("Classification source", reconciliation.source);
    if (reconciliation.reviewedBy) {
      writer.keyValue(
        "Reviewed by",
        `${reconciliation.reviewedBy}${
          reconciliation.reviewedAt
            ? ` on ${reconciliation.reviewedAt.slice(0, 10)}`
            : ""
        }`,
      );
    }
    writer.paragraph(reconciliation.note, { size: 8, color: SLATE });
  }

  writer.sectionHeading("Denial");
  writer.keyValue("Denial date", claim.denialDate ?? "Not recorded");
  writer.keyValue("Denial code", claim.denialCode ?? "Not recorded");
  writer.keyValue("Denial type", claim.denialType ?? "Not classified");
  writer.keyValue("Denial reason", claim.denialReason ?? "Not recorded");
  writer.keyValue(
    "Correction applied",
    claim.correctionApplied ?? "None recorded",
  );

  writer.sectionHeading("Deadlines & Official Sources");
  writer.paragraph(
    deadlineLine(
      "Filing deadline",
      claim.filingDeadline,
      claim.filingDeadlineSourceUrl,
    ),
  );
  writer.paragraph(
    deadlineLine(
      "Correction deadline",
      claim.correctionDeadline,
      claim.correctionDeadlineSourceUrl,
    ),
  );
  writer.paragraph(
    deadlineLine(
      "Appeal deadline",
      claim.appealDeadline,
      claim.appealDeadlineSourceUrl,
    ),
  );
  if (claim.payerRulesVerifiedAt) {
    writer.keyValue(
      "Payer rules verified",
      claim.payerRulesVerifiedAt,
    );
  }

  writer.sectionHeading("Payer Guidance");
  writer.paragraph(payer.payerNote);
  writer.keyValue(
    "Prior authorization",
    payer.requiresPriorAuth ? "Required for applicable services" : "Not required per rule set",
  );
  writer.keyValue(
    "Retro-authorization",
    payer.retroAuthAllowed ? "Allowed" : "Not allowed per rule set",
  );

  if (options.analysis) {
    const { analysis, model, cached, usedFallback } = options.analysis;
    writer.sectionHeading("AI-Assisted Denial Analysis");
    writer.paragraph(
      `Model: ${model}${cached ? " (cached)" : ""}${
        usedFallback ? " — rule-based fallback" : ""
      }`,
      { size: 8, color: SLATE },
    );
    writer.keyValue("Denial type", analysis.denialType);
    writer.paragraph(analysis.explanation, { bold: false, color: NAVY });

    writer.paragraph("Evidence", { bold: true, color: NAVY });
    analysis.evidence.forEach((item) => {
      writer.bullet(
        `${item.label}: ${item.value}${item.source ? ` (${item.source})` : ""}`,
      );
    });

    writer.paragraph("Recommended actions", {
      bold: true,
      color: NAVY,
    });
    analysis.recommendedActions.forEach((action, index) => {
      writer.bullet(
        `${index + 1}. ${action.action}${
          action.details ? ` — ${action.details}` : ""
        }${action.requiresHumanReview ? " [human review required]" : ""}`,
      );
    });

    writer.paragraph("Required documents", {
      bold: true,
      color: NAVY,
    });
    if (analysis.requiredDocuments.length === 0) {
      writer.bullet("None identified");
    } else {
      analysis.requiredDocuments.forEach((document) =>
        writer.bullet(document),
      );
    }

    writer.paragraph(
      `Success likelihood: ${analysis.successChance} — ${analysis.successReason}`,
      { bold: true, color: NAVY },
    );

    if (analysis.uncertainties.length > 0) {
      writer.paragraph("Uncertainties to verify", {
        bold: true,
        color: RED,
      });
      analysis.uncertainties.forEach((uncertainty) =>
        writer.bullet(uncertainty),
      );
    }
    writer.paragraph(analysis.disclaimer, { size: 8, color: RED });
  } else {
    writer.sectionHeading("AI-Assisted Denial Analysis");
    writer.paragraph(
      "No denial analysis was generated for this claim. Generate an analysis from the claims API or re-download the report after reviewing the denial.",
    );
  }

  writer.sectionHeading("Official References");
  references.forEach((reference) => {
    writer.link(
      reference.label,
      reference.url,
      reference.lastVerified
        ? `Last verified ${reference.lastVerified}`
        : null,
    );
  });
  if (options.analysis) {
    const aiLinks = options.analysis.analysis.officialLinks.filter(
      (aiLink) => !references.some((ref) => ref.url === aiLink.url),
    );
    aiLinks.forEach((aiLink) => {
      writer.link(aiLink.label, aiLink.url, aiLink.lastVerified ?? null);
    });
  }

  writer.finish();
  return doc.save();
}
