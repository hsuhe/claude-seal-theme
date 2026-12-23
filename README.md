# Seal Theme for Claude Code

English | [繁體中文](README.zh-TW.md)

A Claude Code theme mod in icy-mist and deep-sea colors. Behind your conversation is a living polar sea: five seals swim beneath the surface (one is chasing a school of fish), another lounges on an ice floe, and there are icebergs, jellyfish, kelp, starfish and an aurora.

| Dark mode (night) | Light mode (day) |
| --- | --- |
| <picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/preview-night-still.svg"><img src="assets/preview-night.svg" alt="The polar sea background in dark mode"></picture> | <picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/preview-day-still.svg"><img src="assets/preview-day.svg" alt="The polar sea background in light mode"></picture> |

The previews show the background alone. In use, your conversation sits on top of it. If your system is set to reduce motion, the previews switch to still versions.

## Features

- Dark mode is a night sea with an aurora and stars; light mode is a daytime ice field.
- The background has no veil or blur over it.
- It follows the Windows transparency effects setting. When that is on, the area around the message box and behind question prompts is see-through, so the seabed shows. When it is off, or on another system, the app paints those areas a solid color. The scene then sits above the message box, and the seabed takes the same color, so it runs into the area around the message box. In dark mode the sea also deepens to that color, so the block behind question prompts blends in.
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

- When a session starts, it runs `C:\Windows\System32\reg.exe query` once to read whether Windows transparency effects are on (`$.process.run`). It only reads that one value and changes nothing. Where the command can't run, such as on macOS, it counts as off.
- It then applies the seal color theme and the animated background (`$.theme.set`). If the color check finds a problem that would stop the desktop app from painting the theme, it shows that line as a toast (`$.ui.toast`).
- When the desktop or mobile app draws the background, it supplies the polar sea scene, an SVG written in `hooks/scene.ts`, in the version that fits the transparency setting.
- In the desktop app, it wraps each of Claude's replies in an outlined frame.

The two drawing hooks use `$.ui.resolve` only to get the app's own `Svg` and `Box` components. `hooks/make-colors.js` turns a few base colors into the full light and dark color sets, once, when the module loads.

The plugin makes no network requests, doesn't read or write files, starts no process other than the `reg.exe` query above, and doesn't collect, store or send any data. It loads no external images or fonts: the whole background comes from the SVG in `hooks/scene.ts`.

`scripts/previews.ts` only regenerates the README previews. Claude Code never loads it.

## Known limitations

- The theme doesn't show in the terminal, in cloud sessions, or in the mobile app (including Remote Control sessions).
- The reply frame's border color is fixed and tuned for dark mode.
- The transparency setting is read only when a session starts. If you turn transparency effects off during a session, the background is covered until you start a new one.
- With transparency effects off, the space left under the scene is a fixed height, so a taller message box covers the seabed. Anything that swims behind a question prompt is cut off at its edge, and in light mode the block behind the prompt is still visible.

## License

MIT, see [LICENSE](LICENSE). `hooks/make-colors.js` and `hooks/make-colors.d.ts` are copied unchanged from Claude Code's plugin-authoring skill and are not covered by this license.
