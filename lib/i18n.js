/* Bimafy Marine Calculator — translation helper (window.MarineI18n), shared by the page and the tests.

   English is the source text everywhere. A language pack (data/i18n-bn.js) is a dictionary from the
   English text to the translation, plus a few patterns for sentences that carry numbers. Anything the
   pack does not know is shown in English, so a missing entry never breaks the page.

   translate(s) tries, in order:
     1. the exact text (then the same text ignoring capitals)
     2. the patterns (their captured parts are translated too)
     3. "part · part · part": each part on its own
     4. a known sentence followed by more text (e.g. a cover description plus " Adds theft…")
   Numbers are never changed. */

(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MarineI18n = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function createTranslator(pack) {
    const dict = pack.DICT || {};
    const patterns = pack.PATTERNS || [];
    const has = (k) => Object.prototype.hasOwnProperty.call(dict, k);
    const lower = new Map();
    Object.keys(dict).forEach((k) => { if (!lower.has(k.toLowerCase())) lower.set(k.toLowerCase(), dict[k]); });
    // Whole sentences that may have more text after them, longest first
    const sentenceKeys = Object.keys(dict).filter((k) => /[.:]$/.test(k) && k.length > 15).sort((a, b) => b.length - a.length);

    function lookup(t) {
      if (has(t)) return dict[t];
      const l = lower.get(t.toLowerCase());
      if (l !== undefined) return l;
      for (let i = 0; i < patterns.length; i++) {
        const re = patterns[i][0], rep = patterns[i][1];
        const m = t.match(re);
        if (m && m[0] === t) return rep.replace(/\$(\d)/g, (x, n) => translate(m[Number(n)] || ""));
      }
      return null;
    }

    function translate(s) {
      if (s === null || s === undefined) return "";
      const text = String(s);
      const t = text.trim();
      if (!t) return text;
      const found = lookup(t);
      if (found !== null) return found;
      if (t.includes(" · ")) {
        const parts = t.split(" · ");
        const done = parts.map(translate);
        if (done.some((p, i) => p !== parts[i])) return done.join(" · ");
      }
      for (let i = 0; i < sentenceKeys.length; i++) {
        const k = sentenceKeys[i];
        if (t.length > k.length && t.startsWith(k)) {
          const rest = t.slice(k.length).trim();
          const restDone = translate(rest);
          if (restDone !== rest) return dict[k] + " " + restDone;
        }
      }
      return text;
    }

    translate.has = (s) => s !== null && s !== undefined && (has(String(s).trim()) || lookup(String(s).trim()) !== null);
    return translate;
  }

  // Bengali script (used by the tests to check a text really was translated)
  function isBengali(s) { return /[\u0980-\u09FF]/.test(String(s || "")); }

  return { createTranslator, isBengali };
});
