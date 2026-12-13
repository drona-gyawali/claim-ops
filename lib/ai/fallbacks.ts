import type { Claim } from "@/lib/db/schema";
import type { DenialType } from "@/lib/domain";
import type { CodeFixResponse, DenialAnalysis } from "@/lib/validators/ai";
import { getOfficialReferences } from "@/lib/insurance/payer-notes";
import { getInsuranceRule } from "@/lib/insurance/rules";
import { classifyDenial } from "./classify-denial";

interface Playbook {
  explanation: string;
  actions: DenialAnalysis["recommendedActions"];
  documents: string[];
  successChance: DenialAnalysis["successChance"];
  successReason: string;
}

const PLAYBOOK: Record<DenialType, Playbook> = {
  CODING_ERROR: {
    explanation:
      "The payer believes the claim contains a coding or billing inconsistency. These denials are often fixable without a formal appeal when the correct modifier, place of service, or claim field can be identified.",
    actions: [
      {
        action: "Compare the claim to the clinical note and payer policy",
        details:
          "Check CPT, modifier, diagnosis, and place of service. For telehealth, verify modifier 95/GT and place of service 02.",
        requiresHumanReview: true,
      },
      {
        action: "Correct the claim and resubmit",
        details:
          "Submit a corrected claim within the payer's corrected-claim window. Keep a copy of the original claim and the correction.",
        requiresHumanReview: true,
      },
      {
        action: "Document the correction",
        details:
          "Record what changed, who reviewed it, and the resubmission date in the claim audit log.",
        requiresHumanReview: false,
      },
    ],
    documents: [
      "Original claim and clearinghouse acceptance report",
      "Corrected claim",
      "Clinical note or superbill supporting the corrected code",
    ],
    successChance: "HIGH",
    successReason:
      "Coding denials are commonly reversible when a specific, documented correction is available.",
  },
  PRIOR_AUTH: {
    explanation:
      "The payer says the service required prior authorization or that the authorization on file does not match the claim. Coverage may still be available through retro-authorization or an appeal with clinical documentation.",
    actions: [
      {
        action: "Check the authorization on file",
        details:
          "Verify the authorization number, approved units, dates, CPT codes, and rendering provider in the payer portal.",
        requiresHumanReview: true,
      },
      {
        action: "Request retro-authorization if the payer allows it",
        details:
          "Submit the Texas Standardized Prior Authorization form or the payer's retro-auth process with clinical notes.",
        requiresHumanReview: true,
      },
      {
        action: "Appeal with medical necessity documentation",
        details:
          "If retro-authorization is denied, file an appeal before the payer's appeal deadline and include the treatment record.",
        requiresHumanReview: true,
      },
    ],
    documents: [
      "Authorization request and payer response",
      "Clinical assessment and treatment plan",
      "Medical necessity letter signed by the treating provider",
      "Claim and remittance advice",
    ],
    successChance: "MEDIUM",
    successReason:
      "Success depends on whether the payer allows retro-authorization and whether the clinical record supports medical necessity.",
  },
  ELIGIBILITY: {
    explanation:
      "The payer reports that the patient was not eligible or covered on the date of service. The claim may need to be billed to another payer, corrected, or transferred to the patient after verification.",
    actions: [
      {
        action: "Verify eligibility for the date of service",
        details:
          "Use the payer portal or clearinghouse to confirm coverage, plan, and effective dates for the exact date of service.",
        requiresHumanReview: true,
      },
      {
        action: "Check for secondary or replacement coverage",
        details:
          "If the patient had another plan, bill the correct primary payer or submit to secondary coverage.",
        requiresHumanReview: true,
      },
      {
        action: "Correct or rebill the claim",
        details:
          "If eligibility is confirmed, appeal with proof of coverage. If not covered, follow the practice's patient-billing policy.",
        requiresHumanReview: true,
      },
    ],
    documents: [
      "Eligibility verification response for the date of service",
      "Insurance card or coverage confirmation",
      "Remittance advice showing the eligibility denial",
    ],
    successChance: "LOW",
    successReason:
      "Coverage cannot be created retroactively; success depends on finding other coverage or proving the payer's eligibility data was wrong.",
  },
  TIMELY_FILING: {
    explanation:
      "The payer says the claim was received after its filing deadline. This denial can sometimes be overturned with proof that the claim was submitted on time or that the deadline was tolled.",
    actions: [
      {
        action: "Gather proof of timely filing",
        details:
          "Collect clearinghouse acceptance reports, payer acknowledgements, and the original submission date.",
        requiresHumanReview: true,
      },
      {
        action: "File an appeal with the proof",
        details:
          "Submit a timely-filing appeal before the appeal deadline. Point to the payer's own acknowledgement or portal record.",
        requiresHumanReview: true,
      },
      {
        action: "Escalate if the payer rejects the proof",
        details:
          "Request a supervisor review or provider-services escalation. Document every contact.",
        requiresHumanReview: true,
      },
    ],
    documents: [
      "Clearinghouse acceptance report with timestamp",
      "Original claim",
      "Payer acknowledgement or portal screenshot",
      "Remittance advice showing CO-29",
    ],
    successChance: "LOW",
    successReason:
      "Timely-filing denials are difficult unless there is clear documentary proof of on-time submission.",
  },
  DUPLICATE: {
    explanation:
      "The payer has identified the claim as a duplicate of another claim. The duplicate should usually be voided while the original claim continues through adjudication.",
    actions: [
      {
        action: "Locate the original claim",
        details:
          "Compare claim IDs, dates of service, CPT codes, and payer reference numbers.",
        requiresHumanReview: true,
      },
      {
        action: "Void the duplicate",
        details:
          "Do not resubmit the duplicate. Confirm the original claim's status and keep the duplicate denial for the record.",
        requiresHumanReview: true,
      },
      {
        action: "Follow up on the original claim",
        details:
          "If the original was also denied, work that denial instead of the duplicate.",
        requiresHumanReview: true,
      },
    ],
    documents: [
      "Both claim records",
      "Payer remittance advice",
      "Claim history showing the original submission",
    ],
    successChance: "HIGH",
    successReason:
      "A duplicate denial is usually resolved administratively by keeping the original claim and voiding the duplicate.",
  },
  NOT_COVERED: {
    explanation:
      "The payer considers the service or diagnosis outside the plan's covered benefits. A medical necessity appeal or benefit review may be possible depending on the plan and applicable Texas rules.",
    actions: [
      {
        action: "Review the plan's benefit language",
        details:
          "Confirm whether the service is excluded, requires a specific diagnosis, or needs a benefit exception.",
        requiresHumanReview: true,
      },
      {
        action: "Prepare a medical necessity letter",
        details:
          "Have the treating provider explain why the service is clinically necessary and consistent with the diagnosis.",
        requiresHumanReview: true,
      },
      {
        action: "Appeal and request a benefit review",
        details:
          "Submit the appeal before the deadline and include the plan language, treatment records, and provider letter.",
        requiresHumanReview: true,
      },
    ],
    documents: [
      "Plan benefit summary and exclusion language",
      "Medical necessity letter",
      "Clinical assessment and treatment plan",
      "Remittance advice showing CO-96",
    ],
    successChance: "LOW",
    successReason:
      "Benefit exclusions are difficult to overturn, but an appeal may succeed when the plan language or medical necessity is disputed.",
  },
  MISSING_INFO: {
    explanation:
      "The payer needs additional or corrected information before it can adjudicate the claim. This is usually resolved by supplying the missing data and resubmitting.",
    actions: [
      {
        action: "Identify the missing field",
        details:
          "Read the remittance advice and payer portal message carefully. Common items are member ID, NPI, diagnosis, or authorization data.",
        requiresHumanReview: true,
      },
      {
        action: "Correct and resubmit",
        details:
          "Submit a corrected claim within the payer's correction window and retain the original submission record.",
        requiresHumanReview: true,
      },
      {
        action: "Confirm receipt",
        details:
          "Verify the payer accepted the corrected claim and monitor the new adjudication.",
        requiresHumanReview: false,
      },
    ],
    documents: [
      "Remittance advice with the missing-information message",
      "Completed claim form",
      "Supporting clinical or member information requested by the payer",
    ],
    successChance: "HIGH",
    successReason:
      "Missing-information denials are typically reversible once the requested data is supplied.",
  },
};

