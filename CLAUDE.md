# Wave Visualizer: working notes

## Readable text in both themes (required)

The app has a light theme (ruled paper) and a dark theme (chalkboard). Every change must keep text readable in both:
at least 4.5:1 contrast for normal text and 3:1 for large text (WCAG AA).

- Run `npm run test:contrast` after any change to colours, CSS, inline styles, canvas drawing or new text. It must pass.
  (First time: `npm install && npx playwright install chromium`.)
- Never hard-code a text colour in an inline style (`color:#334155` was unreadable on the chalkboard).
  Use the theme variables: `--ink`, `--pen`, `--pencil`, `--faint`, `--ok`, `--bad`, `--blue`, `--orange`, `--purple`, `--green`, `--red`.
- Backgrounds: use `--paper`, `--card`, `--btn`, `--sticky`, never `#fff`.
- Palette colours (`COL`) are bright, for lines. As text:
  - in HTML they get darker shades in light mode and lighter ones in dark mode via the `[style*="color:#…"]` rules in the CSS;
    add a rule for both themes when a new palette colour is used for text;
  - on canvases, `text()` swaps them through `TEXT_INK`; add an entry when drawing text in a new colour.
- Canvases are drawn once in light colours; the dark theme flips them with a CSS filter. Draw canvas backgrounds in white (`#fff`), not other light tints.
