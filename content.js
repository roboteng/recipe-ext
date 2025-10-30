// Content script to extract page content for recipe processing

function extractPageContent() {
  // Check if user has selected text
  const selection = window.getSelection();
  const selectedText = selection ? selection.toString().trim() : "";

  if (selectedText && selectedText.length > 50) {
    // User has selected text, use that
    return {
      url: window.location.href,
      title: document.title,
      content: selectedText,
      source: "selection",
      timestamp: new Date().toISOString(),
    };
  }

  // Clone the document to avoid modifying the actual page
  const docClone = document.cloneNode(true);

  // Remove unwanted elements from clone
  const elementsToRemove = docClone.querySelectorAll(
    "script, style, nav, header, footer, aside, " +
      ".advertisement, .ads, .ad, .social, .share, " +
      ".comments, .comment, .sidebar, .related, " +
      ".navigation, .menu, button, .button, " +
      "form, iframe, video, .video-player, " +
      ".newsletter, .subscribe, .popup, .modal",
  );
  elementsToRemove.forEach((el) => el.remove());

  // Try to extract structured recipe data (JSON-LD)
  const structuredData = extractStructuredRecipeData();
  if (structuredData) {
    return {
      url: window.location.href,
      title: structuredData.name || document.title,
      content: formatStructuredRecipe(structuredData),
      source: "structured-data",
      timestamp: new Date().toISOString(),
    };
  }

  // Try to find recipe-specific content
  const recipeSelectors = [
    '[itemtype*="Recipe"]',
    ".blog-yumprint-recipe",
    ".tasty-recipes",
    ".wprm-recipe",
    ".easyrecipe",
    ".mv-create-card",
    ".ziplist-recipe",
    ".wp-block-wpzoom-recipe-card-block-recipe-card",
    '[class*="recipe-card"]',
    '[class*="recipe-content"]',
    '[class*="recipe"]',
    'article[class*="post"]',
    "main",
    ".content",
  ];

  let recipeElement = null;

  for (const selector of recipeSelectors) {
    const element = docClone.querySelector(selector);
    if (element) {
      const text = element.innerText.trim();
      // Check if it contains recipe-like content
      if (
        text.length > 200 &&
        (text.toLowerCase().includes("ingredient") ||
          text.toLowerCase().includes("instruction"))
      ) {
        recipeElement = element;
        break;
      }
    }
  }

  let recipeContent = recipeElement
    ? recipeElement.innerText.trim()
    : docClone.body.innerText.trim();

  // Clean up the content
  recipeContent = cleanRecipeText(recipeContent);

  return {
    url: window.location.href,
    title: document.title,
    content: recipeContent,
    source: recipeElement ? "recipe-element" : "full-page",
    timestamp: new Date().toISOString(),
  };
}

function extractStructuredRecipeData() {
  // Look for JSON-LD structured data
  const scripts = document.querySelectorAll(
    'script[type="application/ld+json"]',
  );

  for (const script of scripts) {
    try {
      const data = JSON.parse(script.textContent);
      const recipes = [];

      // Handle single object or array
      const items = Array.isArray(data) ? data : [data];

      for (const item of items) {
        if (
          item["@type"] === "Recipe" ||
          (Array.isArray(item["@type"]) && item["@type"].includes("Recipe"))
        ) {
          return item;
        }
        // Sometimes nested in @graph
        if (item["@graph"]) {
          const recipe = item["@graph"].find(
            (g) =>
              g["@type"] === "Recipe" ||
              (Array.isArray(g["@type"]) && g["@type"].includes("Recipe")),
          );
          if (recipe) return recipe;
        }
      }
    } catch (e) {
      // Skip invalid JSON
    }
  }

  return null;
}

function formatStructuredRecipe(recipe) {
  let formatted = `RECIPE TITLE: ${recipe.name || "Unknown"}\n\n`;

  if (recipe.description) {
    formatted += `DESCRIPTION: ${recipe.description}\n\n`;
  }

  if (recipe.recipeIngredient && recipe.recipeIngredient.length > 0) {
    formatted += "INGREDIENTS:\n";
    recipe.recipeIngredient.forEach((ing) => {
      formatted += `- ${ing}\n`;
    });
    formatted += "\n";
  }

  if (recipe.recipeInstructions) {
    formatted += "INSTRUCTIONS:\n";
    const instructions = Array.isArray(recipe.recipeInstructions)
      ? recipe.recipeInstructions
      : [recipe.recipeInstructions];

    instructions.forEach((inst, i) => {
      if (typeof inst === "string") {
        formatted += `${i + 1}. ${inst}\n`;
      } else if (inst.text) {
        formatted += `${i + 1}. ${inst.text}\n`;
      } else if (inst.itemListElement) {
        inst.itemListElement.forEach((step, j) => {
          formatted += `${j + 1}. ${step.text || step}\n`;
        });
      }
    });
  }

  return formatted;
}

function cleanRecipeText(text) {
  // Remove excessive whitespace and empty lines
  let cleaned = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => {
      const lower = line.toLowerCase();
      // Filter out common non-recipe content
      return !lower.match(
        /^(share|tweet|pin|facebook|instagram|subscribe|sign up|email|follow|like|comment|reply|posted|published|updated|tags?:|categories:|filed under|print recipe|jump to recipe|rate this recipe)/,
      );
    })
    .join("\n");

  // Remove duplicate consecutive lines
  const lines = cleaned.split("\n");
  const unique = lines.filter((line, i) => i === 0 || line !== lines[i - 1]);

  return unique.join("\n");
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "extractContent") {
    try {
      const pageData = extractPageContent();
      sendResponse({ success: true, data: pageData });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }
  return true; // Keep message channel open for async response
});
l;

// Auto-extract content when page loads (optional)
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    // Could store extracted content for quick access
  });
} else {
  // Document already loaded
}
