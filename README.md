# Screen Maximizer for Gemini

A Chrome extension that hides the interface around a [Gemini](https://gemini.google.com) conversation. One keyboard shortcut toggles the prompt box and another toggles the sidebar and menus.

| Before | Prompt box and menus hidden |
|---|---|
| ![A Gemini conversation with the sidebar, top bar, and prompt box visible](store/screenshot-1.jpg) | ![The same conversation with only the text visible](store/screenshot-3.jpg) |

## Shortcuts

| Default (macOS) | Action |
|---|---|
| `⌘ ;` | Hide or show the prompt box |
| `⌥ ;` | Hide or show the sidebar and menus |

To change a shortcut, click it in the extension's popup and type a new combination. On Windows and Linux the prompt box default uses the Windows key, so set a different one there.

<img src="assets/popup.png" alt="Extension popup with shortcuts and toggles" width="360">

## How it behaves

The menus start hidden on every page load, and the conversation widens to use the space. `⌥ ;` brings them back.

Pressing Enter to send a message hides both the prompt box and the menus. To write the next one, start typing or paste. The prompt box reappears with the text or image in it. Auto-hide starts on, and the popup can turn it off for a single tab.

The disclaimer under the prompt box and the fades at the edges of the conversation are always removed.

## Installation

Install it from the [Chrome Web Store](https://chromewebstore.google.com/detail/modjgfmgkbcempkgfhmoffialnjgmbef), or load it from source:

1. Clone or download this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the repository folder.

## How it works

The extension is plain JavaScript and CSS on Manifest V3, with no dependencies or build step.

- `early.js` runs before the page renders, so the menus stay hidden during loading.
- `content.js` finds the parts of the page to hide and handles the shortcuts. It watches for DOM changes and reapplies the hidden state when Gemini rebuilds the page.
- `content.css` hides the marked elements and gives their space to the conversation.
- `popup.html` and `popup.js` make up the popup. `service_worker.js` tints the toolbar icon while something is hidden.

Gemini's page structure changes without notice, and a redesign can break a shortcut until the selectors in `content.js` are updated.

## Privacy policy

Screen Maximizer for Gemini does not collect, transmit, sell, or share any user data.

- It runs only on `gemini.google.com` pages. It makes no network requests.
- It does not store or transmit your conversations or any page content. While the prompt box is hidden, it checks the text in the box so that a keystroke is not entered twice, and it passes what you type or paste to the box. This happens in the page, and nothing is saved.
- It stores your shortcuts and whether the prompt box and menus are hidden. These are kept in Chrome's extension storage (`chrome.storage.sync`), which Chrome syncs to your Google account if you have extension sync turned on.
- It has no analytics, tracking, third-party services, or remote code.

If you have a privacy question, please open an issue on this repository.

## Credits

Developed by Ian Kahn, using [Claude Code](https://claude.com/claude-code). This is an unofficial project and is not affiliated with Google.

## License

[MIT](LICENSE)
