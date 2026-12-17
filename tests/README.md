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
```

Optionally set CHROMIUM_PATH to a Chromium executable. These tests inject the packaged scripts and styles directly into synthetic pages. They cover mixed text, dynamic updates, tables, the composer, code, icons, chart labels and a 2,500-paragraph fixture. They do not install the extension or measure real-world FPS.

For a live smoke test, load the extension in Chrome, refresh ChatGPT, test a mixed-language draft and a long conversation, and check tables, code, a checklist and a Persian bar chart. Compare scrolling with and without the extension on the same page at the same zoom.

## Grok

Run `python tests/grok.py` with Chrome for Testing and CHROMIUM_PATH for an unpacked install against intercepted offline pages. Set INJECT_ONLY=1 for headless shell (direct injection with static manifest checks only). Optional GROK_HTML accepts a public Grok homepage snapshot. No chat is sent. For live checks, verify mixed text, streaming, code and scrolling on grok.com after reloading the tab.
