import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateObject } from "ai";
import { z } from "zod";
import {
  callAIObjectWithFallback,
  resolveAIExecutionPlan,
} from "@/lib/ai/client";

vi.mock("ai", () => ({
  generateObject: vi.fn(),
  generateText: vi.fn(),
}));

function stubProviderEnv(overrides: Record<string, string> = {}): void {
  vi.stubEnv("AI_DISABLE_EXTERNAL", "false");
  vi.stubEnv("AI_PROVIDER_CHAIN", "");
  vi.stubEnv("AI_DEFAULT_PROVIDER", "");
  vi.stubEnv("OPENROUTER_API_KEY", "test-openrouter-key");
  vi.stubEnv("GOOGLE_AI_API_KEY", "test-gemini-key");
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("OPENROUTER_MODEL", "openrouter/free");
  vi.stubEnv("GEMINI_MODEL", "gemini-test");
  for (const [key, value] of Object.entries(overrides)) {
    vi.stubEnv(key, value);
  }
}

describe("AI provider cascade", () => {
  beforeEach(() => {
    stubProviderEnv();
    vi.mocked(generateObject).mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaults to Gemini first and OpenRouter second", () => {
    const plan = resolveAIExecutionPlan();

    expect(plan.available).toBe(true);
    expect(plan.provider).toBe("gemini");
    expect(plan.model).toBe("gemini-test");
    expect(plan.candidates).toEqual([
      { provider: "gemini", model: "gemini-test" },
      { provider: "openrouter", model: "openrouter/free" },
    ]);
  });

  it("skips a provider without an API key", () => {
    stubProviderEnv({ OPENROUTER_API_KEY: "" });

    const plan = resolveAIExecutionPlan();

    expect(plan.available).toBe(true);
    expect(plan.provider).toBe("gemini");
    expect(plan.candidates.map((candidate) => candidate.provider)).toEqual([
      "gemini",
    ]);
  });

  it("honors an explicit provider override without cascading", () => {
    const plan = resolveAIExecutionPlan("gemini");

    expect(plan.provider).toBe("gemini");
    expect(plan.candidates.map((candidate) => candidate.provider)).toEqual([
      "gemini",
    ]);
  });

  it("honors a configured provider order", () => {
    stubProviderEnv({ AI_PROVIDER_CHAIN: "gemini, openrouter" });

    const plan = resolveAIExecutionPlan();

    expect(plan.candidates.map((candidate) => candidate.provider)).toEqual([
      "gemini",
      "openrouter",
    ]);
  });

  it("reports when external AI is disabled", () => {
    stubProviderEnv({ AI_DISABLE_EXTERNAL: "true" });

    const plan = resolveAIExecutionPlan();

    expect(plan.available).toBe(false);
    expect(plan.candidates).toEqual([]);
    expect(plan.unavailableReason).toMatch(/disabled/i);
  });

  it("reports when no provider key is configured", () => {
    stubProviderEnv({ OPENROUTER_API_KEY: "", GOOGLE_AI_API_KEY: "" });

    const plan = resolveAIExecutionPlan();

    expect(plan.available).toBe(false);
    expect(plan.unavailableReason).toMatch(/Gemini or OpenRouter/);
  });

  it("falls back to the next provider when the first call fails", async () => {
    const plan = resolveAIExecutionPlan();
    vi.mocked(generateObject)
      .mockRejectedValueOnce(new Error("Gemini unavailable"))
      .mockResolvedValueOnce({ object: { ok: true } } as never);

    const result = await callAIObjectWithFallback(
      "Return JSON",
      z.object({ ok: z.boolean() }),
      plan,
    );

    expect(generateObject).toHaveBeenCalledTimes(2);
    expect(result?.attempt.provider).toBe("openrouter");
    expect(result?.failures).toEqual([
      { provider: "gemini", message: "Gemini unavailable" },
    ]);
  });

  it("falls back when the first provider returns invalid output", async () => {
    const plan = resolveAIExecutionPlan();
    vi.mocked(generateObject)
      .mockResolvedValueOnce({ object: { ok: false } } as never)
      .mockResolvedValueOnce({ object: { ok: true } } as never);

    const result = await callAIObjectWithFallback(
      "Return JSON",
      z.object({ ok: z.boolean() }),
      plan,
      { validate: (object) => (object.ok ? object : null) },
    );

    expect(generateObject).toHaveBeenCalledTimes(2);
    expect(result?.attempt.provider).toBe("openrouter");
    expect(result?.object).toEqual({ ok: true });
    expect(result?.failures[0]).toMatchObject({ provider: "gemini" });
  });

  it("returns null when every provider fails so rules can take over", async () => {
    const plan = resolveAIExecutionPlan();
    vi.mocked(generateObject).mockRejectedValue(new Error("down"));

    const result = await callAIObjectWithFallback(
      "Return JSON",
      z.object({ ok: z.boolean() }),
      plan,
    );

    expect(result).toBeNull();
    expect(generateObject).toHaveBeenCalledTimes(2);
  });
});

describe("JSON repair", () => {
  beforeEach(() => {
    stubProviderEnv();
    vi.mocked(generateObject).mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function repair(text: string): Promise<string | null> {
    vi.mocked(generateObject).mockResolvedValueOnce({
      object: { ok: true },
    } as never);
    await callAIObjectWithFallback(
      "Return JSON",
      z.object({ ok: z.boolean() }),
      resolveAIExecutionPlan(),
    );

    const options = vi.mocked(generateObject).mock.calls.at(-1)?.[0];
    if (!options) throw new Error("generateObject was not called");
    const repairFn = options.experimental_repairText;
    if (!repairFn) throw new Error("repairText was not wired");
    return repairFn({ text, error: new Error("parse failed") as never });
  }

  it("extracts an object from a fenced response", async () => {
    await expect(
      repair("Here is the result:\n```json\n{\"ok\":true}\n```\nDone."),
    ).resolves.toBe('{"ok":true}');
  });

  it("prefers a fenced block when prose before it contains braces", async () => {
    await expect(
      repair('Use {field} placeholders:\n```json\n{"ok":true}\n```'),
    ).resolves.toBe('{"ok":true}');
  });

  it("repairs a fenced JSON array", async () => {
    await expect(
      repair('```json\n[{"ok":true},{"ok":false}]\n```'),
    ).resolves.toBe('[{"ok":true},{"ok":false}]');
  });

  it("repairs an array in prose", async () => {
    await expect(repair("Result: [1,2,3]")).resolves.toBe("[1,2,3]");
  });

  it("stops at the first balanced object when trailing prose has braces", async () => {
    await expect(
      repair('Result: {"ok":true} — see {not json} above'),
    ).resolves.toBe('{"ok":true}');
  });

  it("keeps nested objects intact", async () => {
    await expect(
      repair('{"ok":true,"meta":{"nested":{"deep":1}}} trailing {'),
    ).resolves.toBe('{"ok":true,"meta":{"nested":{"deep":1}}}');
  });

  it("ignores braces inside strings", async () => {
    await expect(
      repair('{"ok":true,"note":"closing } and { braces"}'),
    ).resolves.toBe('{"ok":true,"note":"closing } and { braces"}');
  });

  it("ignores escaped quotes inside strings", async () => {
    await expect(
      repair('{"ok":true,"note":"say \\"}\\""}'),
    ).resolves.toBe('{"ok":true,"note":"say \\"}\\""}');
  });

  it("returns null when there is no object", async () => {
    await expect(repair("no json here")).resolves.toBeNull();
  });

  it("returns null for an unterminated object", async () => {
    await expect(repair('{"ok":true')).resolves.toBeNull();
  });
});
