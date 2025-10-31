// Popup script for Recipe Extractor Chrome Extension

class RecipeExtractor {
  constructor() {
    this.extractBtn = document.getElementById("extractBtn");
    this.statusDiv = document.getElementById("status");
    this.outputDiv = document.getElementById("output");
    this.copyBtn = document.getElementById("copyBtn");
    this.currentRecipe = "";

    this.init();
  }

  init() {
    this.extractBtn.addEventListener("click", () => this.extractRecipe());
    this.copyBtn.addEventListener("click", () => this.copyToClipboard());

    // Settings link
    const settingsLink = document.getElementById("settingsLink");
    if (settingsLink) {
      settingsLink.addEventListener("click", (e) => {
        e.preventDefault();
        chrome.runtime.openOptionsPage();
      });
    }
  }

  showStatus(message, type = "loading") {
    this.statusDiv.textContent = message;
    this.statusDiv.className = `status ${type}`;
    this.statusDiv.classList.remove("hidden");
  }

  hideStatus() {
    this.statusDiv.classList.add("hidden");
  }

  showOutput(content) {
    this.outputDiv.textContent = content;
    this.outputDiv.classList.remove("hidden");
    this.copyBtn.classList.remove("hidden");
    this.currentRecipe = content;
  }

  hideOutput() {
    this.outputDiv.classList.add("hidden");
    this.copyBtn.classList.add("hidden");
  }

  async extractRecipe() {
    try {
      this.extractBtn.disabled = true;
      this.hideOutput();
      this.showStatus("Extracting page content...", "loading");

      // Get current tab
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      // Try to send message to content script
      let response;
      try {
        response = await chrome.tabs.sendMessage(tab.id, {
          action: "extractContent",
        });
      } catch (error) {
        // Content script not loaded, inject it manually
        console.log("Content script not found, injecting manually...");

        try {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ["content.js"],
          });

          // Wait a bit for script to load
          await new Promise((resolve) => setTimeout(resolve, 100));

          // Try again
          response = await chrome.tabs.sendMessage(tab.id, {
            action: "extractContent",
          });
        } catch (injectError) {
          throw new Error(
            "Unable to access this page. Try reloading the page and clicking the extension again.",
          );
        }
      }

      if (!response || !response.success) {
        throw new Error(response?.error || "Failed to extract content");
      }

      // Show source-specific message
      const source = response.data.source;
      if (source === "selection") {
        this.showStatus("Processing selected text...", "loading");
      } else if (source === "structured-data") {
        this.showStatus("Processing structured recipe data...", "loading");
      } else {
        this.showStatus("Processing recipe with AI...", "loading");
      }

      // Process with Chrome Prompt API
      const processedRecipe = await this.processWithAI(response.data.content);

      this.hideStatus();
      this.showOutput(processedRecipe);
    } catch (error) {
      console.error("Error extracting recipe:", error);
      this.showStatus(`Error: ${error.message}`, "error");
    } finally {
      this.extractBtn.disabled = false;
    }
  }

  async processWithAI(content) {
    try {
      console.log("=== Starting recipe extraction ===");

      const systemPrompt = `You are a recipe extraction assistant. Extract the recipe and format it as clean markdown.

FORMAT:
# Recipe Title

## Ingredients
| Amount | Ingredient |
|--------|------------|
| 2 cups | flour |
| 1 tsp | salt |

## Instructions
1. Mix flour (2 cups) with salt (1 tsp) in a bowl
2. Add water and stir until combined

RULES:
- Extract ONLY the recipe (ignore ads, comments, tips, navigation)
- Convert fraction symbols (½ → 1/2, ¼ → 1/4, etc.)
- In instructions, add ingredient amounts in parentheses after each mention
- Example: "Season chicken with salt and pepper" → "Season chicken (2 lbs) with salt (1 tsp) and pepper (1/2 tsp)"
- If no recipe found, return: "No recipe found in the provided content."`;

      const userPrompt = `Extract the recipe from this content:\n\n${content}`;

      console.log(
        "Sending content to AI (first 500 chars):",
        content.substring(0, 500),
      );

      const result = await callLLM(systemPrompt, userPrompt);

      console.log("=== AI Response ===");
      console.log("Result length:", result?.length);

      if (!result) {
        throw new Error("No response from AI");
      }

      return result;
    } catch (error) {
      console.error("AI processing error:", error);

      // Fallback: Basic text processing if AI fails
      return this.fallbackProcessing(content);
    }
  }

  fallbackProcessing(content) {
    // Simple fallback if LLM is not available
    // Just return the raw content with basic formatting
    return `# Recipe (Fallback Mode)\n\n_LLM processing failed. Below is the raw extracted content:_\n\n${content}\n\n---\n_Please check your LLM settings and API key, or try Chrome Built-in AI if available._`;
  }

  async copyToClipboard() {
    try {
      await navigator.clipboard.writeText(this.currentRecipe);
      this.showStatus("Copied to clipboard!", "success");
      setTimeout(() => this.hideStatus(), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
      this.showStatus("Failed to copy to clipboard", "error");
    }
  }
}

// Initialize when popup loads
document.addEventListener("DOMContentLoaded", () => {
  new RecipeExtractor();
});
