"""Offline ChatGPT composer regression checks. Run from repository root."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path("extension")
spec = json.loads((root / "manifest.json").read_text(encoding="utf-8"))["content_scripts"][0]
samples = ["LocalWP و Codex برای تست آماده‌اند.", "قیمت $250 با تخفیف 20% به $200 رسید.", "English only."]
layouts = [
    ('id="prompt-textarea"', "p", False),
    ('class="ProseMirror"', "p", False),
    ('id="prompt-textarea"', "p", True),
    ('role="textbox"', "p", False),
    ('id="prompt-textarea"', "div", False),
]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for attr, tag, nested in layouts:
        p = browser.new_page()
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        text = "".join(f'<{tag} dir="auto" class="sample">{s}</{tag}>' for s in samples)
        if nested:
            text = f"<div>{text}</div>"
        p.set_content(f'<main><div {attr} contenteditable="true">{text}</div></main><button>Blur</button>')
        for name in spec["css"]:
            p.add_style_tag(path=str(root/name))
        for name in spec["js"]:
            p.add_script_tag(path=str(root/name))
        editor = p.locator("[contenteditable]")
        editor.focus()
        p.keyboard.press("Control+End")
        for focus in [True, False]:
            if not focus:
                p.locator("button").focus()
            p.wait_for_timeout(250)
            assert p.evaluate("CSS.highlights.get('rastix-amount')?.size") == 3
            lines = p.locator(".sample")
            assert lines.all_text_contents() == samples
            assert lines.evaluate_all("a=>a.map(e=>getComputedStyle(e).direction)") == ["rtl","rtl","ltr"]
            assert lines.first.evaluate("""e=>{
                const x=i=>{const r=new Range();r.setStart(e.firstChild,i);
                    r.setEnd(e.firstChild,i+1);return r.getBoundingClientRect().x};
                return x(0)>x(10);
            }""")
        editor.evaluate("e=>e.replaceChildren()")
        p.wait_for_function("!CSS.highlights.has('rastix-amount')", timeout=2500)
        assert not errors, errors
        p.close()
    browser.close()
print("PASS: 5 editor layouts, mixed text, focus, blur and reset")
