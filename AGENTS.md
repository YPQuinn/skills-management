## Agent skills

### Issue tracker

Issues are tracked as local Markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Domain docs

This repository uses a single-context domain documentation layout with its glossary at `docs/CONTEXT.md`. See `docs/agents/domain.md`.

## Tone UI (TN-BRAND-111)

All WebUI page styling and UI components **must use Tone UI**, vendored under `internal/webui`:

- Components: `src/components/ui/*` and `src/components/tone/*`.
- Styles and tokens: `src/styles/tone.css`, `src/styles/tone-theme-override.css` (`slate` canvas + `apple-graphite` accent, generated via `tone.mjs theme`), and `src/styles/tone-tailwind.css`; style with `--tone-*` semantic variables.
- Icons: `lucide-react` with `strokeWidth={1.5}`. Agent brand logos stay on `@lobehub/icons-static-svg`.

Do not introduce Appica, Radix, or another component library. Do not use the default Tailwind palette or hardcoded colors.

Load Tone UI guidance progressively. Pull only the cards the current files need with `node <tone-ui-skill>/scripts/tone.mjs start`, `api <slug>`, or `recipe <name>`. Do not load the full `tone.css` or L3 documents into context.

Keep the WebUI offline and CSP-safe:

- The app must not request `tonenote.chendahuang.com` or any other Tone host at runtime.
- Keep the system font stack: `index.html` sets `data-tone-font="system"`.

After any WebUI change, run the offline compliance gate from `internal/webui`:

```sh
node <tone-ui-skill>/scripts/tone.mjs audit src/ --align --receipt
```

## Rules

Follow rules in `docs/rules/anti-overengineering.md`