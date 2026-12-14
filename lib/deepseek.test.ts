import assert from "node:assert/strict";
import test from "node:test";

import {
  buildDeepSeekRequestBody,
  extractDeepSeekText,
  parseDeepSeekResult,
  resolveDeepSeekConfig,
  resolveDeepSeekEndpoint
} from "./deepseek.ts";

test("resolves DeepSeek endpoint from default, base, v1, and full URLs", () => {
  assert.equal(resolveDeepSeekEndpoint(), "https://api.deepseek.com/chat/completions");
  assert.equal(resolveDeepSeekEndpoint("  https://api.deepseek.com/  "), "https://api.deepseek.com/chat/completions");
  assert.equal(resolveDeepSeekEndpoint("https://api.deepseek.com/v1/"), "https://api.deepseek.com/v1/chat/completions");
  assert.equal(
    resolveDeepSeekEndpoint("https://api.deepseek.com/v1/chat/completions/"),
    "https://api.deepseek.com/v1/chat/completions"
  );
});

test("trims Vercel env values and applies defaults", () => {
  const config = resolveDeepSeekConfig({
    DEEPSEEK_API_KEY: "  sk-test-key \n",
    DEEPSEEK_BASE_URL: "  ",
    DEEPSEEK_MODEL: "  deepseek-chat  "
  });

  assert.deepEqual(config, {
    apiKey: "sk-test-key",
    endpoint: "https://api.deepseek.com/chat/completions",
    model: "deepseek-chat"
  });
});

test("builds appropriate request body for deepseek-chat and deepseek-reasoner", () => {
  const chatBody = buildDeepSeekRequestBody({
    model: "deepseek-chat",
    systemPrompt: "sys",
    userPrompt: "usr"
  });
  assert.equal(chatBody.model, "deepseek-chat");
  assert.equal(chatBody.temperature, 0.7);
  assert.equal(chatBody.max_tokens, 1200);

  const reasonerBody = buildDeepSeekRequestBody({
    model: "deepseek-reasoner",
    systemPrompt: "sys",
    userPrompt: "usr"
  });
  assert.equal(reasonerBody.model, "deepseek-reasoner");
  assert.equal("temperature" in reasonerBody, false);
  assert.equal(reasonerBody.max_tokens, 4096);
});

test("handles non-JSON upstream responses safely and strips think blocks", () => {
  assert.equal(parseDeepSeekResult("<html>502 Bad Gateway</html>"), null);
  assert.equal(parseDeepSeekResult(""), null);

  const parsed = parseDeepSeekResult(
    JSON.stringify({
      choices: [{ message: { content: "<think>reasoning</think>\n## 本周红榜\n- 完成目标" } }]
    })
  );
  assert.equal(extractDeepSeekText(parsed), "## 本周红榜\n- 完成目标");
});
