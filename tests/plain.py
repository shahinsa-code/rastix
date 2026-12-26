"""Offline regression for mixed prose, code, and clipboard text."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path('extension')
spec = json.loads((root / 'manifest.json').read_text(encoding='utf-8'))['content_scripts'][0]
sample = 'WordPress و Elementor را بررسی کن.\n\nقیمت $250 با تخفیف 20% به $200 رسید.\nEnglish only.'
header = '<header><span>Plain text</span><button>Copy</button></header>'
lines = ''.join(f'<div class="cm-line">{line}</div>' for line in sample.split('\n'))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page = browser.new_page()
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content(f"""<main>
      <pre><code class="language-plaintext" id="original">{sample}</code></pre>
      <div>{header}<div class="cm-editor"><div class="cm-content" contenteditable="false">{lines}</div></div></div>
      <pre>{header}<div class="font-mono">{sample}</div></pre>
      <div>{header}<div class="whitespace-pre-wrap">{sample}</div></div>
      <pre><code class="language-javascript">const x="سلام دنیا";</code></pre>
      <pre><code id="shell">npm install foo # سلام دنیا</code></pre>
      </main><textarea></textarea>""")
    for name in spec['css']:
        page.add_style_tag(path=str(root/name))
    for name in spec['js']:
        page.add_script_tag(path=str(root/name))
    page.wait_for_timeout(850)
    assert page.locator('[data-rx-view]').count()==3
    assert page.locator('button:visible').count()==3
    assert page.locator('.language-javascript').is_visible()
    assert page.locator('#shell').evaluate("e=>getComputedStyle(e).direction")=='ltr'
    assert page.locator('#original').text_content()==sample
    assert page.locator('#original bdi').all_text_contents()==['$250','20%','$200']
    assert page.locator('[data-rx-view] section').first.inner_text()==sample
    page.evaluate("getSelection().selectAllChildren(document.querySelector('#original'))")
    page.keyboard.press('Control+c')
    page.locator('textarea').focus()
    page.keyboard.press('Control+v')
    assert page.locator('textarea').input_value()==sample
    assert not errors,errors
    browser.close()
print("PASS: plain text, reading views, copy, code")
