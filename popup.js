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
      // Check if Prompt API is available
      if (!window.ai || !window.ai.languageModel) {
        throw new Error(
          "Chrome Prompt API not available. Make sure you have the latest Chrome version and the feature is enabled.",
        );
      }

      // Create language model session
      const session = await window.ai.languageModel.create({
        systemPrompt: `You are a recipe extraction assistant. Your task is to extract ONLY the core recipe information and format it cleanly as markdown.

CRITICAL RULES:
- Ignore ALL website UI elements (buttons, links, navigation, social media, comments, ads)
- Ignore cooking tips, substitutions, FAQs, and related recipes
- Extract ONLY: recipe title, ingredients list, and step-by-step instructions
- If the content is pre-formatted with "RECIPE TITLE:", "INGREDIENTS:", "INSTRUCTIONS:", use that structure directly

OUTPUT FORMAT:
# [Recipe Title]

## Ingredients
| Amount | Ingredient |
|--------|------------|
| quantity and unit | ingredient name |
| quantity and unit | ingredient name |

## Instructions
1. First step (be specific and clear)
2. Second step (be specific and clear)
3. Continue...

INGREDIENT TABLE RULES:
- Parse each ingredient line to separate the amount from the ingredient name
- First column (Amount) should have quantities and units: "2 cups", "1 tbsp", "3 cloves", "1/2", "1/4 tsp", etc.
- Second column (Ingredient) should have the ingredient description: "flour", "butter", "garlic minced", "medium carrot diced", etc.
- Convert fraction symbols (½, ¼, ¾) to their numeric equivalents (1/2, 1/4, 3/4)
- Articles like "a", "an", "the" belong with the ingredient, not the amount
- Examples:
  * "½ a medium carrot diced" → Amount: "1/2" | Ingredient: "medium carrot diced"
  * "2 cups flour" → Amount: "2 cups" | Ingredient: "flour"
  * "a pinch of salt" → Amount: "1 pinch" | Ingredient: "salt"
- If amount is unclear, put "-" in Amount column and full text in Ingredient column

If no actual recipe is found, respond with: "No recipe found in the provided content."`,
      });

      const result = await session.prompt(
        `Extract the recipe from this content:\n\n${content}`,
      );

      // Clean up session
      session.destroy();

      return result || "No recipe could be extracted from this page.";
    } catch (error) {
      console.error("AI processing error:", error);

      // Fallback: Basic text processing if AI fails
      return this.fallbackProcessing(content);
    }
  }

  fallbackProcessing(content) {
    // Smarter fallback if AI is not available

    // Check if content is pre-formatted from structured data
    if (content.includes("RECIPE TITLE:") && content.includes("INGREDIENTS:")) {
      return this.parsePreformattedRecipe(content);
    }

    const lines = content.split("\n").filter((line) => line.trim().length > 0);

    // Extract title (usually first meaningful line or from document title)
    let title = "Recipe";
    if (lines.length > 0) {
      const firstLine = lines[0].trim();
      if (
        firstLine.length < 100 &&
        !firstLine.toLowerCase().includes("ingredient")
      ) {
        title = firstLine;
      }
    }

    const ingredients = [];
    const instructions = [];
    let currentSection = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      const lowerLine = line.toLowerCase();

      // Skip very short lines or UI elements
      if (
        line.length < 3 ||
        /^(pin|share|tweet|save|print|jump to recipe|▢)$/i.test(line)
      ) {
        continue;
      }

      // Detect section headers
      if (/^(ingredients?|what you('ll)? need):?$/i.test(lowerLine)) {
        currentSection = "ingredients";
        continue;
      } else if (
        /^(instructions?|directions?|steps?|method|how to make|preparation):?$/i.test(
          lowerLine,
        )
      ) {
        currentSection = "instructions";
        continue;
      }

      // Skip metadata lines
      if (
        /^(prep time|cook time|total time|servings?|yield|author|recipe by)/i.test(
          lowerLine,
        )
      ) {
        continue;
      }

      // Detect ingredients by pattern
      const hasQuantity =
        /^(\d+\/?\d*|\d*\.?\d+)\s*(cup|cups|tsp|tbsp|tablespoon|teaspoon|pound|lb|oz|ounce|gram|g|kg|ml|liter|l|clove|cloves|inch|piece|can|package)\b/i.test(
          line,
        );
      const startsWithDash = /^[-•*]\s+/.test(line);
      const looksLikeIngredient =
        hasQuantity || (startsWithDash && currentSection === "ingredients");

      if (
        currentSection === "ingredients" ||
        (looksLikeIngredient && currentSection !== "instructions")
      ) {
        // Clean up ingredient line
        let cleaned = line.replace(/^[-•*▢]\s*/, "").trim();
        if (cleaned && cleaned.length > 2 && cleaned.length < 200) {
          ingredients.push(cleaned);
        }
        currentSection = "ingredients";
        continue;
      }

      // Detect instructions by pattern
      const startsWithNumber = /^(\d+[\.\)]\s+)/.test(line);
      const looksLikeStep =
        startsWithNumber ||
        (currentSection === "instructions" && line.length > 20);

      if (looksLikeStep) {
        let cleaned = line.replace(/^(\d+[\.\)]\s+)/, "").trim();
        if (cleaned && cleaned.length > 10 && cleaned.length < 1000) {
          instructions.push(cleaned);
        }
        currentSection = "instructions";
      }
    }

    // Build output
    let result = `# ${title}\n\n`;

    if (ingredients.length > 0) {
      result +=
        "## Ingredients\n| Amount | Ingredient |\n|--------|------------|\n";
      ingredients.forEach((ing) => {
        const parsed = this.parseIngredient(ing);
        result += `| ${parsed.amount} | ${parsed.ingredient} |\n`;
      });
      result += "\n";
    } else {
      return "No clear recipe found. Please ensure you're on a recipe page and try again.";
    }

    if (instructions.length > 0) {
      result += "## Instructions\n";
      instructions.forEach((inst, i) => {
        result += `${i + 1}. ${inst}\n`;
      });
    } else {
      result +=
        "## Instructions\n_Instructions not found in fallback extraction. Please try the AI extraction._\n";
    }

    return result;
  }

  parseIngredient(ingredientLine) {
    // Convert fraction symbols to numeric fractions
    let normalized = ingredientLine
      .replace(/½/g, "1/2")
      .replace(/⅓/g, "1/3")
      .replace(/⅔/g, "2/3")
      .replace(/¼/g, "1/4")
      .replace(/¾/g, "3/4")
      .replace(/⅛/g, "1/8")
      .replace(/⅜/g, "3/8")
      .replace(/⅝/g, "5/8")
      .replace(/⅞/g, "7/8");

    // Try to separate amount from ingredient
    // Pattern: quantity unit ingredient
    const match = normalized.match(
      /^([\d\/\.\s]+(?:cup|cups|tsp|tbsp|tablespoon|teaspoon|pound|lb|oz|ounce|gram|g|kg|ml|liter|l|clove|cloves|inch|piece|can|package)s?)\s+(.+)$/i,
    );

    if (match) {
      let ingredient = match[2].trim();
      // Remove leading articles
      ingredient = ingredient.replace(/^(a|an|the)\s+/i, "");
      return {
        amount: match[1].trim(),
        ingredient: ingredient,
      };
    }

    // Try simpler pattern: number/fraction followed by ingredient
    const simpleMatch = normalized.match(
      /^([\d\/\.\s]+(?:to\s+[\d\/\.\s]+)?)\s+(.+)$/,
    );
    if (simpleMatch && simpleMatch[1].length < 15) {
      let ingredient = simpleMatch[2].trim();
      // Remove leading articles
      ingredient = ingredient.replace(/^(a|an|the)\s+/i, "");
      return {
        amount: simpleMatch[1].trim(),
        ingredient: ingredient,
      };
    }

    // Handle "a pinch", "a dash", etc.
    const articleMatch = normalized.match(
      /^(a|an)\s+(pinch|dash|handful|sprig|bunch)\s+(?:of\s+)?(.+)$/i,
    );
    if (articleMatch) {
      return {
        amount: `1 ${articleMatch[2]}`,
        ingredient: articleMatch[3].trim(),
      };
    }

    // Can't parse, return as-is
    return {
      amount: "-",
      ingredient: ingredientLine,
    };
  }

  parsePreformattedRecipe(content) {
    // Parse content that's already formatted with labels
    const sections = {
      title: "",
      ingredients: [],
      instructions: [],
    };

    const lines = content.split("\n");
    let currentSection = null;

    for (const line of lines) {
      const trimmed = line.trim();

      if (trimmed.startsWith("RECIPE TITLE:")) {
        sections.title = trimmed.replace("RECIPE TITLE:", "").trim();
      } else if (trimmed === "INGREDIENTS:") {
        currentSection = "ingredients";
      } else if (trimmed === "INSTRUCTIONS:") {
        currentSection = "instructions";
      } else if (trimmed.startsWith("DESCRIPTION:")) {
        currentSection = null;
      } else if (currentSection === "ingredients" && trimmed.startsWith("-")) {
        sections.ingredients.push(trimmed.substring(1).trim());
      } else if (currentSection === "instructions" && /^\d+\./.test(trimmed)) {
        sections.instructions.push(trimmed.replace(/^\d+\.\s*/, ""));
      }
    }

    let result = `# ${sections.title || "Recipe"}\n\n`;

    if (sections.ingredients.length > 0) {
      result +=
        "## Ingredients\n| Amount | Ingredient |\n|--------|------------|\n";
      sections.ingredients.forEach((ing) => {
        const parsed = this.parseIngredient(ing);
        result += `| ${parsed.amount} | ${parsed.ingredient} |\n`;
      });
      result += "\n";
    }

    if (sections.instructions.length > 0) {
      result += "## Instructions\n";
      sections.instructions.forEach((inst, i) => {
        result += `${i + 1}. ${inst}\n`;
      });
    }

    return result;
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
