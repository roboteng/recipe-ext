# Recipe Extractor Chrome Extension

A Chrome extension that extracts recipe information from web pages and formats it as markdown tables using Chrome's built-in AI Prompt API.

## Setup

1. **Get Chrome Prompt API Access**: 
   - You need Chrome 127+ with experimental AI features enabled
   - Visit `chrome://flags/#prompt-api-for-gemini-nano` and enable it
   - You may need to sign up for the origin trial and get a trial token

2. **Update Manifest**:
   - Replace `YOUR_TRIAL_TOKEN_HERE` in `manifest.json` with your actual trial token from the Chrome AI origin trial

3. **Load Extension**:
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked" and select this directory

## Usage

1. Navigate to any recipe webpage
2. Click the extension icon in your toolbar
3. Click "Extract Recipe" button
4. The extension will:
   - Extract the page content
   - Process it with Chrome's AI
   - Format as markdown with ingredient tables and numbered steps
5. Copy the result to your clipboard

## Features

- **Smart Content Extraction**: Targets recipe-specific HTML elements
- **AI-Powered Processing**: Uses Chrome's built-in Gemini Nano model
- **Markdown Formatting**: Ingredients in tables, steps with amounts
- **Fallback Processing**: Works even if AI is unavailable
- **Clean UI**: Simple popup interface

## Files

- `manifest.json` - Extension configuration
- `popup.html/js` - Main UI and logic
- `content.js` - Page content extraction
- `README.md` - This file

## Troubleshooting

- **"Chrome Prompt API not available"**: Ensure you have Chrome 127+ and experimental features enabled
- **Empty results**: Try different recipe websites or check if the page has clear recipe structure
- **No extraction**: Make sure the content script has permission to run on the page