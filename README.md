# Recipe Extractor Chrome Extension

A Chrome extension that extracts recipe information from web pages and formats it as markdown using AI. Supports multiple LLM providers including DeepSeek, OpenAI, Anthropic Claude, and Chrome's built-in AI.

## Example Output
From:  https://easyfamilyrecipes.com/crock-pot-tuscan-chicken/

### Crock Pot Tuscan Chicken

#### Ingredients
| Amount | Ingredient |
|--------|------------|
| 3 lbs | chicken breast (boneless, skinless) |
| 6 cloves | garlic (pressed) |
| 1 tsp | salt |
| 1/2 tsp | black pepper |
| 14 oz can | artichoke hearts (drained and quartered) |
| 8 oz jar | sun dried tomatoes packed in oil (with herbs) |
| 8 oz | baby spinach |
| 1 | onion (diced) |

#### Instructions
1. Lay the chicken breast (3 lbs) in the crock pot and season with salt (1 tsp), pepper (1/2 tsp) and pressed garlic (6 cloves).
2. On top of the chicken combine the sun dried tomatoes (8 oz jar with oil and herbs), artichoke hearts (14 oz can), and onion (1).
3. Cook on high for 2.5-3 hours, or low for 3.5-4 hours.
4. Once the chicken is cooked through (165˚F internal temp) open the crock pot and add the spinach (8 oz) on top. Leave the lid closed for 5-10 minutes to let the spinach wilt. Then stir it into the toppings.
5. Serve hot either as whole chicken breasts with the toppings, or shredded and mixed with the toppings. Enjoy!

## Features

- **Multiple LLM Providers**: Choose from DeepSeek (default), OpenAI GPT-4o-mini, Anthropic Claude, or Chrome Built-in AI
- **Smart Content Extraction**:
  - Prioritizes user text selection for precise extraction
  - Detects and parses JSON-LD Recipe structured data
  - Targets common recipe plugin formats
  - Falls back to intelligent content scanning
- **Ingredient Amounts in Instructions**: AI includes ingredient amounts in parentheses within instruction steps
  - Example: "Season chicken (2 lbs) with salt (1 tsp) and pepper (1/2 tsp)"
- **Markdown Formatting**: Clean output with ingredient tables and numbered steps
- **Simple Architecture**: Direct LLM processing with single-prompt approach
- **Settings Management**: Secure API key storage with chrome.storage.sync
- **Clean UI**: Simple popup interface with clipboard copy

## Setup

### 1. Load the Extension

1. Open `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked" and select this directory
4. The extension icon should appear in your toolbar

### 2. Configure LLM Provider

1. Click the extension icon
2. Click "Settings" at the bottom of the popup
3. Choose your preferred LLM provider:
   - **DeepSeek** (default, recommended): Fast and affordable
   - **OpenAI**: GPT-4o-mini model
   - **Anthropic**: Claude Sonnet
   - **Chrome Built-in**: Experimental Gemini Nano (requires Chrome 127+)

### 3. Add API Key

For DeepSeek, OpenAI, or Anthropic:
1. Get an API key from your chosen provider:
   - DeepSeek: https://platform.deepseek.com/api_keys
   - OpenAI: https://platform.openai.com/api-keys
   - Anthropic: https://console.anthropic.com/settings/keys
2. Paste the key in the settings page
3. Click "Save Settings"

For Chrome Built-in AI:
1. Requires Chrome 127+ with experimental AI features
2. Visit `chrome://flags/#prompt-api-for-gemini-nano` and enable it
3. Restart Chrome
4. No API key needed

## Usage

### Basic Extraction

1. Navigate to any recipe webpage
2. Click the extension icon in your toolbar
3. Click "Extract Recipe" button
4. Wait for AI processing (usually 2-5 seconds)
5. Review the formatted recipe
6. Click "Copy to Clipboard" to copy the markdown

### Selection-Based Extraction (Recommended)

For better accuracy on pages with lots of content:
1. Select the recipe text on the page (click and drag)
2. Click the extension icon
3. Click "Extract Recipe"
4. The extension will only process your selection

## Output Format

The extension generates clean markdown with:

```markdown
# Recipe Title

## Ingredients
| Amount | Ingredient |
|--------|------------|
| 2 cups | flour |
| 1 tsp | salt |

## Instructions
1. Mix flour (2 cups) with salt (1 tsp) in a bowl
2. Add water and stir until combined
```

## Files

- `manifest.json` - Extension configuration (Manifest V3)
- `popup.html/js` - Main UI and extraction logic
- `llm.js` - LLM abstraction layer for API calls
- `settings.html/js` - Settings page for provider and API key management
- `content.js` - Page content extraction script
- `icon16.png`, `icon48.png`, `icon128.png` - Extension icons
- `README.md` - This file

## Architecture

The extension uses a simple, direct processing flow:

1. **Content Extraction** (`content.js`):
   - Prioritizes user selection
   - Extracts JSON-LD structured data if available
   - Detects common recipe plugins
   - Cleans content to remove ads and navigation

2. **LLM Processing** (`llm.js` + `popup.js`):
   - Single comprehensive prompt sent to LLM
   - LLM generates formatted markdown directly
   - No intermediate JSON parsing or post-processing

3. **Provider Abstraction** (`llm.js`):
   - `callLLM(systemPrompt, userPrompt)` routes to appropriate provider
   - Handles API authentication and error handling
   - Consistent interface across all providers

## Troubleshooting

### "AI processing error: Chrome Prompt API not available"
- Chrome Built-in AI is not enabled or available
- Solution: Switch to DeepSeek, OpenAI, or Anthropic in settings

### "API error: 401" or "Invalid API key"
- API key is missing or incorrect
- Solution: Check your API key in settings, ensure it starts with correct prefix (sk- for OpenAI, etc.)

### "Your credit balance is too low"
- Your API provider account has no credits
- Solution: Add credits to your account or switch to a different provider

### Empty or poor results
- Page may not have clear recipe structure
- Solution: Try selecting just the recipe text before clicking "Extract Recipe"

### Extension not loading
- Check `chrome://extensions/` for error messages
- Ensure all files are present in the directory
- Try removing and re-adding the extension

## Privacy & Security

- API keys are stored locally using `chrome.storage.sync`
- Keys sync across your Chrome profile but never leave your browser except when calling the chosen API
- Extension requires `activeTab` permission (only accesses current page when you click the icon)
- No data is collected or sent to third parties beyond your chosen LLM provider

## Development

To modify the extension:

1. Edit the relevant files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension card
4. Test your changes

Key extension points:
- **Change LLM prompt**: Edit `systemPrompt` in `popup.js::processWithAI()`
- **Add new provider**: Add function in `llm.js` and update `callLLM()` switch
- **Modify content extraction**: Edit selectors and logic in `content.js`
- **Update UI**: Modify `popup.html` and `settings.html`

## Version History

- **1.3.0**: Added multiple LLM providers, settings page, simplified to single-prompt approach
- **1.2.0**: Added text selection support
- **1.1.0**: Initial release with Chrome Built-in AI

## License

MIT License - feel free to modify and distribute