function officialLinks(claim: Claim): DenialAnalysis["officialLinks"] {
  return getOfficialReferences(claim.insurer).map((reference) => ({
    label: reference.label,
    url: reference.url,
    lastVerified: reference.lastVerified,
  }));
}

export function fallbackDenialAnalysis(claim: Claim): DenialAnalysis {
  const denialReason =
    claim.denialReason?.trim() || "Denial reason not provided";
  const denialType =
    claim.denialType ??
    classifyDenial(claim.denialCode, denialReason);
  const playbook = PLAYBOOK[denialType];
  const rule = getInsuranceRule(claim.insurer);

  return {
    denialReason,
    denialType,
    explanation: playbook.explanation,
    evidence: [
      {
        label: "Payer denial",
        value: `${claim.denialCode ?? "No code"} — ${denialReason}`,
        source: "Claim / remittance advice",
      },
      {
        label: "Service billed",
        value: `${claim.serviceType} (CPT ${claim.cptCode}) on ${claim.serviceDate} for ${claim.diagnosisLabel} (${claim.icdCode})`,
        source: "Claim",
      },
      {
        label: "Payer windows",
        value: `Filing: ${rule.filingDeadlineDays} days from service; correction: ${rule.correctedClaimDays} days from remittance; appeal: ${rule.appealDeadlineDays} days from denial.`,
        source: `${rule.label} rules, last verified ${rule.lastVerified}`,
      },
      {
        label: "Current appeal deadline",
        value: claim.appealDeadline ?? "No appeal deadline stored",
        source: rule.appealDeadlineSourceUrl,
      },
    ],
    recommendedActions: playbook.actions,
    requiredDocuments: playbook.documents,
    officialLinks: officialLinks(claim),
    successChance: playbook.successChance,
    successReason: playbook.successReason,
    uncertainties: [
      `Payer policy may have changed since the rule was last verified on ${rule.lastVerified}.`,
      "This analysis was generated by the built-in rules engine, not a live AI model.",
      "Verify eligibility, authorization, and medical necessity in the payer portal before acting.",
    ],
    disclaimer:
      "Rule-based decision support only. Verify payer policy, deadlines, and clinical documentation before submitting or appealing a claim.",
  };
}

