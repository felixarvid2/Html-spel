---
name: html-game-artifact
description: Publish a single-file HTML game from this repository as a Claude Artifact (a private claude.ai page) and keep it in sync with the repo - what to strip, allowed CDNs, title and theme rules, keeping the player's level across reloads. Use when the user asks for an artifact, a shareable link or "gör en artifakt" of a game here, or asks to update one after changing the game.
---

# Publishing a game as an Artifact

1. Run the Artifact tool's `quickstart` (intent `other`) once per new artifact; a game is a plain page.
2. Generate the artifact file from `<game>/index.html` with a small script in the scratchpad (never edit the
   game by hand for the artifact):
   - drop `<!doctype>`, `<html>`, `<head>`, `<meta charset>`, `<meta viewport>`, `<body>` and their closing
     tags: the artifact is wrapped in its own skeleton;
   - add `<meta name="claude:viewport-fit-sides" content="cover">`;
   - `<title>`: two to four words ("Spelet Lyktbäraren"), no dash or colon, the same on every republish;
   - add `color-scheme: dark` on `:root` and keep the explicit body background (a game is one visual world);
   - keep player progress across artifact reloads:
     `const hot = window.claude && window.claude.hot;` read `hot.data.level` if present and register
     `hot.snapshot(() => ({ level: GAME.levelIndex }))`.
3. Scripts may only come from cdn.jsdelivr.net/npm, cdnjs, unpkg (pinned versions). The three.js importmap from
   jsDelivr is fine. No other remote files; everything else is already inline in our games.
4. First publish: `icon: "game"` and a one-sentence Swedish `description`. Later changes: regenerate the file and
   publish the same `file_path` (same URL) with a short `label`.
5. Tell the user the link is private until they share it from the page's Share menu.

Keep the repo version the source of truth: change `index.html`, run the playthrough test, then regenerate and
republish.
