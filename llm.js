// LLM abstraction layer - supports multiple providers

/**
 * Call an LLM with system and user prompts
 * @param {string} systemPrompt - The system prompt/instructions
 * @param {string} userPrompt - The user's input
 * @returns {Promise<string>} - The LLM's response text
 */
async function callLLM(systemPrompt, userPrompt) {
  // Get settings
  const settings = await chrome.storage.sync.get([
    "llmProvider",
    "anthropicApiKey",
    "openaiApiKey",
    "deepseekApiKey",
  ]);
  const provider = settings.llmProvider || "openai";

  console.log(`Using LLM provider: ${provider}`);

  switch (provider) {
    case "anthropic":
      return await callAnthropicAPI(
        systemPrompt,
        userPrompt,
        settings.anthropicApiKey,
      );

    case "openai":
      return await callOpenAIAPI(
        systemPrompt,
        userPrompt,
        settings.openaiApiKey,
      );

    case "deepseek":
      return await callDeepSeekAPI(
        systemPrompt,
        userPrompt,
        settings.deepseekApiKey,
      );

    case "chrome-builtin":
      return await callChromeBuiltinAI(systemPrompt, userPrompt);

    default:
      throw new Error(`Unknown LLM provider: ${provider}`);
  }
}

/**
 * Call Anthropic Claude API
 */
async function callAnthropicAPI(systemPrompt, userPrompt, apiKey) {
  if (!apiKey) {
    throw new Error(
      "Anthropic API key not configured. Please set it in the extension settings.",
    );
  }

  console.log("Calling Anthropic API...");

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: userPrompt,
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error("Anthropic API error:", errorData);
    throw new Error(
      `Anthropic API error: ${response.status} ${errorData.error?.message || response.statusText}`,
    );
  }

  const data = await response.json();
  console.log("Anthropic API response received");

  // Extract text from response
  if (data.content && data.content.length > 0 && data.content[0].text) {
    return data.content[0].text;
  }

  throw new Error("Unexpected response format from Anthropic API");
}

/**
 * Call OpenAI API
 */
async function callOpenAIAPI(systemPrompt, userPrompt, apiKey) {
  if (!apiKey) {
    throw new Error(
      "OpenAI API key not configured. Please set it in the extension settings.",
    );
  }

  console.log("Calling OpenAI API...");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error("OpenAI API error:", errorData);
    throw new Error(
      `OpenAI API error: ${response.status} ${errorData.error?.message || response.statusText}`,
    );
  }

  const data = await response.json();
  console.log("OpenAI API response received");

  // Extract text from response
  if (
    data.choices &&
    data.choices.length > 0 &&
    data.choices[0].message?.content
  ) {
    return data.choices[0].message.content;
  }

  throw new Error("Unexpected response format from OpenAI API");
}

/**
 * Call DeepSeek API (OpenAI-compatible)
 */
async function callDeepSeekAPI(systemPrompt, userPrompt, apiKey) {
  if (!apiKey) {
    throw new Error(
      "DeepSeek API key not configured. Please set it in the extension settings.",
    );
  }

  console.log("Calling DeepSeek API...");

  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error("DeepSeek API error:", errorData);
    throw new Error(
      `DeepSeek API error: ${response.status} ${errorData.error?.message || response.statusText}`,
    );
  }

  const data = await response.json();
  console.log("DeepSeek API response received");

  // Extract text from response (same format as OpenAI)
  if (
    data.choices &&
    data.choices.length > 0 &&
    data.choices[0].message?.content
  ) {
    return data.choices[0].message.content;
  }

  throw new Error("Unexpected response format from DeepSeek API");
}

/**
 * Call Chrome Built-in AI (Gemini Nano)
 */
async function callChromeBuiltinAI(systemPrompt, userPrompt) {
  if (!window.ai || !window.ai.languageModel) {
    throw new Error(
      "Chrome Prompt API not available. Make sure you have the latest Chrome version and the feature is enabled.",
    );
  }

  console.log("Calling Chrome Built-in AI...");

  const session = await window.ai.languageModel.create({
    systemPrompt: systemPrompt,
  });

  const result = await session.prompt(userPrompt);
  session.destroy();

  console.log("Chrome Built-in AI response received");

  return result;
}
