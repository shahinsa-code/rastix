import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
D=Path('extension')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
    page=browser.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    html='''<html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="font-src 'none'; style-src 'unsafe-inline'; default-src 'none'"></head><body><main><section id="messages"></section><div data-message-author-role="user"><div class="whitespace-pre-wrap" id="user">سلام ChatGPT</div></div><p id="mixed">این متن OpenAI ChatGPT WordPress GitHub SQL Power BI</p><p id="english" dir="ltr">English text</p><ul id="list"><li id="li">سلام</li></ul><table><tr><td><p id="cell">سلام</p></td></tr></table><pre><code id="code">print('سلام')</code></pre><p><code id="inline">git push</code></p><div class="katex" style="font-family:serif"><span id="math">x²</span></div><p><span class="material-icons" id="icon" style="font-family:monospace">home</span></p><div contenteditable="true" role="textbox" id="prompt-textarea"><p id="edit">سلام ChatGPT</p></div></main></body></html>'''
    page.set_content(html)
    page.evaluate("""()=>{document.querySelector('#messages').innerHTML='<article class="markdown"><p>سلام</p><p>English paragraph</p></article>'.repeat(1250);window.metrics={queries:0,computed:0}; const old=Element.prototype.querySelectorAll;Element.prototype.querySelectorAll=function(...args){metrics.queries++;return old.apply(this,args)};const g=window.getComputedStyle;window.getComputedStyle=function(...args){metrics.computed++;return g.apply(this,args)}}""")
    page.add_style_tag(path=str(D/'style.css'))
    for name in ['content.js','font.js','charts.js','amounts.js']:page.evaluate((D/name).read_text())
    page.wait_for_timeout(1600)
    result=page.evaluate("""()=>{const q=id=>document.getElementById(id),g=id=>getComputedStyle(q(id));return {font:document.fonts.check('16px VazirmatnExt')&&document.documentElement.classList.contains('vazir-font-ready'),mixed:q('mixed').dir,user:q('user').dir,english:q('english').dir,table:g('cell').textAlign,list:q('list').dir,code:g('code').direction,mono:g('code').fontFamily,inline:g('inline').unicodeBidi,editor:g('edit').direction,editorBidi:g('edit').unicodeBidi,editorUntouched:!q('edit').hasAttribute('data-vz-dir')&&!q('edit').querySelector('bdi'),math:g('math').fontFamily,icon:g('icon').fontFamily,rtlCount:document.querySelectorAll('#messages [data-vz-dir]').length,queries:metrics.queries}}""")
    print(json.dumps(result,ensure_ascii=False))
    assert result['font'] and result['mixed']==result['user']==result['list']==result['editor']=='rtl'
    assert result['english']==result['code']=='ltr' and result['table']=='center'
    assert result['editorBidi']=='isolate' and result['editorUntouched'] and result['inline']=='isolate' and 'mono' in result['mono']
    assert result['math']=='serif' and result['icon']=='monospace' and result['rtlCount']==1250 and result['queries']==0
    page.evaluate("""()=>{mixed.textContent='English only';li.textContent='English only';messages.insertAdjacentHTML('beforeend','<article><p id="new">سلام</p></article>'); const ed=document.querySelector('#edit');const sel=window.getSelection();const range=document.createRange();range.selectNodeContents(ed);range.collapse(false);sel.removeAllRanges();sel.addRange(range);document.execCommand('insertText',false,' فارسی');}""")
    page.wait_for_timeout(400)
    assert page.evaluate("""()=>!mixed.hasAttribute('data-vz-dir')&&!list.hasAttribute('data-vz-dir')&&document.querySelector('#new').dir==='rtl'&&document.querySelector('#edit').textContent.endsWith(' فارسی')&&!document.querySelector('#edit').hasAttribute('data-vz-dir')""")
    page.evaluate("metrics.queries=metrics.computed=0")
    page.evaluate("""async()=>{for(let i=0;i<40;i++){window.scrollBy(0,i%2?200:-150);await new Promise(requestAnimationFrame)}}""")
    assert page.evaluate("metrics.queries===0&&metrics.computed===0"),page.evaluate("metrics")
    assert not errors,errors
    print('PASS: offline font under font-src none; 2500 paragraphs; dynamic updates; editor; table; code; math; icons; scroll without scans/computed-style calls')
    browser.close()
