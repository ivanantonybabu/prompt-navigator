# Prompt Navigator Local

A lightweight Chrome extension for navigating long ChatGPT conversations. Quickly find, search, and jump to previous prompts using a compact, full-height sidebar — without uploading conversation data to a server.

![Version](https://img.shields.io/badge/version-1.2.0-2563eb)
![Manifest](https://img.shields.io/badge/Manifest-V3-16a34a)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-f7df1e?logo=javascript&logoColor=black)
![Privacy](https://img.shields.io/badge/processing-local-64748b)

## Overview

Long AI conversations become increasingly difficult to navigate, particularly when they contain extensive technical discussions, research, or code. Prompt Navigator Local provides a searchable index of user prompts directly alongside the conversation.

Instead of relying exclusively on the messages currently visible in the page, the extension can scan through available conversation history and retain previously discovered prompts in memory. This makes it possible to navigate older sections without repeatedly searching through long AI-generated responses.

<!-- Optional: Add a screenshot using ![Prompt Navigator in action](docs/screenshot.png) after adding the actual screenshot to the repository. -->

## Features

- **Prompt index:** Numbered, compact previews of user prompts in chronological order.
- **Full-chat scanning:** Discover older messages that ChatGPT loads as the conversation is scrolled.
- **Auto-scan:** Automatically start indexing when a conversation is opened; can be disabled.
- **In-memory caching:** Retain indexed prompts even when ChatGPT removes their elements from the rendered page.
- **One-click navigation:** Jump directly to a loaded prompt or attempt to locate and reload an older cached prompt.
- **Instant search:** Filter the entire indexed prompt list by keyword.
- **Fit-to-screen mode:** Automatically adjust row heights to maximize the number of visible prompts.
- **Resizable sidebar:** Drag to adjust the panel width or collapse it when not needed.
- **Appearance settings:** Light, dark, and system-based themes.
- **Adaptive message detection:** Multiple detection methods, manual calibration, and structural diagnostics for alternate ChatGPT layouts.
- **Local processing:** No external API, account registration, backend server, or subscription required.

## Installation

The extension is currently distributed as source code and can be installed locally using Chrome Developer Mode.

1. Download this repository using **Code → Download ZIP**, or clone it to your computer.
2. Extract the ZIP file to a permanent directory.
3. Open Google Chrome and enter `chrome://extensions` in the address bar.
4. Enable **Developer mode**.
5. Click **Load unpacked**.
6. Select the directory that contains `manifest.json`.
7. Open [ChatGPT](https://chatgpt.com/) and refresh the page.

The Prompt Navigator sidebar should appear on the right side of the conversation.

> To update an existing installation, replace the extension files with the latest version and click **Reload** on its Chrome Extensions card. Refresh ChatGPT afterward. Disable previously installed copies to avoid conflicts.

## Usage

| Control | Description |
|---|---|
| **Scan full chat** | Scan available conversation history and index older prompts. |
| **Auto-scan** | Enable or disable automatic full-chat scanning. |
| **Stop** | Cancel the current scan or cached-prompt lookup. |
| **Prompt entry** | Jump to the corresponding user message. |
| **Search** | Filter prompts by text. |
| **Fit** | Switch between automatically compressed and regular-height rows. |
| **Refresh (↻)** | Reindex currently loaded messages without discarding the cached index. |
| **Theme** | Select system, light, or dark appearance. |
| **Resize handle** | Drag the sidebar's left edge to adjust its width. |
| **Close (×)** | Collapse the sidebar; click **Prompts** to reopen it. |

During scanning, the interface displays both the number of indexed prompts and the number currently loaded by ChatGPT. The extension attempts to restore the original reading position after the scan.

You can stop a scan at any time. Scrolling, clicking, or typing outside the sidebar also cancels the active operation.

## Technical Architecture

The extension uses Chrome Manifest V3 and vanilla JavaScript, with no build step, frameworks, runtime package dependencies, or external backend.

```text
prompt-navigator/
├── manifest.json           # Chrome extension configuration
├── navigator.js            # Sidebar UI, detection, scanning and navigation
├── history-core.js         # Ordered prompt index and cache management
├── tests/
│   └── history.test.cjs    # Automated index and scanning simulations
└── README.md
```

### How it works

1. A content script runs on supported ChatGPT domains.
2. User messages are identified using structural attributes, message controls, or visual fallback detection.
3. Detected prompts are added to an ordered in-memory index.
4. Full-chat scanning moves through available conversation scroll positions, discovering messages that are lazily loaded.
5. Previously indexed entries remain in the sidebar when they are no longer mounted in the page.
6. Selecting an entry scrolls to the corresponding message or attempts to locate it again if unloaded.

A mutation observer and periodic checks help keep the index up to date as new prompts appear.

## Privacy

Prompt Navigator Local is designed to process conversation content entirely within the browser.

| Data or operation | Handling |
|---|---|
| Conversation text | Read from the currently opened ChatGPT page |
| Indexed prompts | Temporarily held in memory |
| Display preferences | Stored in local browser storage |
| External network requests | None initiated by the extension |
| API keys | Not required |
| Third-party tracking or analytics | None implemented |
| Account credentials | Not collected by the extension |

The conversation index is reset when navigating to another chat or refreshing the page. The extension requests access to ChatGPT domains rather than unrelated websites.

## Testing

Run the automated tests with Node.js from the extension directory:

```bash
node --test tests/history.test.cjs
```

The test suite covers ordered cache merging, duplicate prompt handling, virtualized message windows, simulated lazy loading, locating older prompts, and cancellation. Seven automated tests passed for version 1.2.0. The extension has also worked in the author's own ChatGPT session; broader live-browser compatibility testing is still needed.

No npm installation is required.

## Troubleshooting

**Older prompts are missing:** Click **Scan full chat** and allow it to reach the available scroll limits. A scan can take longer for extensive conversations.

**Zero prompts are detected:** Click **Detect from a prompt**, then select the text inside a visible user message. If this does not work, copy the detector diagnostics and include them when reporting an issue. The diagnostics contain structural selector counts, not prompt text.

**An older prompt does not jump correctly:** Rescan the conversation so its position can be discovered again.

**The sidebar does not appear after installation:** Ensure the extension is enabled, refresh ChatGPT, and disable conflicting navigation extensions.

## Known Limitations

- Only messages made available through the ChatGPT webpage can be indexed; a finished scan does not guarantee complete server-side history.
- ChatGPT interface changes may affect detection and navigation.
- Very long conversations may require additional scrolling even in fit-to-screen mode.
- Identical prompts can occasionally be merged when stable message IDs are unavailable.
- Refresh the page after editing or switching conversation branches to clear stale index entries.
- The sidebar overlays the right portion of the page.
- ChatGPT Projects are supported where they use compatible conversation markup. Claude and Gemini are not currently supported.

## Roadmap

- [ ] Improve compatibility across ChatGPT interface variants.
- [ ] Improve sidebar integration without covering conversation content.
- [ ] Add prompt bookmarking and custom labels.
- [ ] Add configurable keyboard shortcuts.
- [ ] Explore local conversation export.
- [ ] Explore support for other AI conversation platforms.

## Contributing

Feedback, bug reports, and suggestions are welcome. When reporting an issue, include the extension version, browser version, steps to reproduce, and relevant detector diagnostics. Remove private conversation content from screenshots and reports.

## Author

**Ivan Antony Babu**

GitHub: [@ivanantonybabu](https://github.com/ivanantonybabu)

---

Prompt Navigator Local is an independent browser extension and is not affiliated with, endorsed by, or an official product of OpenAI or Google. ChatGPT and Chrome are referenced only to describe compatibility.
