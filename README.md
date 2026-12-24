# Hide Solutions

A Chrome extension (Manifest V3) that hides solution, editorial, and hint sections on coding practice sites — and **blocks paste in the code editor**, so the only way to solve a problem is to actually solve it.

Built for honest DSA practice: the temptation of one click shouldn't decide whether you learn the problem or copy the answer.

## Why this exists

Built out of frustration: while grinding DSA, I kept giving in to the solutions tab — and watched friends do the same, or paste AI answers straight into the editor. The first version hid the entire page (question included). This version protects question content and only removes solution/editorial/hint sections.

## Features

- **Hides solution content** — Solution/Editorial tabs, hint widgets, and explanation sections on LeetCode problem pages
- **Anti-paste protection** — `Cmd+V` inside the code editor is blocked with a warning toast
- **Instant toggle** — click the extension icon for a popup on/off switch; floating in-page button as backup
- **SPA-aware** — uses `MutationObserver` + interval rescans because LeetCode re-renders dynamically (React)
- **Safety guards** — never hides the problem description, examples, submissions, or the code editor

## Supported sites

- `leetcode.com` (problem pages)
- `geeksforgeeks.org`
- `hackerrank.com`

## Install (unpacked)

1. `chrome://extensions` → enable **Developer mode**
2. **Load unpacked** → select this folder
3. Open any problem page → click the extension icon → **Hide Solutions**

## How it works

Content-script architecture:

- `content.js` — injected into problem pages; scans the DOM for solution-related sections (keyword matching on tab labels, headings, and ARIA attributes), protects question content via text-pattern guards, toggles `.hs-hidden` on targets, blocks `paste` events inside editors, and re-scans on a 3s interval + `MutationObserver` for SPA re-renders
- `popup.html` / `popup.js` — toolbar popup that messages the content script to toggle state
- `styles.css` — `.hs-hidden` rule + floating toggle button + toast notification

The tricky part: LeetCode uses hashed/generated CSS classes, so selectors can't rely on class names — detection is text- and structure-based instead.

## Project structure

```
hide-solutions/
├── manifest.json   # MV3 manifest, content script + popup registration
├── content.js      # DOM scanning, hiding logic, anti-paste, SPA observer
├── popup.html      # toolbar popup UI
├── popup.js        # popup ↔ content-script messaging
└── styles.css      # hide class, toggle button, toast styles
```

## Disclaimer

For personal learning and honest practice. Not affiliated with LeetCode or any listed site.
