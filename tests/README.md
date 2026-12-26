# Regression checks

From the repository root, use a Python virtual environment and run

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/messages.py
python tests/checklist.py
python tests/charts.py
python tests/axes.py
python tests/tables.py
python tests/order.py
```

Optionally set CHROMIUM_PATH to a Chromium executable. These tests inject the packaged scripts and styles directly into synthetic pages. They cover mixed text, dynamic updates, tables, the composer, code, icons, chart labels and a 2,500-paragraph fixture. They do not install the extension or measure real-world FPS.

For a live smoke test, load the extension in Chrome, refresh ChatGPT, test a mixed-language draft and a long conversation, and check tables, code, a checklist and a Persian bar chart. Compare scrolling with and without the extension on the same page at the same zoom.

## Grok

Run `python tests/grok.py` with Chrome for Testing and CHROMIUM_PATH for an unpacked install against intercepted offline pages. Set INJECT_ONLY=1 for headless shell (direct injection with static manifest checks only). Optional GROK_HTML accepts a public Grok homepage snapshot. No chat is sent. For live checks, verify mixed text, streaming, code and scrolling on grok.com after reloading the tab.

## ChatGPT composer

Run `python tests/composer.py` from the repository root. This loads every manifest script into five synthetic editors. It checks word positions, paragraph directions, unchanged text and highlight ranges before and after blur, then clears the draft. The range count alone does not validate pixels. Also inspect the visible order of `$250`, `20%` and `$200` after clicking outside the editor, and check that editing a digit and copying the text still work.

## Plain text

Run `python tests/plain.py` to check plain text, copy fidelity, read-only line layouts, toolbar visibility and code exclusions. The clipboard test replaces the test browser's clipboard. Use an isolated test environment.

## Table order

Set CHROMIUM_PATH to the Chromium executable for the order test. It compares the first two headers’ physical positions before and after loading Rastix across eight layouts, then checks a dynamically appended table. It also verifies centered text and the Vazirmatn font stack.
