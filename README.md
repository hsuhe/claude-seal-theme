# Seal Theme for Claude Code

English | [繁體中文](README.zh-TW.md)

A Claude Code theme mod in icy-mist and deep-sea colors. Behind your conversation is a living polar sea: five seals swim beneath the surface (one is chasing a school of fish), another lounges on an ice floe, and there are icebergs, jellyfish, kelp, starfish and an aurora.

| Dark mode (night) | Light mode (day) |
| --- | --- |
| <picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/preview-night-still.svg"><img src="assets/preview-night.svg" alt="The polar sea background in dark mode"></picture> | <picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/preview-day-still.svg"><img src="assets/preview-day.svg" alt="The polar sea background in light mode"></picture> |

The previews show the background alone. In use, your conversation sits on top of it. If your system is set to reduce motion, the previews switch to still versions.

## Features

- Dark mode is a night sea with an aurora and stars; light mode is a daytime ice field.
- The background has no veil or blur over it, and it looks the same whether Windows transparency effects are on or off.
- In the desktop app, the whole scene is scaled to sit above the message box, so the seabed isn't hidden behind it. It also leaves room for a row shown above the message box, such as another plugin's status.
- In dark mode, the area around the message box takes the color of the seabed, so the two run together. In light mode, the seabed fades into the light message area.
- Messages are styled by speaker: yours are solid bubbles, while Claude's replies use the same transparent outlined frame as the "next step" box (desktop only).
- The background stops moving when your system's "reduce motion" setting is on.

## Install

Requires the Claude Code CLI, version 2.1.323 or later (`claude --version` shows yours). In a terminal, run:

```bash
claude plugin marketplace add hsuhe/claude-seal-theme
claude plugin install seal-theme@claude-seal-theme
```

It installs at user scope by default, so it loads in every session on your computer. The theme shows only in local sessions in the Code tab of the Claude desktop app: start a new conversation there to see it.

## Update

Auto-update is off by default for marketplaces you add yourself. To get a new version, run:

```bash
claude plugin marketplace update claude-seal-theme
claude plugin update seal-theme@claude-seal-theme
```

The update applies after you restart Claude Code.

## Uninstall

```bash
claude plugin uninstall seal-theme@claude-seal-theme
claude plugin marketplace remove claude-seal-theme
```

## What this plugin runs

This plugin is a mod: `hooks/register.tsx` is a hooks module that Claude Code loads and runs with your permissions, as it does every mod. This is everything it does:

- When a session starts, it applies the seal color theme and the animated background (`$.theme.set`). If the color check finds a problem that would stop the desktop app from painting the theme, it shows that line as a toast (`$.ui.toast`).
- When the desktop or mobile app draws the background, it supplies the polar sea scene, an SVG written in `hooks/scene.ts`. In the desktop app, the scene is scaled to sit above the message box.
- In the desktop app, it checks whether any row shows above the message box (`AbovePromptList`) and keeps that as one true or false value in the session's plugin state (`$.state`, written with a zero-delay timer, `$.clock.after`). The background reads it to decide how high to sit. Nothing else is kept, and it lasts only for the session.
- In the desktop app, it wraps each of Claude's replies in an outlined frame.

The two drawing hooks use `$.ui.resolve` only to get the app's own `Svg` and `Box` components. `hooks/make-colors.js` turns a few base colors into the full light and dark color sets, once, when the module loads.

The plugin makes no network requests, doesn't read or write files, doesn't start processes, and doesn't collect, store or send any data. It loads no external images or fonts: the whole background comes from the SVG in `hooks/scene.ts`.

`scripts/previews.ts` only regenerates the README previews. Claude Code never loads it.

## Known limitations

- The theme doesn't show in the terminal, in cloud sessions, or in the mobile app (including Remote Control sessions).
- The reply frame's border color is fixed and tuned for dark mode.
- In the desktop app, the space left under the scene is a fixed height. When the message box grows, for example with several lines of text or an attachment, it covers the bottom of the scene.

## License

MIT, see [LICENSE](LICENSE). `hooks/make-colors.js` and `hooks/make-colors.d.ts` are copied unchanged from Claude Code's plugin-authoring skill and are not covered by this license.
