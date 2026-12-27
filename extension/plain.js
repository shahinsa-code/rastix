// Read-only prose blocks. Reuse the message scanner; no scroll listener.
(() => {
  const pending = new Map();
  const ready = new Set();
  let running=false;
  const seen = new WeakMap();
  const skip = '[contenteditable]:not([contenteditable="false"]),.cm-editor,.monaco-editor,.katex,math,svg,[role="textbox"],[data-vz-skip]';
  const plain = /^(?:plain[ _-]?text|text|txt|normal|none|متن ساده)$/i;
  const markdown = /^(?:markdown|md|gfm)$/i;
  const mdTarget = '.language-markdown,.language-md,.language-gfm,[data-language="markdown" i],[data-language="md" i],[data-lang="markdown" i]';
  const fa = /[ء-غف-يپچژکگیۀآ]/;
  const codeLike = /^[ \t]*(?:[{}[\]]|<\/?[a-z!]|\$\s|#!|\/\/|\/\*|(?:function|import|from|def|class|const|let|var|return|print|echo|SELECT|UPDATE|INSERT|CREATE|DELETE|npm|git|pip|sudo|curl|python|docker|export|if|for|while)\b|[\w.-]+\s*[=(]|"[^"]+"\s*:)|=>|[;{}]\s*$/im;
  function language(pre, body) {
    for (const node of [body,pre,pre.parentElement]) {
      if (!node) continue;
      const hint=node.dataset.language || node.dataset.lang ||
        (node.getAttribute('class')||'').match(/(?:^|\s)(?:language|lang)-([^\s]+)/i)?.[1];
      if (hint) return markdown.test(hint.trim()) ? 2 : plain.test(hint.trim()) ? 1 : -1;
    }
    for(let el=pre,i=0;el && i<3;i++,el=el.parentElement) {
      const head=el.previousElementSibling;
      const header=el.firstElementChild;
      for(const h of [head,header]) {
        if(!h || h.childElementCount>12 || h.contains(body) || h.matches('pre,code,article,main') || h.querySelector('pre,code,.cm-content')) continue;
        if(h.textContent.length>180) continue;
        if(markdown.test(h.textContent.trim()) || (h.querySelector('button') &&
          Array.from(h.querySelectorAll('span,div')).some(n=>!n.children.length && markdown.test(n.textContent.trim())))) return 2;
      }
      if (head && head.childElementCount<12 && plain.test(head.textContent.trim().slice(0,60))) return 1;
      if (el.contains(body) && el.firstElementChild && !el.firstElementChild.contains(body)
          && plain.test(el.firstElementChild.textContent.trim().slice(0,60))) return 1;
      if (el.matches('article,main,.markdown')) break;
    }
    return 0;
  }
  function direction(s) {
    const a=(s.match(/[ء-غف-يپچژکگیۀآ]/g)||[]).length;
    return a && (a*3 >= (s.match(/[a-z]/gi)||[]).length || /^[^a-z]*[ء-غف-يپچژکگیۀآ]/i.test(s) ||
      /(?:^|\s)(و|را|رو|از|به|با|در)(?:\s|$)/.test(s)) ? 'rtl':'ltr';
  }
  const boundary='main,article,body,.markdown,[data-message-author-role]';
  const targets='.cm-content,code,pre,.whitespace-pre,.whitespace-pre-wrap,[class*="font-mono"],[data-language],[class*="language-"]';
  const views=new WeakMap();
  function findCard(label) {
    let branch=label;
    for(let i=0;i<7 && branch.parentElement;i++) {
      const parent=branch.parentElement;
      if(parent.matches(boundary)) break;
      for(let next=branch.nextElementSibling;next;next=next.nextElementSibling) {
        if(next.matches('button,svg,[role="button"]')) continue;
        if(next.matches(targets) || next.querySelector(targets) ||
            (plain.test(label.textContent.trim()) && fa.test(next.textContent) && !next.querySelector('button'))) {
          parent.setAttribute('data-rx-card',markdown.test(label.textContent.trim())?'md':'');
          return parent;
        }
      }
      branch=parent;
    }
  }
  globalThis.__rxInspect=node=>{
    if (!node || node.nodeType!==1) return;
    if(node.matches("code") && node.closest("pre")) return;
    if(node.matches(mdTarget) || node.matches('pre,.cm-editor,.language-plaintext,.language-text,[data-language="plaintext"]'))
      globalThis.__rastixPlain(node);
    if(node.firstChild?.nodeType===3 && node.firstChild.length<40 &&
       (plain.test(node.firstChild.data.trim()) || (markdown.test(node.firstChild.data.trim()) && !node.closest('p,li,button,h1,h2,h3,h4,h5,h6'))) && !node.closest('code,[contenteditable="true"]')) {
      const card=findCard(node);
      if(card) globalThis.__rastixPlain(card);
    }
  };
  function source(card) {
    const cm=card.querySelector('.cm-content');
    if(cm) return cm;
    const code=card.querySelector('code');
    if(code && !code.closest('button')) return code;
    const pre=card.querySelector('pre');
    if(pre && !pre.querySelector('button,svg')) return pre;
    for(const n of card.querySelectorAll(targets)) {
      if(!n.querySelector('button,svg') && !n.closest('button') && fa.test(n.textContent)) return n;
    }
    const last=card.lastElementChild;
    if(last && !last.matches('button,svg,[data-rx-view]') && !last.querySelector('button,svg')) return last;
  }
  function restore(body) {
    const v=views.get(body);
    if(!v) return;
    v.host.remove();
    body.removeAttribute('data-rx-source');
    views.delete(body);
  }
  function preview(body) {
    if(!body || body.matches('body,main,article,button,textarea,input') || body.closest('#prompt-textarea,.ProseMirror,button,.monaco-editor,math,.katex') ||
       body.querySelector('button,textarea,input,svg') || body.isContentEditable && !body.matches('[aria-readonly=true]')) return;
    const lines=body.querySelectorAll('.cm-line,.line,[data-line]');
    const s=lines.length?Array.from(lines,n=>n.textContent).join('\n'):body.innerText || body.textContent;
    const cached=views.get(body);
    if(cached && cached.raw===body.textContent && cached.host.isConnected) return true;
    if(!fa.test(s) || s.length>48000 || lines.length>400 || (s.match(/[$%٪]/g)||[]).length>300 || codeLike.test(s)) {restore(body);return;}
    const host=document.createElement('div');
    host.setAttribute('data-rx-view','');
    host.style.cssText='display:block!important;min-width:0;width:100%;box-sizing:border-box;white-space:pre-wrap!important;user-select:text';
    const shadow=host.attachShadow({mode:'open'});
    const style=document.createElement('style');
    style.textContent='section{font:400 16px/1.9 VazirmatnExt,Tahoma,sans-serif;letter-spacing:normal;white-space:pre-wrap;overflow-wrap:anywhere;direction:rtl;text-align:start;user-select:text}span{display:inline-block;width:100%;vertical-align:top;unicode-bidi:isolate;text-align:start}bdi{unicode-bidi:isolate;direction:ltr}';
    const section=document.createElement('section');
    for(const [i,line] of s.split('\n').entries()) {
      if(i) section.append('\n');
      if(!line) continue;
      const row=document.createElement('span');
      row.dir=direction(line);
      for(const token of line.split(/(\$[\d۰-۹٠-٩]+(?:[.,٫٬][\d۰-۹٠-٩]+)*|[\d۰-۹٠-٩]+(?:[.,٫٬][\d۰-۹٠-٩]+)*[%٪])/g)) {
        if(/^(?:\$\d|[\d۰-۹٠-٩].*[%٪]$)/.test(token)){
          const amount=document.createElement('bdi');amount.dir='ltr';amount.textContent=token;row.append(amount);
        } else row.append(token);
      }
      section.append(row);
    }
    shadow.append(style,section);
    restore(body);
    body.after(host);
    body.setAttribute('data-rx-source','');
    views.set(body,{host,raw:body.textContent});
    return true;
  }
  function render(pre) {
    if (!pre.isConnected || (pre.matches('code') && pre.closest('pre'))) return;
    const card=pre.closest('[data-rx-card]');
    // Let Chromium resolve the bidi base per newline, keeping syntax tokens and copy text intact.
    const mdBody=(!card && pre.matches('.cm-editor') ? pre.querySelector('.cm-content') : null) || ((!card && pre.matches('pre') && !pre.querySelector('button,.cm-editor,code'))
      ? pre : source(card || pre) || pre);
    const lang=language(mdBody.closest('pre') || pre,mdBody);
    if(lang===2 || (lang===0 && card?.dataset.rxCard==='md')) {
      const editable=mdBody.closest('[contenteditable="true"],.ProseMirror,#prompt-textarea');
      const safe=(!editable || editable.matches('.cm-content[aria-readonly="true"]')) &&
        !mdBody.matches('button,article,main,body') && !mdBody.querySelector('button,textarea,input,svg,[contenteditable="true"]');
      mdBody.toggleAttribute('data-rx-md',safe && fa.test(mdBody.textContent));
      return;
    }
    mdBody.removeAttribute('data-rx-md');
    const existing=pre.matches('[data-rx-source]') ? pre : pre.querySelector('[data-rx-source]');
    if(existing) {preview(existing);return;}
    if(card || pre.matches('.language-plaintext,.language-text,[data-language="plaintext"]') || pre.querySelector('button,.cm-editor')) {
      const body=source(card || pre) || pre;
      if((card || language(pre,body)>0 || (pre.matches('pre') && /plain\s*text/i.test(pre.textContent.slice(0,60)))) && language(pre,body)>=0) {
        if(preview(body)) return;
      }
    }
    if (!pre.matches('pre') || pre.closest(skip)) return;
    const body=pre.querySelector('code') || pre;
    if (body.matches(skip) || body.querySelector(skip+',button,textarea,input') || body.closest('[contenteditable="true"]')) return;
    if (body.childElementCount>500) return;
    const s=body.textContent;
    const prev=seen.get(body);
    if (prev && prev.s===s && prev.first===body.firstChild) return;
    const kind=language(pre,body);
    const owned=body.firstElementChild?.hasAttribute('data-rx-line');
    if (kind<0 || !fa.test(s) || s.length>48000 || codeLike.test(s) ||
        (!kind && !/[ء-غف-يپچژکگیۀآ]{2,}\s+[^\n]*[ء-غف-يپچژکگیۀآ]{2,}/.test(s))) {
      if (owned) body.textContent=s;
      body.removeAttribute('data-rx-prose');
      seen.delete(body);
      return;
    }
    const dir=direction(s);
    body.setAttribute('data-rx-prose',dir);
    const lines=s.split('\n');
    // Never flatten syntax tokens or controls supplied by the site.
    if ((!body.childElementCount || owned) && lines.length<=300 && s.length<=16000 && (s.match(/[$%٪]/g)||[]).length<=160) {
      const frag=document.createDocumentFragment();
      for (const [i,line] of lines.entries()) {
        if (i) frag.append('\n');
        if (!line) continue;
        const span=document.createElement('span');
        span.dataset.rxLine=direction(line);
        span.dir=span.dataset.rxLine;
        let pos=0;
        for (const m of line.matchAll(/\$[\d۰-۹٠-٩]+(?:[.,٫٬][\d۰-۹٠-٩]+)*|[\d۰-۹٠-٩]+(?:[.,٫٬][\d۰-۹٠-٩]+)*[%٪]/g)) {
          span.append(line.slice(pos,m.index));
          const num=document.createElement('bdi');
          num.dir='ltr';
          num.textContent=m[0];
          span.append(num);
          pos=m.index+m[0].length;
        }
        span.append(line.slice(pos));
        frag.append(span);
      }
      if (frag.textContent===s) body.replaceChildren(frag);
    } else {
      for(const line of body.querySelectorAll('.line,.hljs-ln-line,[data-line]')) {
        line.dataset.rxProse=direction(line.textContent);
      }
    }
    seen.set(body,{s,first:body.firstChild});
  }
  function flush() {
    const start=performance.now();
    let slots=4;
    for (const el of ready) {
      ready.delete(el);
      render(el);
      if (!--slots || performance.now()-start>=3) break;
    }
    running=ready.size>0;
    if (running) setTimeout(flush,16);
  }
  globalThis.__rastixPlain=pre=>{
    if (!pre.isConnected || (pre.matches('code') && pre.closest('pre'))) return;
    ready.delete(pre);
    clearTimeout(pending.get(pre));
    pending.set(pre,setTimeout(()=>{pending.delete(pre); ready.add(pre); if(!running){running=true; setTimeout(flush,0);}},180));
  };
})();
