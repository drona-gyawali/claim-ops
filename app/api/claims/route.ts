import { NextRequest, NextResponse } from "next/server";
import { and, eq, ilike, ne } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { apiError, readJson, requestActor, searchParamsObject } from "@/lib/api/errors";
import { enrichClaim, claimDeadlineSortValue } from "@/lib/claims/service";
import { toMoneyString } from "@/lib/claims/money";
import { db } from "@/lib/db";
import { claimAuditLog, claims } from "@/lib/db/schema";
import { filingDeadlineSnapshot } from "@/lib/insurance/deadline-snapshot";
import {
  claimListQuerySchema,
  createClaimSchema,
} from "@/lib/validators/claim";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const parsed = claimListQuerySchema.safeParse(
      searchParamsObject(request.url),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { status, insurer, urgency, search, page, pageSize } = parsed.data;

    const conditions: SQL[] = [];
    if (status) {
      conditions.push(eq(claims.status, status));
    } else {
      // Voided duplicates are archived: leave them out of the active queue
      // unless the caller explicitly filters to status=VOID.
      conditions.push(ne(claims.status, "VOID"));
    }
    if (insurer) conditions.push(eq(claims.insurer, insurer));
    if (search) conditions.push(ilike(claims.patientName, `%${search}%`));

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(claims)
            .where(and(...conditions))
        : await db.select().from(claims);

    let enriched = rows.map(enrichClaim);
    if (urgency) {
      enriched = enriched.filter((claim) => claim.urgency === urgency);
    }

    enriched.sort((a, b) => {
      const urgencyDelta =
        claimDeadlineSortValue(a) - claimDeadlineSortValue(b);
      if (urgencyDelta !== 0) return urgencyDelta;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    const total = enriched.length;
    const offset = (page - 1) * pageSize;
    const pageRows = enriched.slice(offset, offset + pageSize);

    return NextResponse.json({
      claims: pageRows,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasMore: offset + pageRows.length < total,
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    const parsed = createClaimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const snapshot = filingDeadlineSnapshot(data.insurer, data.serviceDate);
    const actor = requestActor(request);

    const inserted = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(claims)
        .values({
          patientName: data.patientName,
          memberId: data.memberId || null,
          serviceDate: data.serviceDate,
          serviceType: data.serviceType,
          cptCode: data.cptCode,
          cptModifier: data.cptModifier || null,
          icdCode: data.icdCode,
          diagnosisLabel: data.diagnosisLabel,
          placeOfService: data.placeOfService || null,
          providerName: data.providerName,
          insurer: data.insurer,
          insurerLabel: data.insurerLabel,
          amountBilled: toMoneyString(data.amountBilled),
          amountPaid: "0.00",
          status: "PENDING",
          ...snapshot,
        })
        .returning();

      await tx.insert(claimAuditLog).values({
        claimId: created.id,
        action: "CLAIM_CREATED",
        fromStatus: null,
        toStatus: "PENDING",
        note: "Claim created",
        actor,
      });

      return created;
    });

    return NextResponse.json(enrichClaim(inserted), { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
