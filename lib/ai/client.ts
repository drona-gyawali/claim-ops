import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { generateObject, generateText } from "ai";
import type { z } from "zod";
import { AI_PROVIDER_VALUES, type AIProvider } from "@/lib/domain";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
// Gemini first: the OpenRouter free router can pick small free models whose
// billing analysis is noticeably weaker and less reliable than Gemini Flash.
// Groq's fast inference endpoint is tried before the OpenRouter free router.
const DEFAULT_PROVIDER_CHAIN: AIProvider[] = ["gemini", "groq", "openrouter"];

/**
 * Default model IDs. They can be overridden per provider with the environment
 * variables in MODEL_ENV_VARS (for example OPENROUTER_MODEL).
 */
export const PROVIDER_MODEL_IDS: Record<AIProvider, string> = {
  openrouter: "openrouter/free",
  gemini: "gemini-3.5-flash-lite",
  groq: "openai/gpt-oss-120b",
  openai: "gpt-4o-mini",
  claude: "claude-sonnet-4-6",
};

const MODEL_ENV_VARS: Record<AIProvider, string> = {
  openrouter: "OPENROUTER_MODEL",
  gemini: "GEMINI_MODEL",
  groq: "GROQ_MODEL",
  openai: "OPENAI_MODEL",
  claude: "ANTHROPIC_MODEL",
};

export const PROVIDER_LABELS: Record<AIProvider, string> = {
  openrouter: "OpenRouter",
  gemini: "Gemini",
  groq: "Groq",
  openai: "OpenAI",
  claude: "Claude",
};

export const FALLBACK_MODEL_ID = "fallback:rule-based";

export interface AIProviderAttempt {
  provider: AIProvider;
  model: string;
}

export interface AIProviderFailure {
  provider: AIProvider;
  message: string;
}

export interface AIExecutionPlan {
  /** First provider that will be attempted, or the preferred provider. */
  provider: AIProvider;
  model: string;
  available: boolean;
  unavailableReason?: string;
  /** Available providers in the exact order they will be tried. */
  candidates: AIProviderAttempt[];
}

export interface AIObjectCallResult<S extends z.ZodTypeAny> {
  object: z.infer<S>;
  plan: AIExecutionPlan;
  attempt: AIProviderAttempt;
  failures: AIProviderFailure[];
}

export interface AITextCallResult {
  text: string;
  plan: AIExecutionPlan;
  attempt: AIProviderAttempt;
  failures: AIProviderFailure[];
}

export class AIUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AIUnavailableError";
  }
}

function apiKeyFor(provider: AIProvider): string | undefined {
  switch (provider) {
    case "openrouter":
      return process.env.OPENROUTER_API_KEY?.trim() || undefined;
    case "gemini":
      return process.env.GOOGLE_AI_API_KEY?.trim() || undefined;
    case "groq":
      // GROQ_AI_API_KEY matches this project's *_AI_API_KEY convention;
      // GROQ_API_KEY is accepted for parity with the AI SDK's default name.
      return (
        process.env.GROQ_AI_API_KEY?.trim() ||
        process.env.GROQ_API_KEY?.trim() ||
        undefined
      );
    case "openai":
      return process.env.OPENAI_API_KEY?.trim() || undefined;
    case "claude":
      return process.env.ANTHROPIC_API_KEY?.trim() || undefined;
  }
}

export function isAIProvider(value: string | undefined): value is AIProvider {
  return !!value && (AI_PROVIDER_VALUES as readonly string[]).includes(value);
}

export function modelIdFor(provider: AIProvider): string {
  const configured = process.env[MODEL_ENV_VARS[provider]]?.trim();
  return configured || PROVIDER_MODEL_IDS[provider];
}

export function isExternalAIDisabled(): boolean {
  return (
    process.env.AI_DISABLE_EXTERNAL === "true" ||
    process.env.AI_DISABLE_EXTERNAL === "1"
  );
}

