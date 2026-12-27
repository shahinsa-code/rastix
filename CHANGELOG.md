# Rastix 1.7.4 — 2026-12-27

## نمایش بهتر Markdown فارسی

- تیترها، فهرست‌ها و متن فارسی در بلوک‌های Markdown سازگار با فونت وزیرمتن نمایش داده می‌شوند.
- جهت هر خط با توجه به اولین حرف تعیین می‌شود. خطوط انگلیسی چپ‌چین می‌مانند.
- رنگ‌بندی و متن اصلی برای کپی حفظ می‌شوند.
- نمایش سطر اول بعضی پیام‌های فارسی بهبود یافته است.

# Rastix 1.7.2 — 2026-12-26

- Preserve native table column order inside auto-direction containers. Apply text direction through CSS there so the browser can still detect the surrounding direction.
- Keep table headers and cells centered in Vazirmatn. Add regression coverage for eight layouts and dynamically inserted tables.
- Use the new transparent teal Rastix icon in eight sizes for Chrome and the toolbar. Site access and permissions are unchanged.

# Rastix 1.7.0 — 2026-12-26

- Render supported Persian Plain text blocks with Vazirmatn, per-line direction and isolated amounts.
- Support plain text cards with toolbars and read-only line-based layouts.
- Include ChatGPT composer improvements from the 1.6.7 test build. Remove the diagnostic shortcut used during testing.
- Retain the existing host scope, offline font and incremental processing.

# Rastix 1.6.7

- Improve English-first Persian drafts and per-paragraph direction in ChatGPT.
- Keep currency and percent labels aligned after blur and remove stale labels on editor reset.
- Limit draft processing and avoid rewriting editor text or selection.
- Add offline regression coverage for five composer layouts. Site access is unchanged from 1.6.2.

# Rastix 1.6.2

- Improve RTL list marker placement.

# Rastix 1.6.0

Added grok.com, native composer direction, and Grok message, table and SVG support. Renamed RastMatn to Rastix. Retained the previous icon pending final artwork.

# RastMatn 1.5.1

Center Persian, Latin, numeric and inline code content using symmetric table cell insets. Center captions and headings immediately preceding supported table structures. No new permissions or JavaScript behavior. Tested on synthetic Chromium fixtures at 680 and 1100 pixels.

# RastMatn 1.5.0

First release package under the RastMatn name. Adds an independent icon, installation guides, privacy notes and regression tests. Preserves the layout and chart logic of Vazirmatn for ChatGPT 1.4.3. Disable that version before loading RastMatn. No new permissions.

The earlier build was tested by the project owner on ChatGPT. Version 1.5.0 passed simulated Chromium tests. Live installation and a comparative scroll performance benchmark remain unverified.
