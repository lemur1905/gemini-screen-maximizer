// Gemini Screen Maximizer - first-paint guard
// Runs at document_start, before gemini.google.com renders anything. Menus
// default to hidden on every page load, but content.js only runs at
// document_idle, so without this the sidebar and top bar would paint for a
// moment first. Putting the class on <html> lets content.css hide them from
// the very first paint. content.js owns the class from then on (⌥ ; toggles it).
document.documentElement.classList.add('gemini-topbar-hidden');
