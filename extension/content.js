(() => {
  'use strict';
  if (globalThis.__rastixContent160) return;
  globalThis.__rastixContent160 = true;
  // Keep editor handling purely CSS-based: no text/selection/DOM rewrites.
  const EDITOR = '#prompt-textarea, .ProseMirror, textarea, input, [contenteditable]:not([contenteditable="false"]), [role="textbox"]';
  const grok = location.hostname === 'grok.com';
  const grokScope = 'main, #grok-content-area, [role="main"], .message-bubble, .response-content-markdown, [data-message-id], .markdown, .prose';
  const BLOCK = 'p, li, h1, h2, h3, h4, h5, h6, blockquote, th, td, summary, dt, dd, [data-message-author-role="user"] .whitespace-pre-wrap';
  const LIST = 'ul, ol';
  const UI_TEXT = 'div, span, label, button, a, figcaption, [role="heading"]';
  const TARGET = `${BLOCK}, ${LIST}, ${UI_TEXT}`;
  const TEXT_SCOPE = grok ? grokScope : 'main, [data-message-author-role]';
  const INLINE_TEXT = 'span, b, strong, em, i, u, s, small, mark, a, abbr, bdi, bdo, sub, sup, br, code, kbd, samp';
  const UI_CONTROL = 'input, button, select, textarea, [role="checkbox"], [role="switch"], [role="radio"], [role="button"], svg, [data-icon], [role="img"]';
  const layoutClass = /(?:^|\s)(?:inline-flex|flex|inline-grid|grid)(?:\s|$)/;
  function directText(el) {
    for (const node of el.childNodes) if (node.nodeType === Node.TEXT_NODE && /\S/.test(node.nodeValue || '')) return true;
    return false;
  }
  function textSurface(el) {
    if (!el.matches(UI_TEXT) || !el.closest(TEXT_SCOPE) || el.matches(UI_CONTROL) && !el.matches('button')) return false;
    // Avoid changing direction on flex/grid rows, such as checkbox + label.
    if (layoutClass.test(el.getAttribute('class') || '') && el.childElementCount) return false;
    for (const child of el.children) {
      if (!child.matches(INLINE_TEXT) || child.matches(UI_CONTROL) || layoutClass.test(child.getAttribute('class') || '')) return false;
    }
    return directText(el) || el.childElementCount > 0;
  }
  function isBlock(el) {
    if (grok && !el.closest(TEXT_SCOPE)) return false;
    if (el.matches(BLOCK)) return true;
    if (!textSurface(el)) return false;
    // Let the enclosing sentence govern inline pieces; avoid splitting mixed text.
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (p.matches(BLOCK)) return false;
      if (textSurface(p)) return false;
      if (!p.matches(INLINE_TEXT)) break;
    }
    return true;
  }
  const IGNORE = (grok ? 'nav, aside, [role="navigation"], [data-composer-field], .katex-html, mjx-container, .MathJax, ' : '') + `${EDITOR}, pre, code, kbd, samp, svg, math, .katex, .katex-display, .monaco-editor, .cm-editor, [role="img"], [data-icon], .material-icons, [class*="material-symbols"], [data-vz-skip]`;
  const NESTED = new Set(['UL', 'OL', 'PRE', 'TABLE']);
  const DIR_ATTR = 'data-vz-dir';
  const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
  const LATIN = /[A-Za-z]/g;
  const FIRST_STRONG = /[A-Za-z\u0620-\u063F\u0641-\u064A\u066E-\u06D3\u06FA-\u06FC\u0750-\u077F\u08A0-\u08C8\uFB50-\uFDFF\uFE70-\uFEFC]/;
  const RTL_STRONG = /[^A-Za-z]/;
  const previous = new WeakMap();
  const cachedText = new WeakMap();
  const roots = new Set(), blocks = new Set(), lists = new Set();
  let scheduled = false;
  let scan = null;
  // Keep large inserts incremental; never scan the whole page from a scroll handler.
  function scanChunk(root) {
    if (!scan || scan.root !== root || !root.contains(scan.currentNode)) {
      scan = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
        acceptNode(node) {
          globalThis.__rxInspect?.(node);
          return node.matches(IGNORE) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        }
      });
      queueTarget(root);
    }
    for (let i = 0; i < 32; i++) {
      const node = scan.nextNode();
      if (!node || !root.contains(node)) {
        roots.delete(root);
        scan = null;
        break;
      }
      if (node.matches(TARGET)) queueTarget(node);
    }
  }

  function queueTarget(el) {
    if (!el || !el.isConnected || el.closest(IGNORE)) return;
    if (el.matches(BLOCK) || el.matches(UI_TEXT)) blocks.add(el);
    if (el.matches(LIST)) lists.add(el);
  }
  function queueAncestors(el) {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      if (node.matches(TARGET)) queueTarget(node);
      if (NESTED.has(node.tagName)) break;
    }
  }
  function queueRoot(el) {
    globalThis.__rxInspect?.(el);
    if (!el || !el.isConnected || el.closest(IGNORE)) return;
    // A pending ancestor already covers this subtree.
    for (let p = el; p; p = p.parentElement) if (roots.has(p) && p !== scan?.root) return;
    if (el.childElementCount) roots.add(el);
    else queueTarget(el);
  }
  function ownText(el) {
    const parts = [];
    function visit(node) {
      for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) parts.push(child.nodeValue || '');
        else if (child.nodeType === Node.ELEMENT_NODE && !NESTED.has(child.tagName) && !child.matches(IGNORE)) visit(child);
      }
    }
    visit(el);
    return parts.join('');
  }
  function setRtl(el, on) {
    if (on) {
      if (!previous.has(el)) previous.set(el, el.getAttribute('dir'));
      if (!el.hasAttribute(DIR_ATTR)) el.setAttribute(DIR_ATTR, '1');
      // An explicit dir excludes the subtree from an ancestor's dir=auto
      // calculation. Keep the native signal intact and use [data-vz-dir] CSS.
      if (el.getAttribute('dir') !== 'rtl' && !el.closest('[dir="auto" i]')) {
        el.setAttribute('dir', 'rtl');
      }
    } else if (previous.has(el)) {
      const original = previous.get(el);
      el.removeAttribute(DIR_ATTR);
      // Do not undo a direction subsequently set by the application.
      if (el.getAttribute('dir') === 'rtl') {
        if (original === null) el.removeAttribute('dir');
        else el.setAttribute('dir', original);
      }
      previous.delete(el);
    }
  }
  function fixBlock(el) {
    if (!el.isConnected || el.closest(IGNORE)) return;
    if (!isBlock(el)) { setRtl(el, false); cachedText.delete(el); return; }
    if (el.tagName === 'LI' && el.parentElement?.matches(LIST)) lists.add(el.parentElement);
    const text = ownText(el);
    if (cachedText.get(el) === text && (!previous.has(el) || el.getAttribute('dir') === 'rtl' || el.closest('[dir="auto" i]'))) return;
    cachedText.set(el, text);
    // Digits and punctuation alone should not turn an English sentence RTL.
    const letters = grok ? text.replace(/[^\p{L}]/gu, '') : text;
    const a = (letters.match(ARABIC) || []).length;
    const l = (text.match(LATIN) || []).length;
    const first = letters.match(FIRST_STRONG)?.[0];
    setRtl(el, a > 0 && ((first && RTL_STRONG.test(first)) || a / (a + l) >= 0.3));
  }
  function fixList(el) {
    if (!el.isConnected || el.closest(IGNORE)) return;
    let count = 0, rtl = 0;
    for (const child of el.children) if (child.tagName === 'LI') {
      count++;
      if (child.hasAttribute(DIR_ATTR) || child.getAttribute('dir') === 'rtl') rtl++;
    }
    // Be more aggressive: if any item is RTL, make the whole list RTL so markers move right.
    const shouldRtl = count > 0 && rtl > 0;
    setRtl(el, shouldRtl);
  }
  function take(set) {
    const item = set.values().next().value;
    set.delete(item);
    return item;
  }
  function flush() {
    scheduled = false;
    const start = performance.now();
    let work = 0;
    while ((roots.size || blocks.size || lists.size) && work < 120 && (work === 0 || performance.now() - start < 3)) {
      work++;
      if (blocks.size) fixBlock(take(blocks));
      else if (roots.size) {
        const root = roots.values().next().value;
        if (!root.isConnected || root.closest(IGNORE)) {
          roots.delete(root);
          scan = null;
          continue;
        }
        scanChunk(root);
      }
      else fixList(take(lists));
    }
    schedule();
  }
  function schedule() {
    if (scheduled || !(roots.size || blocks.size || lists.size)) return;
    scheduled = true;
    // Coalesce streaming mutations and yield between batches. No interval or polling.
    setTimeout(flush, 16);
  }
  function watch() {
    const observer = new MutationObserver(records => {
      for (const record of records) {
        const el = record.target.nodeType === Node.ELEMENT_NODE ? record.target : record.target.parentElement;
        if (el && record.type==='childList') globalThis.__rastixAmountsChanged?.(el);
        if (el) { const pre = el.closest("pre,.cm-editor,[data-rx-md],[data-rx-card],.language-markdown,.language-md,[data-language='markdown' i],[data-rx-source],.language-plaintext,.language-text"); if (pre) { globalThis.__rastixPlain?.(pre.closest("pre") || pre); continue; } if (el.hasAttribute("data-rx-card")) globalThis.__rastixPlain?.(el); }
        if (!el || el.closest(IGNORE)) continue;
        queueAncestors(el);
        if (record.type === 'childList') for (const added of record.addedNodes) {
          if (added.nodeType === Node.ELEMENT_NODE) queueRoot(added);
        }
      }
      schedule();
    });
    observer.observe(document.documentElement, {subtree: true, childList: true, characterData: true});
    queueRoot(document.body);
    schedule();
  }
  function init() {
    if (!document.body) return;
    if (grok) document.documentElement.classList.add('rastix-grok');
    document.documentElement.classList.add('vazir-on');
    watch();
  }
  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init, {once: true});
})();

