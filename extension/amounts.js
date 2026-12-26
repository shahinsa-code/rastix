// Display-only correction for adjacent currency and percent marks.
// No editor mutations, input interception, clipboard access or selection changes.
(() => {
  if (location.hostname === 'grok.com' || !CSS.highlights || !window.Highlight) return;
  const match=':is(#prompt-textarea, .ProseMirror[contenteditable="true"], main [contenteditable="true"][role="textbox"], form [contenteditable="true"], [data-testid="composer"] [contenteditable="true"], main [contenteditable="true"]:not(article *,pre *,code *))';
  const styles = new CSSStyleSheet();
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, styles];
  const token = /\$[0-9۰-۹٠-٩]+(?:[.,٬٫][0-9۰-۹٠-٩]+)*|[0-9۰-۹٠-٩]+(?:[.,٬٫][0-9۰-۹٠-٩]+)*[%٪]/g;
  let editor, timer, frame, composing=false, host, layer;
  const name='rastix-amount';
  styles.replaceSync('::highlight('+name+'){color:transparent;text-shadow:none}');
  function clear() {
    if (CSS.highlights.has(name)) CSS.highlights.delete(name);
    if (layer?.firstChild) layer.replaceChildren();
  }
  // Use native hit testing and caret positions while editing inside a number.
  let suspended=false;
  function insideNumber() {
    const sel=document.getSelection();
    const n=sel?.focusNode;
    if (!document.hasFocus() || !editor?.matches(":focus-within") || !n || !editor.contains(n)) return false;
    if (!sel.isCollapsed) return true;
    if (n.nodeType!==3) return false;
    const pos=sel.focusOffset, start=Math.max(0,pos-40);
    for(const m of n.substringData(start,80).matchAll(token)) {
      if (start+m.index<pos && pos<start+m.index+m[0].length) return true;
    }
    return false;
  }
  document.addEventListener('selectionchange',()=>{
    if (!editor || (!CSS.highlights.has(name) && !suspended)) return;
    if (insideNumber()) { suspended=true; clear(); }
    else if (suspended) { suspended=false; schedule(); }
  });
  function draw() {
    timer = frame = 0;
    clear();
    if (composing || !editor?.isConnected) return;
    suspended=insideNumber();
    if (suspended) return;
    const mask=new Highlight(), labels=document.createDocumentFragment();
    let bounds;
    const walker = document.createTreeWalker(editor,NodeFilter.SHOW_ALL);
    let chars = 8192, left = 20;
    for (let i=0; i<192 && chars>0 && left>0; i++) {
      const n = walker.nextNode();
      if (!n) break;
      if (n.nodeType !== 3) continue;
      const s = n.substringData(0,chars);
      chars -= s.length;
      if (!/[$%٪]/.test(s) || n.parentElement.closest('code,pre,math,svg,.katex,[contenteditable="false"]')) continue;
      const cs = getComputedStyle(n.parentElement);
      if (cs.direction !== 'rtl') continue;
      const range = (a,b) => {
        const r = new Range();
        r.setStart(n,a);
        r.setEnd(n,b);
        return r;
      };
      for (const m of s.matchAll(token)) {
        if (!left--) break;
        const a=m.index, b=a+m[0].length, dollar=s[a]==='$';
        if (b-a>36 || (b===s.length && n.length>s.length)) continue;
        const sign=dollar ? range(a,a+1) : range(b-1,b);
        const digits=dollar ? range(a+1,b) : range(a,b-1);
        const X=sign.getClientRects(), Y=digits.getClientRects();
        if (X.length!==1 || Y.length!==1) continue;
        const x=X[0], y=Y[0];
        if (!x.width || !y.width || Math.abs(x.top-y.top)>1) continue;
        if (Math.abs(dollar ? x.left-y.right : y.left-x.right)>1) continue;
        if (!bounds) {
          bounds=editor.getBoundingClientRect();
          for(let box=editor.parentElement;box;box=box.parentElement) {
            if (getComputedStyle(box).overflowY==='visible') continue;
            const r=box.getBoundingClientRect();
            bounds={top:Math.max(bounds.top,r.top),bottom:Math.min(bounds.bottom,r.bottom)};
          }
        }
        if (x.top<bounds.top-1 || x.bottom>bounds.bottom+1) continue;
        const label=document.createElement('span');
        label.textContent=m[0];
        Object.assign(label.style,{position:'fixed',direction:'ltr',unicodeBidi:'isolate-override',
          whiteSpace:'pre',left:Math.min(x.left,y.left)+'px',top:x.top+'px',
          fontFamily:cs.fontFamily,fontSize:cs.fontSize,fontStyle:cs.fontStyle,
          fontWeight:cs.fontWeight,letterSpacing:cs.letterSpacing,color:cs.color,
          lineHeight:x.height+'px',pointerEvents:'none'});
        labels.append(label);
        mask.add(range(a,b));
      }
    }
    if (!mask.size) return;
    if (!host) {
      host=document.createElement('div');
      host.setAttribute('aria-hidden','true');
      host.style.cssText='all:initial;position:fixed;inset:0;pointer-events:none;z-index:20;overflow:hidden';
      layer=host.attachShadow({mode:'closed'});
    }
    if (!host.isConnected) document.body.append(host);
    layer.replaceChildren(labels);
    CSS.highlights.set(name,mask);
  }
  function schedule() {
    clear();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (!composing && editor) timer=setTimeout(()=>{frame=requestAnimationFrame(draw)},90);
  }
  const resize=new ResizeObserver(schedule);
  function bind(el) {
    if (el===editor) return;
    resize.disconnect();
    editor=el;
    if (el) resize.observe(el);
  }
  function handle(e) {
    const el=e.target.closest?.(match);
    if (!el) return;
    bind(el);
    composing=e.type==='compositionstart' || !!e.isComposing;
    schedule();
  }
  for(const name of ['focusin','input','compositionstart','compositionend'])
    document.addEventListener(name,handle,true);
  document.addEventListener('focusout',e=>{
    if (editor?.contains(e.target)) { composing=false; if (suspended) schedule(); }
  },true);
  document.addEventListener('scroll',e=>{
    if (editor && (e.target===document || e.target.contains?.(editor)) && (CSS.highlights.has(name) || timer || frame || editor.matches(':focus-within'))) schedule();
  },{capture:true, passive:true});
  window.addEventListener('resize',()=>{ if(editor) schedule(); },{passive:true});
  document.addEventListener('keydown',e=>{
    if (editor && e.key==='Enter') schedule();
  },true);
  // The message scanner already receives child-list changes. Clear stale masks
  // on app resets without observing or modifying the editable DOM here.
  globalThis.__rastixAmountsChanged = target => {
    if (!editor) return;
    if (!editor.isConnected) { clear(); bind(null); return; }
    if (editor.contains(target) && CSS.highlights.has(name)) schedule();
  };
  bind(document.activeElement?.closest(match) || document.querySelector('#prompt-textarea[contenteditable]'));
  document.fonts.ready.then(schedule);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',schedule);
})();
