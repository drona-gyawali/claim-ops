const ENDPOINTS = [
  ["GET /api/claims", "List claims (status, insurer, urgency, search, page, pageSize)"],
  ["POST /api/claims", "Create a claim"],
  ["GET /api/claims/:id", "Claim detail, payer rules, official sources, audit log"],
  ["PATCH /api/claims/:id", "Update status, denial details, amount paid"],
  ["DELETE /api/claims/:id", "Delete a claim"],
  ["POST /api/claims/:id/fix", "Apply a coding correction"],
  ["POST /api/claims/:id/appeal", "Record a submitted appeal"],
  ["GET /api/claims/:id/pdf", "Download a claim + AI analysis PDF"],
  ["POST /api/admin/claims", "Create a claim from the admin form"],
  ["POST /api/admin/claims/:id/check", "Mock insurance status check"],
  ["PATCH /api/admin/claims/:id", "Manual claim override"],
  ["GET /api/dashboard", "Dashboard totals and urgency counts"],
  ["POST /api/ai/suggest", "Structured, cached denial analysis"],
  ["POST /api/ai/appeal-letter", "Cached appeal letter"],
  ["POST /api/ai/detect-fix", "Cached code-fix detection"],
];

export default function HomePage() {
  return (
    <main style={{ maxWidth: 880, margin: "0 auto", padding: "56px 24px" }}>
      <p
        style={{
          textTransform: "uppercase",
          letterSpacing: "0.12em",
          fontSize: 12,
          color: "#4c5c74",
          marginBottom: 8,
        }}
      >
        Athon Billing
      </p>
      <h1 style={{ fontSize: 40, lineHeight: 1.1, margin: "0 0 12px" }}>
        Claims management API
      </h1>
      <p style={{ fontSize: 18, color: "#4c5c74", marginTop: 0 }}>
        Texas behavioral health claims, deadline intelligence, audit history,
        and AI-assisted denial guidance.
      </p>

      <div
        style={{
          marginTop: 36,
          background: "#fff",
          border: "1px solid #dfe5ee",
          borderRadius: 14,
          overflow: "hidden",
        }}
      >
        {ENDPOINTS.map(([endpoint, description], index) => (
          <div
            key={endpoint}
            style={{
              display: "grid",
              gridTemplateColumns: "260px 1fr",
              gap: 16,
              padding: "14px 20px",
              borderTop: index === 0 ? "none" : "1px solid #edf1f6",
              fontSize: 14,
            }}
          >
            <code style={{ color: "#0b5cad", fontWeight: 600 }}>{endpoint}</code>
            <span style={{ color: "#4c5c74" }}>{description}</span>
          </div>
        ))}
      </div>

      <p style={{ marginTop: 24, fontSize: 13, color: "#6a778c" }}>
        Run <code>npm run db:seed</code> to load synthetic claims. AI endpoints
        fall back to a deterministic rules engine when no provider key is
        configured.
      </p>
    </main>
  );
}
