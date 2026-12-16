export const KEEP_TEXT_URL = '/_feega/keep-text.js';
export const KEEP_TEXT_FILE = `public${KEEP_TEXT_URL}`;
export const KEEP_TEXT_TAG = `<script is:inline src="${KEEP_TEXT_URL}"></script>`;

const BREAKPOINT_MARKER = 'data-breakpoint-id=';
const RUNTIME_ROOT_ID = 'container';
const APPLY_EVERY_MS = 250;
const WATCH_FOR_MS = 8000;

export const KEEP_TEXT_SCRIPT = `(function () {
var root = document.getElementById('${RUNTIME_ROOT_ID}');
if (!root) { return; }
var keyOf = function (el) { return el.getAttribute('data-breakpoint-id'); };
var drawnIn = function () { return Array.prototype.filter.call(root.children, keyOf); };
var copies = {};
drawnIn().forEach(function (el) { copies[keyOf(el)] = el.cloneNode(true); });
var skipped = /^(script|style|noscript|svg)$/i;
var parts = function (el) { return Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()); }); };
var restore = function (live, source) {
  if (live.nodeType === 3) { if (live.textContent !== source.textContent) { live.textContent = source.textContent; } return; }
  if (live.nodeType !== 1 || live.tagName !== source.tagName || skipped.test(live.tagName)) { return; }
  Array.prototype.forEach.call(source.attributes, function (a) { if (a.name.indexOf('data-feega-') === 0 && !live.hasAttribute(a.name)) { live.setAttribute(a.name, a.value); } });
  var liveParts = parts(live);
  var sourceParts = parts(source);
  if (liveParts.length !== sourceParts.length) { return; }
  liveParts.forEach(function (part, i) { restore(part, sourceParts[i]); });
};
var started = Date.now();
var kept = new WeakSet();
var observer;
var pending = false;
var apply = function () {
  pending = false;
  observer.disconnect();
  var early = Date.now() - started < ${WATCH_FOR_MS};
  drawnIn().forEach(function (el) {
    var source = copies[keyOf(el)];
    if (source && (early || !kept.has(el))) { restore(el, source); }
    kept.add(el);
  });
  watch();
};
var watch = function () { observer.observe(root, { childList: true, subtree: true, characterData: true }); };
observer = new MutationObserver(function () { if (!pending) { pending = true; setTimeout(apply, ${APPLY_EVERY_MS}); } });
pending = true;
setTimeout(apply, ${APPLY_EVERY_MS});
})();`;

export const withKeepText = (html: string): string => (html.includes(BREAKPOINT_MARKER) ? html.replace(/<\/body>/i, `${KEEP_TEXT_TAG}</body>`) : html);