function parseProviderChain(raw: string | undefined): AIProvider[] {
  const seen = new Set<AIProvider>();
  return (raw ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(isAIProvider)
    .filter((provider) => {
      if (seen.has(provider)) return false;
      seen.add(provider);
      return true;
    });
}

/**
 * Returns the ordered provider list. An explicit provider request is honored
 * exactly; otherwise AI_PROVIDER_CHAIN is used (Gemini -> Groq -> OpenRouter
 * by default). AI_DEFAULT_PROVIDER is a legacy alias for the first provider.
 */
export function providerChain(requestedProvider?: AIProvider): AIProvider[] {
  if (requestedProvider) return [requestedProvider];

  const configuredChain = parseProviderChain(process.env.AI_PROVIDER_CHAIN);
  if (configuredChain.length > 0) return configuredChain;

  const legacyDefault = process.env.AI_DEFAULT_PROVIDER?.trim().toLowerCase();
  if (isAIProvider(legacyDefault)) {
    return [
      legacyDefault,
      ...DEFAULT_PROVIDER_CHAIN.filter(
        (provider) => provider !== legacyDefault,
      ),
    ];
  }

  return DEFAULT_PROVIDER_CHAIN;
}

export function defaultAIProvider(): AIProvider {
  return providerChain()[0] ?? "gemini";
}

export function resolveAIExecutionPlan(
  requestedProvider?: AIProvider,
): AIExecutionPlan {
  const order = providerChain(requestedProvider);
  const preferred = order[0] ?? defaultAIProvider();
  const disabled = isExternalAIDisabled();

  const candidates: AIProviderAttempt[] = [];
  for (const provider of order) {
    if (disabled) continue;
    if (!apiKeyFor(provider)) continue;
    candidates.push({ provider, model: modelIdFor(provider) });
  }

  if (candidates.length === 0) {
    return {
      provider: preferred,
      model: modelIdFor(preferred),
      available: false,
      unavailableReason: disabled
        ? "External AI calls are disabled by configuration."
        : `No API key configured for ${order
            .map((provider) => PROVIDER_LABELS[provider])
            .join(" or ")}.`,
      candidates: [],
    };
  }

  const primary = candidates[0];
  return {
    provider: primary.provider,
    model: primary.model,
    available: true,
    candidates,
  };
}

function openRouterHeaders(): Record<string, string> {
  return {
    "HTTP-Referer":
      process.env.OPENROUTER_SITE_URL?.trim() ||
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      "http://localhost:3000",
    "X-Title": process.env.OPENROUTER_APP_NAME?.trim() || "Athon Billing",
  };
}

function getModel({ provider, model }: AIProviderAttempt) {
  const apiKey = apiKeyFor(provider);
  if (!apiKey) {
    throw new AIUnavailableError(
      `No API key configured for ${PROVIDER_LABELS[provider]}.`,
    );
  }

  switch (provider) {
    case "openrouter":
      // OpenRouter exposes an OpenAI-compatible API, so the existing OpenAI
      // provider can be pointed at it without another dependency.
      return createOpenAI({
        name: "openrouter",
        apiKey,
        baseURL: OPENROUTER_BASE_URL,
        compatibility: "compatible",
        headers: openRouterHeaders(),
      }).chat(model, { structuredOutputs: true });
    case "gemini":
      return createGoogleGenerativeAI({ apiKey })(model);
    case "groq":
      return createGroq({ apiKey })(model);
    case "openai":
      return createOpenAI({ apiKey })(model);
    case "claude":
      return createAnthropic({ apiKey })(model);
  }
}

function providerTimeoutMs(): number {
  const configured = Number(process.env.AI_PROVIDER_TIMEOUT_MS);
  return Number.isFinite(configured) && configured > 0 ? configured : 25_000;
}

function requestSignal(): AbortSignal {
  return AbortSignal.timeout(providerTimeoutMs());
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Returns the index of the bracket that closes the JSON value starting at
 * `start`, or -1 if the value is unterminated or malformed. Braces and
 * brackets inside strings are ignored, and nesting types are validated, so
 * trailing prose containing `}`/`]` cannot truncate or extend the payload.
 */
function findJsonValueEnd(text: string, start: number): number {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
    const char = text[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
    } else if (char === "{" || char === "[") {
      stack.push(char);
    } else if (char === "}" || char === "]") {
      const opening = stack.pop();
      const expected = char === "}" ? "{" : "[";
      if (opening !== expected) return -1;
      if (stack.length === 0) return index;
    }
  }

  return -1;
}

/** Returns the contents of the first markdown code fence, if present. */
function fencedBlock(text: string): string | null {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return match ? match[1].trim() : null;
}

async function repairJsonText({
  text,
}: {
  text: string;
}): Promise<string | null> {
  // Some free/OpenRouter models wrap JSON in prose or code fences. Prefer the
  // fenced payload so prose braces before the JSON cannot mislead the scan.
  const source = fencedBlock(text) ?? text;

  // Return the first balanced value that actually parses as JSON. This skips
  // prose such as "{field}" or "[see below]" and supports arrays as well as
  // objects.
  for (let start = 0; start < source.length; start += 1) {
    const opening = source[start];
    if (opening !== "{" && opening !== "[") continue;

    const end = findJsonValueEnd(source, start);
    if (end === -1) continue;

    const candidate = source.slice(start, end + 1);
    try {
      JSON.parse(candidate);
      return candidate;
    } catch {
      // Not JSON; keep scanning for the next balanced value.
    }
  }

  return null;
}

/**
 * Tries each available provider in plan order. A provider is skipped after an
 * transport error, invalid JSON, or an explicit validation failure. Returns
 * null when every provider fails, which lets callers use the rules engine.
 */
export async function callAIObjectWithFallback<S extends z.ZodTypeAny>(
  prompt: string,
  schema: S,
  plan: AIExecutionPlan,
  options: {
    maxTokens?: number;
    validate?: (object: z.infer<S>) => z.infer<S> | null;
  } = {},
): Promise<AIObjectCallResult<S> | null> {
  const failures: AIProviderFailure[] = [];

  for (const attempt of plan.candidates) {
    try {
      const { object } = await generateObject({
        model: getModel(attempt),
        schema,
        prompt,
        maxTokens: options.maxTokens ?? 4096,
        temperature: 0.2,
        maxRetries: 0,
        abortSignal: requestSignal(),
        experimental_repairText: repairJsonText,
      });

      const validated = options.validate
        ? options.validate(object as z.infer<S>)
        : (object as z.infer<S>);

      if (validated === null) {
        failures.push({
          provider: attempt.provider,
          message: "The AI response failed schema validation.",
        });
        continue;
      }

      return {
        object: validated,
        plan,
        attempt,
        failures,
      };
    } catch (error) {
      const message = errorMessage(error);
      failures.push({ provider: attempt.provider, message });
      console.warn(
        `${PROVIDER_LABELS[attempt.provider]} AI call failed; trying the next provider.`,
        message,
      );
    }
  }

  return null;
}

export async function callAIWithFallback(
  prompt: string,
  plan: AIExecutionPlan,
  maxTokens = 1200,
): Promise<AITextCallResult | null> {
  const failures: AIProviderFailure[] = [];

  for (const attempt of plan.candidates) {
    try {
      const { text } = await generateText({
        model: getModel(attempt),
        prompt,
        maxTokens,
        temperature: 0.2,
        maxRetries: 0,
        abortSignal: requestSignal(),
      });

      return { text, plan, attempt, failures };
    } catch (error) {
      const message = errorMessage(error);
      failures.push({ provider: attempt.provider, message });
      console.warn(
        `${PROVIDER_LABELS[attempt.provider]} AI call failed; trying the next provider.`,
        message,
      );
    }
  }

  return null;
}

export async function callAI(
  prompt: string,
  provider?: AIProvider,
  maxTokens = 1200,
): Promise<AITextCallResult> {
  const plan = resolveAIExecutionPlan(provider);
  if (!plan.available) {
    throw new AIUnavailableError(
      plan.unavailableReason ?? "AI provider is unavailable.",
    );
  }

  const result = await callAIWithFallback(prompt, plan, maxTokens);
  if (!result) {
    throw new AIUnavailableError(
      "All configured AI providers failed. Use the rule-based fallback instead.",
    );
  }
  return result;
}