function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function fallbackAppealLetter(claim: Claim): string {
  const rule = getInsuranceRule(claim.insurer);
  const denialReason =
    claim.denialReason?.trim() || "the stated denial reason";
  const today = formatLongDate(new Date());

  return `${today}

${claim.insurerLabel}
Appeals Department
Attn: Claims Review

Re: Appeal of denied claim — ${claim.patientName}
Claim reference: ${claim.id}

Dear Appeals Review Team,

I am writing to request reconsideration of the denial issued for ${claim.patientName} for services rendered on ${claim.serviceDate}. The claim was submitted for ${claim.serviceType} (CPT ${claim.cptCode}${claim.cptModifier ? `-${claim.cptModifier}` : ""}) with the primary diagnosis ${claim.diagnosisLabel} (ICD-10 ${claim.icdCode}), provided by ${claim.providerName}. The billed amount is $${claim.amountBilled}.

The denial reason provided was: ${denialReason}. We respectfully request that the claim be reviewed against the clinical documentation and the applicable ${rule.label} requirements. The service was medically necessary for the treatment of ${claim.diagnosisLabel}, and the documentation in the patient record supports the level of care and the code billed.

We have reviewed the claim and the payer's published requirements. Please reconsider the denial and process the claim for payment. If additional information is needed, please contact our billing office so we can provide it promptly. We request a written response explaining the outcome and, if the denial is upheld, the specific appeal or peer-review options available.

Thank you for your prompt review.`;
}

export function fallbackCodeFix(claim: Claim): CodeFixResponse {
  const denialType =
    claim.denialType ??
    classifyDenial(claim.denialCode, claim.denialReason ?? "");

  if (denialType !== "CODING_ERROR") {
    return {
      isCodeFix: false,
      fixDescription:
        denialType === "MISSING_INFO"
          ? "This denial is missing administrative information. Collect the missing data and use the correction workflow rather than a code change."
          : "This denial does not appear to be a simple coding error. Use the appeal or eligibility workflow instead of resubmitting a corrected claim.",
      updatedCptModifier: null,
      updatedPlaceOfService: null,
      confidence: "LOW",
    };
  }

  const service = claim.serviceType.toLowerCase();
  const telehealth = /telehealth|tele-?health|video|virtual|remote/.test(service);
  const group = /group/.test(service);
  const child = /child|adolescent|youth|pediatric/.test(service);

  let modifier: string | null = null;
  let placeOfService: string | null = null;
  const changes: string[] = [];

  if (telehealth) {
    if (claim.cptModifier !== "95" && claim.cptModifier !== "GT") {
      modifier = "95";
      changes.push("add modifier 95 for a live video telehealth session");
    }
    if (claim.placeOfService !== "02") {
      placeOfService = "02";
      changes.push("change place of service to 02 (patient home)");
    }
  } else if (group && claim.cptModifier !== "HQ") {
    modifier = "HQ";
    changes.push("add modifier HQ for group therapy");
  } else if (child && claim.cptModifier !== "HA") {
    modifier = "HA";
    changes.push("add modifier HA for a child/adolescent program");
  }

  if (changes.length === 0) {
    return {
      isCodeFix: false,
      fixDescription:
        "No obvious telehealth, group, or child/adolescent modifier fix was detected. A certified coder should review the claim against the payer's modifier policy.",
      updatedCptModifier: null,
      updatedPlaceOfService: null,
      confidence: "LOW",
    };
  }

  return {
    isCodeFix: true,
    fixDescription: `Correct the claim to ${changes.join(" and ")}.`,
    updatedCptModifier: modifier,
    updatedPlaceOfService: placeOfService,
    confidence: claim.denialCode === "CO-4" ? "HIGH" : "MEDIUM",
  };
}
