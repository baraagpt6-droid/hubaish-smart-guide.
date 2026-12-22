'use strict';
(() => {
  const PHONE_PATTERN = /\+\d(?:[\d \t().-]{5,18}\d)/g;
  const SKIP_SELECTOR = 'bdi[dir="ltr"],.phone-ltr,script,style,textarea,input,select,option,code,pre,[contenteditable="true"]';

  function markLink(link) {
    if (!(link instanceof Element)) return;
    const href = String(link.getAttribute('href') || '').toLowerCase();
    if (!href.startsWith('tel:') && !href.includes('wa.me/')) return;
    link.dir = 'ltr';
    link.classList.add('phone-ltr');
    link.style.unicodeBidi = 'isolate';
  }

  function wrapTextNode(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE || !node.nodeValue) return;
    const parent = node.parentElement;
    if (!parent || parent.closest(SKIP_SELECTOR)) return;

    const text = node.nodeValue;
    PHONE_PATTERN.lastIndex = 0;
    const matches = [...text.matchAll(PHONE_PATTERN)];
    if (!matches.length) return;

    const fragment = document.createDocumentFragment();
    let cursor = 0;
    for (const match of matches) {
      const start = match.index ?? 0;
      if (start > cursor) fragment.append(document.createTextNode(text.slice(cursor, start)));
      const number = document.createElement('bdi');
      number.className = 'phone-ltr';
      number.dir = 'ltr';
      number.style.unicodeBidi = 'isolate';
      number.textContent = match[0].trim();
      fragment.append(number);
      cursor = start + match[0].length;
    }
    if (cursor < text.length) fragment.append(document.createTextNode(text.slice(cursor)));
    node.replaceWith(fragment);
  }

  function scan(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) {
      wrapTextNode(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;

    if (root instanceof Element) markLink(root);
    root.querySelectorAll?.('a[href^="tel:"],a[href*="wa.me/"]').forEach(markLink);

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || parent.closest(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
        PHONE_PATTERN.lastIndex = 0;
        return PHONE_PATTERN.test(node.nodeValue || '')
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      }
    });
    const pending = [];
    while (walker.nextNode()) pending.push(walker.currentNode);
    pending.forEach(wrapTextNode);
  }

  function init() {
    if (!document.body) return;
    scan(document.body);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') scan(record.target);
        for (const node of record.addedNodes || []) scan(node);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener('hubaish:live-content-updated', () => scan(document.body));
    window.addEventListener('hubaish:languagechange', () => scan(document.body));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