// ChatGPT composer: only change an external stylesheet, never the editable DOM.
(() => {
  if (location.hostname === 'grok.com') return;
  const match = ':is(#prompt-textarea, .ProseMirror[contenteditable="true"], main [contenteditable="true"][role="textbox"], form [contenteditable="true"], [data-testid="composer"] [contenteditable="true"], main [contenteditable="true"]:not(article *,pre *,code *))';
  let editor;
  const prefix='html.vazir-on:not(.rastix-grok) ';
  const sheet = new CSSStyleSheet();
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  let last = '', pending = false;
  function sample(el) {
    if (el.tagName === 'TEXTAREA') return el.value.slice(0,512);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_ALL);
    let s = '';
    for (let i=0; i<32 && s.length<512; i++) {
      const n = walker.nextNode();
      if (!n) break;
      if (n.nodeType === 3) s += n.substringData(0,512-s.length);
    }
    return s;
  }
  function paint() {
    pending = false;
    if (!editor?.isConnected) editor=document.activeElement?.closest(match) || document.querySelector(match);
    if (!editor) return;
    let path='';
    for(let n=editor;n && n!==document.documentElement;n=n.parentElement) {
      if(n.id==='prompt-textarea') { path=' #prompt-textarea'+path; break; }
      let index=1;
      for(let prev=n.previousElementSibling;prev && index<=128;prev=prev.previousElementSibling) index++;
      if(index>128) { path=' '+match+':focus-within'; break; }
      path=' > '+n.localName+':nth-child('+index+')'+path;
    }
    const root=prefix.trimEnd()+path+match;
    const rtl = [], ltr = [];
    function classify(node, selector) {
      const s = sample(node);
      const fa = (s.match(/[ء-غف-يپچژکگیۀآ]/g)||[]).length;
      const en = (s.match(/[a-z]/gi)||[]).length;
      if (!fa && !en) return;
      const persian = fa && (fa*3 >= en || /^[^a-z]*[ء-غف-يپچژکگیۀآ]/i.test(s) ||
        /(?:^|\s)(و|رو|را|با|در|برای|به|از)(?:\s|$)/.test(s));
      (persian ? rtl : ltr).push(selector);
    }
    if (editor) {
      // Bound the walk, even for a very large paste. Do not write to the editor.
      let remaining=48;
      function visit(el,path,depth) {
        if (!remaining) return;
        remaining--;
        if (el.matches('code,pre,svg,math,[contenteditable="false"]')) return;
        if (depth>=4 || el.matches('p,textarea') || !el.firstElementChild) {
          classify(el,path);
          return;
        }
        let found=false, i=0;
        for(let child=el.firstElementChild;child && remaining && i<48;child=child.nextElementSibling) {
          i++;
          if (!child.matches('p,div,section,blockquote,li,ul,ol')) continue;
          found=true;
          visit(child,path+' > '+child.localName+':nth-child('+i+')',depth+1);
        }
        if (!found) classify(el,path);
      }
      visit(editor,root,0);
    }
    const rule = (items,dir) => items.length ? items.join(',') +
      '{direction:'+dir+' !important;text-align:start !important;unicode-bidi:isolate !important;}' : '';
    const css = rule(rtl,'rtl') + rule(ltr,'ltr');
    if (css !== last) { sheet.replaceSync(css); last = css; }
  }
  function queue(e) {
    if (e.isComposing) return;
    const target=e.target.closest?.(match);
    if (!target) return;
    editor=target;
    if (pending) return;
    pending = true;
    requestAnimationFrame(paint);
  }
  for (const type of ['focusin','input','compositionend','focusout'])
    document.addEventListener(type,queue,true);
  paint();
})();
