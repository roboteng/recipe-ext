// Settings page script

document.addEventListener("DOMContentLoaded", async () => {
  const providerSelect = document.getElementById("provider");
  const deepseekApiKeyInput = document.getElementById("deepseekApiKey");
  const openaiApiKeyInput = document.getElementById("openaiApiKey");
  const anthropicApiKeyInput = document.getElementById("anthropicApiKey");
  const saveBtn = document.getElementById("saveBtn");
  const statusDiv = document.getElementById("status");
  const deepseekSection = document.getElementById("deepseek-section");
  const openaiSection = document.getElementById("openai-section");
  const anthropicSection = document.getElementById("anthropic-section");

  // Load saved settings
  const settings = await chrome.storage.sync.get([
    "llmProvider",
    "anthropicApiKey",
    "openaiApiKey",
    "deepseekApiKey",
  ]);

  if (settings.llmProvider) {
    providerSelect.value = settings.llmProvider;
  }

  if (settings.anthropicApiKey) {
    anthropicApiKeyInput.value = settings.anthropicApiKey;
  }

  if (settings.openaiApiKey) {
    openaiApiKeyInput.value = settings.openaiApiKey;
  }

  if (settings.deepseekApiKey) {
    deepseekApiKeyInput.value = settings.deepseekApiKey;
  }

  // Show/hide API key section based on provider
  function updateVisibility() {
    deepseekSection.classList.add("hidden");
    openaiSection.classList.add("hidden");
    anthropicSection.classList.add("hidden");

    if (providerSelect.value === "deepseek") {
      deepseekSection.classList.remove("hidden");
    } else if (providerSelect.value === "openai") {
      openaiSection.classList.remove("hidden");
    } else if (providerSelect.value === "anthropic") {
      anthropicSection.classList.remove("hidden");
    }
  }

  providerSelect.addEventListener("change", updateVisibility);
  updateVisibility();

  // Save settings
  saveBtn.addEventListener("click", async () => {
    try {
      saveBtn.disabled = true;

      const provider = providerSelect.value;
      const deepseekApiKey = deepseekApiKeyInput.value.trim();
      const openaiApiKey = openaiApiKeyInput.value.trim();
      const anthropicApiKey = anthropicApiKeyInput.value.trim();

      // Validate
      if (provider === "deepseek" && !deepseekApiKey) {
        showStatus("Please enter a DeepSeek API key", "error");
        saveBtn.disabled = false;
        return;
      }

      if (provider === "deepseek" && !deepseekApiKey.startsWith("sk-")) {
        showStatus('DeepSeek API key should start with "sk-"', "error");
        saveBtn.disabled = false;
        return;
      }

      if (provider === "openai" && !openaiApiKey) {
        showStatus("Please enter an OpenAI API key", "error");
        saveBtn.disabled = false;
        return;
      }

      if (provider === "openai" && !openaiApiKey.startsWith("sk-")) {
        showStatus('OpenAI API key should start with "sk-"', "error");
        saveBtn.disabled = false;
        return;
      }

      if (provider === "anthropic" && !anthropicApiKey) {
        showStatus("Please enter an Anthropic API key", "error");
        saveBtn.disabled = false;
        return;
      }

      if (provider === "anthropic" && !anthropicApiKey.startsWith("sk-ant-")) {
        showStatus('Anthropic API key should start with "sk-ant-"', "error");
        saveBtn.disabled = false;
        return;
      }

      // Save to storage
      await chrome.storage.sync.set({
        llmProvider: provider,
        deepseekApiKey: deepseekApiKey,
        openaiApiKey: openaiApiKey,
        anthropicApiKey: anthropicApiKey,
      });

      showStatus("Settings saved successfully!", "success");

      setTimeout(() => {
        saveBtn.disabled = false;
      }, 1000);
    } catch (error) {
      console.error("Error saving settings:", error);
      showStatus(`Error: ${error.message}`, "error");
      saveBtn.disabled = false;
    }
  });

  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.classList.remove("hidden");

    setTimeout(() => {
      statusDiv.classList.add("hidden");
    }, 3000);
  }
});
