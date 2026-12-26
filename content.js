// Gemini Screen Maximizer
// Two independent features, each with a "currently hidden" flag and a
// keyboard shortcut stored in chrome.storage.sync:
//   - prompt: composer/input area  (default ⌘ ;)
//   - menus:  top bar + sidebar    (default ⌥ ;)
//
// Storage is the single source of truth. The popup toggle and the keyboard
// shortcut both flip the storage value; this script reacts to storage
// changes by adding/removing the hidden class on the page.
//
// Sending a message (Enter in the editor) auto-hides both features when
// auto-hide is on. Unlike the hidden flags, auto-hide is PER-TAB state: it
// lives only in this script (no storage), defaults ON, and the popup
// reads/writes the active tab's value via chrome.tabs.sendMessage.

(function() {
  'use strict';

  const HIDDEN_CLASS = 'gemini-ext-hidden';
  const TOPBAR_HIDDEN_CLASS = 'gemini-ext-topbar-hidden';

  let promptHidden = false;
  let menusHidden = false;
  let autoHideOnSubmit = true;
  let promptShortcut = { code: 'Semicolon', meta: true, ctrl: false, alt: false, shift: false };
  let menusShortcut = { code: 'Semicolon', meta: false, ctrl: false, alt: true, shift: false };

  function shortcutMatches(e, s) {
    return s
      && e.code === s.code
      && !!e.metaKey === !!s.meta
      && !!e.ctrlKey === !!s.ctrl
      && !!e.altKey === !!s.alt
      && !!e.shiftKey === !!s.shift;
  }

  // Is the keydown target something the user is already typing into (the
  // editor, a search box, etc.)? If so, "start typing to reveal" must NOT
  // fire — they're typing on purpose somewhere else.
  function isEditableTarget(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  // A plain printable keystroke — a single character with no command
  // modifiers (Shift is allowed, for capitals/symbols). Filters out Enter,
  // Tab, arrows, Escape, F-keys, and every shortcut combo.
  function isTypingKey(e) {
    return e.key
      && e.key.length === 1
      && !e.metaKey && !e.ctrlKey && !e.altKey;
  }

  // Gemini's composer is a Quill editor inside <rich-textarea>. Anchor on that
  // first: other surfaces can carry their own role=textbox.
  function findInputElement() {
    return document.querySelector('rich-textarea .ql-editor')
        || document.querySelector('[role="textbox"][aria-label*="prompt"]')
        || document.querySelector('[role="textbox"]');
  }

  // Walk up from the contenteditable to its INPUT-CONTAINER (custom element)
  // or .input-area-container wrapper, whichever appears first.
  function findInputContainer() {
    const input = findInputElement();
    if (!input) return null;
    let current = input;
    for (let i = 0; i < 15 && current; i++) {
      const tagName = current.tagName?.toLowerCase() || '';
      const classes = current.className || '';
      if (tagName === 'input-container' || classes.includes('input-area-container')) {
        return current;
      }
      current = current.parentElement;
    }
    return null;
  }

  // The "menus" feature covers everything chrome-like above and beside the
  // conversation: Gemini's top-bar actions, the side-nav toggle, the Google
  // One Bar, and the actual <bard-sidenav> sidebar.
  function findTopBarElements() {
    const out = [];
    const topBarActions = document.querySelector('top-bar-actions');
    if (topBarActions) out.push(topBarActions);
    const sideNavMenu = document.querySelector('.side-nav-menu-button');
    if (sideNavMenu) out.push(sideNavMenu);
    const googleOneBar = document.querySelector('.boqOnegoogleliteOgbOneGoogleBar');
    if (googleOneBar) out.push(googleOneBar);
    const bardSidenav = document.querySelector('bard-sidenav');
    if (bardSidenav) out.push(bardSidenav);
    return out;
  }

  // Editor text as of the moment the prompt was hidden. While the prompt is
  // hidden the user can't type into it, so this stays valid — which makes it a
  // reliable "did the site already insert this keystroke?" baseline. See
  // handleKeyDown. hiddenEditorNode is the node it was read from, so SPA
  // navigation (which rebuilds the editor) can be told apart from the editor
  // merely changing content.
  let hiddenEditorText = '';
  let hiddenEditorNode = null;

  function editorText() {
    const editor = findInputElement();
    return editor ? editor.textContent : '';
  }

  function snapshotHiddenEditor() {
    hiddenEditorNode = findInputElement();
    hiddenEditorText = hiddenEditorNode ? hiddenEditorNode.textContent : '';
  }

  function applyPromptHidden(hidden) {
    const container = findInputContainer();
    if (container) container.classList.toggle(HIDDEN_CLASS, hidden);
    document.body.classList.toggle('gemini-ext-input-hidden', hidden);
    if (hidden) {
      snapshotHiddenEditor();
    } else {
      // Synchronous: a keystroke or paste that triggered the reveal is
      // inserted right after this returns.
      findInputElement()?.focus();
    }
  }

  function applyMenusHidden(hidden) {
    findTopBarElements().forEach(el => el.classList.toggle(TOPBAR_HIDDEN_CLASS, hidden));
    // On <html>, not <body>: early.js sets it at document_start, before <body>
    // exists, so the menus never paint on load.
    document.documentElement.classList.toggle('gemini-topbar-hidden', hidden);
  }

  // Un-hide the prompt right now, without waiting on the async storage
  // round-trip, so a keystroke/paste that triggered the reveal isn't dropped.
  // Storage is still updated, to keep the popup and other tabs in sync.
  function revealPromptNow() {
    promptHidden = false;
    applyPromptHidden(false); // un-hides and focuses the editor
    chrome.storage.sync.set({ prompt_hidden: false });
    return findInputElement();
  }

  // Prompt hidden + ⌘V → reveal the prompt and route the paste into it, by
  // re-dispatching it at the editor with the original clipboardData. Quill and
  // Gemini's upload handler then take text and images as usual. If a site
  // listener that ran before ours already claimed the paste, only reveal, so
  // it isn't pasted twice.
  function handlePaste(event) {
    if (!promptHidden || isEditableTarget(event.target)) return;
    if (!event.clipboardData) return;
    const siteHandled = event.defaultPrevented;
    event.preventDefault();
    event.stopPropagation();
    const editor = revealPromptNow();
    if (editor && !siteHandled) {
      editor.dispatchEvent(new ClipboardEvent('paste', {
        clipboardData: event.clipboardData,
        bubbles: true,
        cancelable: true,
      }));
    }
  }

  function handleKeyDown(event) {
    if (shortcutMatches(event, promptShortcut)) {
      event.preventDefault();
      event.stopPropagation();
      chrome.storage.sync.set({ prompt_hidden: !promptHidden });
      return;
    }

    if (shortcutMatches(event, menusShortcut)) {
      event.preventDefault();
      event.stopPropagation();
      chrome.storage.sync.set({ menus_hidden: !menusHidden });
      return;
    }

    // Prompt hidden + the user just starts typing (into nothing, since the
    // editor is hidden) → reveal the prompt and make sure the keystroke lands
    // in it. Swallow this event and reveal synchronously (don't wait on the
    // async storage round-trip) so the character isn't dropped.
    //
    // Only insert if the site didn't already: compare the editor against its
    // contents at hide time. Gemini doesn't route stray keystrokes into the
    // composer today, but claude.ai started to, which doubled the character.
    if (promptHidden && isTypingKey(event) && !isEditableTarget(event.target)) {
      event.preventDefault();
      event.stopPropagation();
      const ch = event.key;
      const alreadyInserted = editorText() !== hiddenEditorText;
      const editor = revealPromptNow();
      if (editor && !alreadyInserted) {
        // execCommand fires real input events, so Quill's model stays in sync.
        document.execCommand('insertText', false, ch);
      }
      return;
    }

    // Enter (without modifiers) in the editor = message send → auto-hide both
    // (when the popup's auto-hide toggle is on).
    // Small delay so the message actually leaves before we hide the composer.
    if (autoHideOnSubmit
        && event.key === 'Enter' && !event.shiftKey && !event.metaKey && !event.altKey && !event.ctrlKey) {
      const input = findInputElement();
      if (input && input.contains(event.target)) {
        setTimeout(() => {
          const patch = {};
          if (!promptHidden) patch.prompt_hidden = true;
          if (!menusHidden) patch.menus_hidden = true;
          if (Object.keys(patch).length) chrome.storage.sync.set(patch);
        }, 150);
      }
    }
  }

  // After SPA navigation the elements are rebuilt; reapply the hidden state.
  function reapplyHiddenClasses() {
    if (promptHidden) {
      const container = findInputContainer();
      if (container && !container.classList.contains(HIDDEN_CLASS)) {
        container.classList.add(HIDDEN_CLASS);
      }
      // Re-baseline only when navigation replaced the editor node. Re-reading
      // it on every tick could absorb a character the site just inserted.
      if (findInputElement() !== hiddenEditorNode) snapshotHiddenEditor();
    }
    if (menusHidden) {
      findTopBarElements().forEach(el => {
        if (!el.classList.contains(TOPBAR_HIDDEN_CLASS)) {
          el.classList.add(TOPBAR_HIDDEN_CLASS);
        }
      });
    }
  }

  function setupObserver() {
    const observer = new MutationObserver(() => {
      if (promptHidden || menusHidden) reapplyHiddenClasses();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return observer;
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (typeof changes.prompt_hidden?.newValue === 'boolean') {
      promptHidden = changes.prompt_hidden.newValue;
      applyPromptHidden(promptHidden);
    }
    if (typeof changes.menus_hidden?.newValue === 'boolean') {
      menusHidden = changes.menus_hidden.newValue;
      applyMenusHidden(menusHidden);
    }
    if (changes.prompt_shortcut?.newValue) promptShortcut = changes.prompt_shortcut.newValue;
    if (changes.menus_shortcut?.newValue) menusShortcut = changes.menus_shortcut.newValue;
  });

  // Per-tab auto-hide: the popup asks for / sets this tab's value.
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'get_auto_hide') {
      sendResponse({ value: autoHideOnSubmit });
    } else if (msg?.type === 'set_auto_hide') {
      autoHideOnSubmit = !!msg.value;
      sendResponse({ value: autoHideOnSubmit });
    }
  });

  async function init() {
    // Every new page load starts with the prompt visible and the menus hidden.
    // Written through storage so the popup and other open tabs stay in sync,
    // and applied directly too: storage.onChanged only fires on an actual
    // change, so it stays silent when menus_hidden is already true.
    promptHidden = false;
    menusHidden = true;
    chrome.storage.sync.set({ prompt_hidden: false, menus_hidden: true });
    applyMenusHidden(true);

    const res = await chrome.storage.sync.get(['prompt_shortcut', 'menus_shortcut']);
    if (res.prompt_shortcut) promptShortcut = res.prompt_shortcut;
    if (res.menus_shortcut) menusShortcut = res.menus_shortcut;

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('paste', handlePaste, true);
    setupObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
