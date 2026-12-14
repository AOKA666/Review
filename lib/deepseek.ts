export const DEFAULT_DEEPSEEK_BASE_URL = "https://api.deepseek.com";
export const DEFAULT_DEEPSEEK_MODEL = "deepseek-chat";

export type DeepSeekChatResult = {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
};

export type DeepSeekEnv = Record<string, string | undefined> & {
  DEEPSEEK_API_KEY?: string;
  DEEPSEEK_BASE_URL?: string;
  DEEPSEEK_MODEL?: string;
};

export const resolveDeepSeekEndpoint = (baseUrl?: string): string => {
  const normalized = (baseUrl?.trim() || DEFAULT_DEEPSEEK_BASE_URL).replace(/\/+$/, "");
  if (normalized.endsWith("/chat/completions")) {
    return normalized;
  }
  return `${normalized}/chat/completions`;
};

export const resolveDeepSeekConfig = (env: DeepSeekEnv) => ({
  apiKey: env.DEEPSEEK_API_KEY?.trim() || "",
  endpoint: resolveDeepSeekEndpoint(env.DEEPSEEK_BASE_URL),
  model: env.DEEPSEEK_MODEL?.trim() || DEFAULT_DEEPSEEK_MODEL
});

export const buildDeepSeekRequestBody = ({
  model,
  systemPrompt,
  userPrompt
}: {
  model: string;
  systemPrompt: string;
  userPrompt: string;
}) => {
  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt }
  ];

  if (model === "deepseek-reasoner") {
    return {
      model,
      messages,
      max_tokens: 4096
    };
  }

  return {
    model,
    messages,
    temperature: 0.7,
    max_tokens: 1200
  };
};

export const parseDeepSeekResult = (rawBody: string): DeepSeekChatResult | null => {
  if (!rawBody.trim()) return null;
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as DeepSeekChatResult;
  } catch {
    return null;
  }
};

export const extractDeepSeekText = (result: DeepSeekChatResult | null): string => {
  const content = result?.choices?.[0]?.message?.content;
  if (typeof content !== "string") return "";
  return content.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
};
