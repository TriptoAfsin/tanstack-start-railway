# Design: TanStack Start on Railway

The locked system. Every UI change in this repo (and the Eve chat UIs that reuse it) reads this first. Change it on
purpose; the file is the rule. Mock-ups: https://claude.ai/artifact/Beu5VYzeD7eoJ6tqDkc9fi (top row, "Chosen").

## System
- Genre: modern-minimal, app screens
- Layout: left rail nav (232px) beside the content; under 40rem the rail becomes a 56px top bar and the nav a bottom
  tab bar. Five destinations at most in the rail: Dashboard, Contacts, Companies, Deals, Settings.
- Look: rounded, warm paper, one green accent. Light first, dark as an equal.

## Tokens
`src/styles/tokens.css` is the source of truth. Rebrand by changing `--primary` (and its `-foreground`), the three font
variables and `--radius`; everything else follows. Names follow shadcn so its components pick them up.
```css
:root {
  --background: oklch(97.6% 0.011 88);   --card: oklch(99.6% 0.004 88);   --foreground: oklch(21% 0.025 170);
  --muted: oklch(92.5% 0.012 110);       --muted-foreground: oklch(44% 0.02 170);
  --border: oklch(89% 0.012 120);        --input: oklch(89% 0.012 120);
  --primary: oklch(50% 0.13 160);        --primary-foreground: oklch(99% 0.005 160);   --ring: oklch(50% 0.13 160);
  --destructive: oklch(50% 0.17 27);
  --font-heading: "Schibsted Grotesk", system-ui, sans-serif;
  --font-sans: "Instrument Sans", system-ui, sans-serif;
  --font-mono: "DM Mono", ui-monospace, monospace;
  --radius: 14px;   /* cards; controls use calc(var(--radius) - 4px); buttons and tags are pills */
}
.dark {
  --background: oklch(13% 0.01 170);     --card: oklch(17% 0.012 170);    --foreground: oklch(94% 0.012 120);
  --muted: oklch(24% 0.012 170);         --muted-foreground: oklch(72% 0.015 140);
  --border: oklch(27% 0.012 170);        --input: oklch(27% 0.012 170);
  --primary: oklch(72% 0.13 160);        --primary-foreground: oklch(16% 0.02 170);    --ring: oklch(76% 0.13 160);
  --destructive: oklch(72% 0.14 27);
}
```
Type: body 16px (tables 14px), h1 24px heading face, numbers and dates in the mono face. Never tracked capitals.

## Controls
- Primary: `--primary` fill, pill, 40px tall (44px on phones). Secondary: 1px `--border` outline, same shape.
- Inputs 40–44px, radius `calc(var(--radius) - 4px)`. Hit targets at least 44px. Every control has `:focus-visible`
  (2px `--ring`, offset 2px), shown instantly.
- Current nav item: `--primary` at 12% behind it on desktop; a top border in `--primary` in the phone tab bar.
- Stage tags: pill, `--primary` at 12%, no border.

## Every data region has four states
- **Loading**: a skeleton shaped like the real content (same rows, columns and tiles), `--muted` blocks, an opacity
  pulse of 1.4s; `aria-busy="true"` on the region. Never a lone spinner for a list or table.
- **Empty**: an outline icon, one heading, one sentence on what this is, one primary action (two at most).
- **Error**: `role="alert"`, `--destructive` border and icon, what likely happened in plain words, "Try again".
- **Full**: the data. Lists and tables scroll inside an `overflow-x: auto` box; on phones table rows become two-line
  cards (name and value on top, stage below).
- Buttons that submit show a pending state (disabled, label changes to "Saving…") instead of a spinner overlay.

## Motion
- Brisk and small: `transform` and `opacity` only, 150–200ms. Under `prefers-reduced-motion: reduce` the skeleton
  stops pulsing and nothing moves.

## Don't
- No gradients, glows, emoji icons, cards inside cards, decorative status dots or invented metrics.
- No colour or font outside the tokens above.
