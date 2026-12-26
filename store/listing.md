# Chrome Web Store listing

Everything to paste into the Developer Dashboard forms. Fields below map 1:1
to the dashboard.

**Status**: 1.3.0 submitted 2026-12-25; 1.2.0 was still the live version that night.
Item ID `modjgfmgkbcempkgfhmoffialnjgmbef`; listing URL:
https://chromewebstore.google.com/detail/modjgfmgkbcempkgfhmoffialnjgmbef

## Store listing tab

**Name** (comes from manifest.json on upload)

> Screen Maximizer for Gemini

**Summary** (comes from manifest.json `description`, max 132 chars)

> Hide the prompt box, sidebar, and menus on gemini.google.com with keyboard shortcuts. Unofficial; not affiliated with Google.

**Description**

```
Reclaim your screen on gemini.google.com. Screen Maximizer for Gemini hides
the interface around your conversation so the content gets the whole window.

FEATURES

- Hide the prompt box with one shortcut, so a finished conversation reads
  like a document
- Hide the sidebar, top bar, and account bar with another, and the
  conversation widens to fill the window. Every page load starts this way
- Start typing or paste while the prompt box is hidden, and it comes back
  with your text or image in it
- Auto-hide after send: sending a message tucks everything away so the
  response is front and center. Per-tab and adjustable from the popup
- Rebindable shortcuts: click a shortcut in the popup and type a new combo
- The toolbar icon is tinted while something is hidden, grey when not

DEFAULT SHORTCUTS

- Cmd+; toggles the prompt box (on Windows, set your own in the popup, for
  example Ctrl+;)
- Option+; (Alt+; on Windows) toggles the sidebar and menus

Restoring the prompt box refocuses the editor so you can keep typing
immediately.

PRIVACY

No data collection, no analytics, no network requests. The extension only
runs on gemini.google.com and only stores your shortcut bindings and toggle
states.
Privacy policy: https://github.com/lemur1905/gemini-screen-maximizer#privacy-policy

This is an unofficial extension and is not affiliated with or endorsed by
Google. Gemini is a trademark of Google LLC. Source code:
https://github.com/lemur1905/gemini-screen-maximizer
```

**Category**: Tools (or Productivity)

**Language**: English

**Store icon**: upload `store/icon-128.png` (128x128, art inset to 96x96 with
transparent padding per CWS guidance).

**Screenshots**: upload the three 1280x800 JPEGs in `store/` (the store
rejects PNGs with an alpha channel, so these are JPEGs):

- `screenshot-1.jpg` — before: normal Gemini with sidebar, top bar, prompt
- `screenshot-2.jpg` — menus hidden (Option+;), chat expands to full width
- `screenshot-3.jpg` — fully maximized: prompt also hidden (Cmd+;)

Up to 5 are allowed; these show the before → after progression.

## Privacy tab

**Single purpose description**

> Hides gemini.google.com interface elements (prompt box, sidebar, menus) via keyboard shortcuts to maximize screen space for the conversation.

**Permission justifications**

- `storage`: Saves the user's custom keyboard shortcut bindings and the
  current hidden/visible toggle states so they sync across the popup, the
  page, and the toolbar icon.
- Host permission `https://gemini.google.com/*`: The extension's single
  purpose is to hide interface elements on Gemini; the content script must
  run there to do so. It runs on no other site.

**Data usage disclosures**: check "no data collected" for every category.

**Remote code**: No, all code is packaged.

## Distribution tab

- Visibility: Public, or Unlisted if you prefer install-by-link only.
- Regions: all.

## Packaging

Build the upload zip from the repo root:

```sh
python3 ../claudemaximizer_extension/store/package.py
```

Upload the zip on the dashboard's Package tab. Bump `version` in
manifest.json before every new upload.
