import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { generateObject, generateText } from "ai";
import type { z } from "zod";
import { AI_PROVIDER_VALUES, type AIProvider } from "@/lib/domain";

export const PROVIDER_MODEL_IDS: Record<AIProvider, string> = {
  gemini: "gemini-3.5-flash-lite",
  openai: "gpt-4o-mini",
  claude: "claude-sonnet-4-6",
};

export const FALLBACK_MODEL_ID = "fallback:rule-based";

export interface AIExecutionPlan {
  provider: AIProvider;
  model: string;
  available: boolean;
  unavailableReason?: string;
}

export class AIUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AIUnavailableError";
  }
}

function apiKeyFor(provider: AIProvider): string | undefined {
  switch (provider) {
    case "gemini":
      return process.env.GOOGLE_AI_API_KEY;
    case "openai":
      return process.env.OPENAI_API_KEY;
    case "claude":
      return process.env.ANTHROPIC_API_KEY;
  }
}

export function isAIProvider(value: string | undefined): value is AIProvider {
  return !!value && (AI_PROVIDER_VALUES as readonly string[]).includes(value);
}

export function defaultAIProvider(): AIProvider {
  const configured = process.env.AI_DEFAULT_PROVIDER?.toLowerCase();
  return isAIProvider(configured) ? configured : "gemini";
}

export function resolveAIExecutionPlan(
  requestedProvider?: AIProvider,
): AIExecutionPlan {
  const provider = requestedProvider ?? defaultAIProvider();
  const model = PROVIDER_MODEL_IDS[provider];

  const disabled =
    process.env.AI_DISABLE_EXTERNAL === "true" ||
    process.env.AI_DISABLE_EXTERNAL === "1";
  if (disabled) {
    return {
      provider,
      model,
      available: false,
      unavailableReason: "External AI calls are disabled by configuration.",
    };
  }

  if (!apiKeyFor(provider)) {
    return {
      provider,
      model,
      available: false,
      unavailableReason: `No API key configured for ${provider}.`,
    };
  }

  return { provider, model, available: true };
}

function getModel(provider: AIProvider) {
  const apiKey = apiKeyFor(provider);
  if (!apiKey) {
    throw new AIUnavailableError(`No API key configured for ${provider}.`);
  }

  switch (provider) {
    case "gemini":
      return createGoogleGenerativeAI({ apiKey })(PROVIDER_MODEL_IDS.gemini);
    case "openai":
      return createOpenAI({ apiKey })(PROVIDER_MODEL_IDS.openai);
    case "claude":
      return createAnthropic({ apiKey })(PROVIDER_MODEL_IDS.claude);
  }
}

export async function callAI(
  prompt: string,
  provider?: AIProvider,
  maxTokens = 1200,
): Promise<{ text: string; plan: AIExecutionPlan }> {
  const plan = resolveAIExecutionPlan(provider);
  if (!plan.available) {
    throw new AIUnavailableError(
      plan.unavailableReason ?? "AI provider is unavailable.",
    );
  }

  const { text } = await generateText({
    model: getModel(plan.provider),
    prompt,
    maxTokens,
    temperature: 0.2,
  });

  return { text, plan };
}

export async function callAIObject<S extends z.ZodTypeAny>(
  prompt: string,
  schema: S,
  provider?: AIProvider,
  maxTokens = 1800,
): Promise<{ object: z.infer<S>; plan: AIExecutionPlan }> {
  const plan = resolveAIExecutionPlan(provider);
  if (!plan.available) {
    throw new AIUnavailableError(
      plan.unavailableReason ?? "AI provider is unavailable.",
    );
  }

  const { object } = await generateObject({
    model: getModel(plan.provider),
    schema,
    prompt,
    maxTokens,
    temperature: 0.2,
  });

  return { object: object as z.infer<S>, plan };
}
