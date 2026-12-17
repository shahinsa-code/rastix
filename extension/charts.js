(() => {
  'use strict';
  // Correct only unambiguous, equally spaced single-series vertical bars.
  const tracked = new WeakMap(), waiting = new Set();
  const exclude = 'pre,code,[contenteditable="true"],.katex,math,[data-icon],[data-vz-skip],button,nav';
  let timer;
  const center = r => r.left + r.width/2;
  function schedule(svg) {
    waiting.add(svg);
    if (!timer) timer = setTimeout(() => {
      timer = 0;
      const batch = [...waiting];
      waiting.clear();
      for (const item of batch) if (item.isConnected) fit(item);
    }, 90);
  }
  function clear(el) {
    el.removeAttribute('data-vz-chart-label');
    el.style.removeProperty('--vz-chart-offset');
  }
  function fit(svg) {
    const state = tracked.get(svg);
    if (!state) return;
    const box = svg.getBoundingClientRect();
    if (box.width < 130 || box.height < 70) return;
    const groups = [];
    const shapes = svg.querySelectorAll('rect,path');
    if (shapes.length > 400) return;
    for (const el of shapes) {
      if (el.closest('defs,clipPath,mask,pattern,symbol') || el.getAttribute('fill')==='none') continue;
      const r = el.getBoundingClientRect();
      if (r.width<8 || r.height<6 || r.width>box.width*.49 || r.bottom<box.top+box.height*.48) continue;
      let group=groups.find(g=>Math.abs(g[0].width-r.width)<2 && Math.abs(g[0].bottom-r.bottom)<3);
      if (!group) groups.push(group=[]);
      group.push(r);
    }
    function reset() {state.labels.forEach(clear); state.labels=[];}
    const bars = groups.sort((a,b)=>b.length-a.length)[0];
    if (!bars || bars.length<2 || bars.length>40) return reset();
    bars.sort((a,b)=>a.left-b.left);
    const step = center(bars[1])-center(bars[0]);
    if (step<bars[0].width || step<28 || bars.some((b,i)=>Math.abs(center(b)-center(bars[0])-i*step)>3)) return reset();
    const floor = bars[0].bottom;
    const candidates=[];
    let scope=svg;
    for (let depth=0;depth<4 && scope && !scope.matches('main,article,body');depth++,scope=scope.parentElement) {
      if (scope!==svg && (scope.getBoundingClientRect().height>box.height+160 || scope.querySelectorAll('svg').length>8)) break;
      const nodes=scope.querySelectorAll('text,span,div,p,label');
      if (nodes.length>500) break;
      candidates.length=0;
      for (const node of nodes) {
        if (node.closest(exclude) || (node.localName!=='text' && node.childElementCount) ||
            !node.textContent.trim() || node.textContent.length>120) continue;
        const r=node.getBoundingClientRect();
        if (!r.width || !r.height || r.top<floor-3 || r.top>floor+48 || r.width>step*1.1 || r.height>70) continue;
        if (node.localName==='text' && node.closest('svg')!==svg) continue;
        if (node.hasAttribute('transform') && /rotate|skew/.test(node.getAttribute('transform'))) continue;
        candidates.push({node,r});
      }
      if (candidates.length>=bars.length) break;
    }
    const hits=bars.map(b=>candidates.filter(c=>Math.abs(center(c.r)-center(b))<step*.49));
    if (hits.some(h=>h.length!==1)) return reset();
    const items=hits.map(h=>h[0]);
    if (items.some(c=>Math.abs(c.r.top-items[0].r.top)>6) || !items.some(c=>/[\u0600-\u06ff]/.test(c.node.textContent))) return reset();
    const labels=items.map(c=>c.node);
    for(const el of state.labels) if (!labels.includes(el)) clear(el);
    state.labels=labels;
    for(const el of labels) el.setAttribute('data-vz-chart-label','');
    requestAnimationFrame(()=>{
      if (state.labels!==labels || !svg.isConnected) return;
      const changes=labels.map((el,i)=>{
        const r=el.getBoundingClientRect();
        const isSVG=el.localName==='text';
        const scale=isSVG ? el.getScreenCTM()?.a : 1;
        if (!scale || scale<0) return 0;
        const prev=parseFloat(el.style.getPropertyValue('--vz-chart-offset'))||0;
        const delta=(center(bars[i])-center(r))/scale;
        return Math.abs(prev+delta)*scale<step*.5 ? prev+delta : 0;
      });
      labels.forEach((el,i)=>el.style.setProperty('--vz-chart-offset',changes[i].toFixed(2)+'px'));
    });
  }
  const resize=new ResizeObserver(entries=>entries.forEach(e=>schedule(e.target)));
  function register(svg) {
    if (tracked.has(svg)) return;
    if (!svg.closest(location.hostname === 'grok.com' ? 'main,[role=main],#grok-content-area,.message-bubble,.response-content-markdown,[data-message-id]' : 'main,[data-message-author-role]') || svg.closest(exclude) || !svg.querySelector('rect,path')) return;
    if (!svg.matches('.recharts-surface,[role="application"]') && !svg.querySelector('text,foreignObject,rect:nth-of-type(2),path:nth-of-type(2)')) return;
    tracked.set(svg,{labels:[]});
    resize.observe(svg);
    schedule(svg);
  }
  function visit(el,remove=false) {
    const handle=svg=>{
      if (!remove) return register(svg);
      if (!tracked.has(svg) || svg.isConnected) return;
      resize.unobserve(svg); waiting.delete(svg);
      tracked.get(svg).labels.forEach(clear); tracked.delete(svg);
    };
    if (el.localName==='svg') handle(el);
    else if (el.childElementCount) Array.from(el.getElementsByTagName('svg')).forEach(handle);
  }
  visit(document.body);
  new MutationObserver(records=>{
    for(const record of records) {
      const target=record.target.parentElement;
      if (record.type==='characterData' && !target?.closest('svg,[data-vz-chart-label]')) continue;
      const svg=(record.target.nodeType===1?record.target:target)?.closest('svg');
      if(svg) {register(svg); if(tracked.has(svg)) schedule(svg);}
      for(const el of record.removedNodes) if(el.nodeType===1) visit(el,true);
      for(const el of record.addedNodes) if(el.nodeType===1 && !svg) visit(el);
    }
  }).observe(document.body,{childList:true,subtree:true,characterData:true});
  document.fonts.addEventListener('loadingdone',()=>Array.from(document.getElementsByTagName('svg')).forEach(s=>{if(tracked.has(s))schedule(s)}));
})();
