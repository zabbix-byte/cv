# ztrunk.space brand guidelines

> Last updated: 2026-12-06. Tokens live in `frontend/tokens/design-tokens.json`; if this page and that file disagree, the tokens file wins.

## Quick Reference

| Element | Value |
|---------|-------|
| Primary Color | #1C2541 |
| Secondary Color | #4A5578 |
| Accent Color | #F5E663 |
| Primary Font | STIX Two Text |
| Machine Font | Fragment Mono |
| Voice | Plain, human, first person, outcome-focused |

## Purpose

ztrunk.space is the personal site and CV of Vasile Ovidiu Ichim, a software engineer and technical leader. It shows what was built and what it changed. The site's tagline (`TAGLINE` in `cv/content.py`) is the personal line; the PDF keeps the role-focused `HEADLINE_FOCUS`.

The visual language comes from the work itself: software that reads a company's ERP data, forecasts demand and proposes purchase orders. So the materials are purchase orders on carbon paper, ledger sheets and a buyer's highlighter. Everything should look like it belongs on a buyer's desk, not on a startup landing page.

## Voice

### Brand Personality

| Trait | What it means |
|-------|---------------|
| **Plain** | Everyday words. Name things by what they do for people, not how they are built. Tool names belong on the skills page. |
| **Human** | Short sentences, sentence case, straight talk. No selling. |
| **First person** | "I rebuilt", "I led". Results that belong to the whole tenure sit under the company. |
| **Outcome-focused** | Every line says what changed, with the real figure as written in the CV ("about", "almost" included). |

### Do and don't

| Do (from `cv/content.py`) | Don't |
|---------------------------|-------|
| "Made it reliable and cheaper to run: uptime went from about 50% to 99%, and running costs fell almost fivefold." | "Drove operational excellence across a cloud-native stack." |
| "Buyers ask it questions in plain language; it looks into their data, explains what's going on and suggests changes that only apply once they approve them." | "Leveraged an agentic RAG pipeline with tool use." |
| "Splitting the work into batches cut a nightly run from 175 to 25 minutes." | "Significantly improved performance." |
| "For every product and warehouse it tries 11 models and keeps the one that predicts best." | "State-of-the-art ML forecasting." |

### Prohibited

| Avoid |
|-------|
| Client names |
| Em dashes |
| Arrows appended to link text |
| Middle-dot meta strings |
| Uppercase tracked labels |

Instead: "more than 50 enterprise B2B clients" rather than names; a comma, a colon or a full stop; plain link text; a sentence; sentence case. Describe work done and what it changed. The only public address is zabbix@ztrunk.space.

## Color Palette

One accent: the highlighter. Yellow is the default pen; a set of three more (pink, green, blue) gives each employer its own colour: IBM yellow, Inditex pink, Valerdat green, Dataxip blue. On the home chapter the set marks one piece of work per step, on its number and in its drawing. Everything else is paper and ink.

### Primary Colors

| Name | Hex | Role |
|------|-----|------|
| Ink | #1C2541 | Text, dots, rules that carry meaning |

### Secondary Colors

| Name | Hex | Role |
|------|-----|------|
| Secondary ink | #4A5578 | Dates, captions, labels, machine text |

### Accent Colors

| Name | Hex | Role |
|------|-----|------|
| Highlighter | #F5E663 | A stroke behind ink. Never text, never a border, never decoration on its own |
| Highlighter set | #F7B5D2 pink, #BDEBA5 green, #AEDCF3 blue | One per employer (Inditex pink, Valerdat green, Dataxip blue; IBM keeps yellow), through the `--company-*` tokens. Home chapter: steps 2 to 4 (step 1 is yellow) |

### Neutral Palette

| Name | Hex | Role |
|------|-----|------|
| Paper | #F6F7F4 | Page background |
| Paper raised | #FCFCFA | Sheets laid on the page |
| Rule | #D5DAE3 | Ledger lines, borders |
| On highlighter | #11172A | Ink on the stroke |

### Dark Mode

Carbon paper: the same roles, inverted.

| Name | Hex | Role |
|------|-----|------|
| Paper | #11172A | Page background |
| Paper raised | #171F37 | Sheets |
| Ink | #E9ECF2 | Text, dots |
| Secondary ink | #98A2B8 | Dates, captions |
| Rule | #273150 | Ledger lines |
| Highlighter | #E8D84A | Stroke behind ink; ink on it switches to #11172A |
| Highlighter set | #E29BBD pink, #A3D48B green, #8FC6E4 blue | As in light mode |

### Accessibility

WCAG 2.1 contrast, measured: ink on paper 14.05:1, secondary ink on paper 6.82:1, ink on the highlighter 11.78:1. Dark: ink 15.04:1, secondary ink 6.95:1, on-highlighter ink on the stroke 12.16:1. The highlighter on paper is only 1.19:1, so it can never carry meaning by itself: the ink on it does. On-highlighter ink on the set: pink 10.59:1, green 13.21:1, blue 12.15:1; dark 8.19:1, 10.47:1, 9.63:1.

## Typography

### Font Stack

```css
--font-heading: 'STIX Two Text', Georgia, serif;
--font-body: 'STIX Two Text', Georgia, serif;
--font-mono: 'Fragment Mono', ui-monospace, monospace;
```

- STIX Two Text for everything people read. Self-hosted: `static/fonts/stix-var-latin.woff2` (variable, 400 to 700) and `static/fonts/STIXTwoText-Italic.woff2`.
- Display: weight about 520, tracking -0.03em, tight leading. Body: 400 with generous leading (1.58).
- Fragment Mono (`static/fonts/FragmentMono-Regular-latin.woff2`, plus `-latin-ext` for Romanian) only for machine-like text: the address, years on an axis, a hex dump, code.
- The PDF CV sets STIX Two Text too (regular, semibold, italic), from TrueType files in `services/fonts/` made by `docs/brand-src/build_pdf_fonts.py`: the fonts built into PDF readers have no ă, ș or ț.
- Sentence case everywhere. Lining figures for numbers.

## The highlighter rule

- It is the only accent, and it always sits behind ink, like a buyer marking the line that matters.
- The pink, green and blue pens belong to employers and appear only next to that employer's work: the home chapter, the phrase marked in each role, the page-head drawings and the stack matrix. The home profile names IBM, Inditex and Valerdat, each behind its own pen. Where no employer is involved (the hero tagline, the story, Research, Education) the pen is yellow.
- One stroke per image. In text, one phrase per role or section: the one a reader should take away, which is the result where there is one (a number when there is one), otherwise what was built and for whom (the `mark` keys in `cv/content.py`). Never a tool name or a label: those are set in the machine face instead.
- The PDF CV has no highlighter, so it sets the same phrases in semibold (`bolded` in `services/pdf_service.py`): the profile's three employer phrases and the one phrase per role. Nothing else in its running text is bold, so paper and screen point at the same things.
- Its shape: a felt-tip band with chisel-cut, slightly ragged ends and a small tilt (1 to 3 degrees), drawn behind the text with a little padding either side.
- In data, it marks the part that predicts: the forecast. Dots on the stroke switch to on-highlighter ink.

## Motion

- One orchestrated moment per page: on the home page, the name setting, the field of dots (a night sky that prints the portrait, only in the hero), then the highlighter drawn left to right across the tagline; on the inner pages, the drawing next to the title printing in once, mark by mark.
- A highlight in the text below the fold is drawn once, left to right, when it scrolls into view. Apart from the drawings below, nothing else moves on its own.
- On Projects, the before-and-now bars grow once, row by row, and the drawing beside each pipeline step prints in once when a third of it is on screen. A few of them keep one small loop going while they stay in view (a file travelling down the feed, contracts being checked, tools answering) and stop when they leave it.
- The ink drawings (below) work the same way: each prints in once, line by line, when it scrolls into view, and keeps one or two small loops going while it is on screen: a flame or a lit window that flickers, gears that turn, a spanner that swings on its nail, a letter or a scroll that floats, pallets and a truck that move off, a clock hand that goes round, scales that sway.
- Scroll-linked motion only where it explains something: on wide screens the home chapter (Work I'm proud of) holds still while its four pieces of work take turns, each with its ink drawing on the right, printed in as its step comes up.
- Motion that answers an action (opening, expanding, confirming) is welcome. No fade-and-slide on every section, no hover effects on every card.
- Reduced motion is respected: everything is shown in its final state, nothing scrubs with scroll, the highlighter is simply there.
- Timing from the tokens: 160, 240 and 600 ms, easing cubic-bezier(0.22, 1, 0.36, 1).

## Imagery

- Hand-built SVG from the subject: ledger rules with text sitting on them, dot fields (one dot per product in a warehouse), order lines, sheets of paper.
- Draw from real content: role dates, the stack matrix, a real headline. Never invent figures.
- Each inner page has one drawing next to its title, inline SVG coloured by the site's CSS so it follows dark mode: Experience a timeline of employers, Projects stock turning into a forecast, Research the first bytes of a Windows executable read by the highlighter. Skills, Education and Press use an ink drawing instead (below). Hidden in Quick read and in print.
- Ink drawings, for the personal and the playful: hand-drawn night scenes with a pale moon (the one highlighter; paper where the drawing belongs to a step with its own pen), lines that bow and lean, ground that ends in a curl, a few black-and-white stripes, no words. One beside each paragraph of the story on the home page (the first computer taken apart, a rack and a router, a tall office and a small house far away, a tower built block by block), one beside each piece of work in the home chapter, in that step's pen (a public building whose clock keeps going, with the servers behind it; a planning board and a dress form; a patched lighthouse and a fence that stands again; scales weighing a feather against the stock, and an order waiting for its stamp), a window with a spider beside Inside Windows, a mailbox beside Contact, a wall of tools for Skills, a stair of books up to the moon for Education, newspapers flying off for Press, and on Projects, after the pipeline, the whole path as one night scene: ERP files sliding into a machine, pallets on a belt to a warehouse, a truck leaving. Never a character or a scene from a film. Hidden in Quick read and in print.
- Projects also draws each step of the pipeline (rules, ingest, forecast, optimizer, platform, agents) beside its paragraph, and the CV's before-and-now figures as bars to scale, read from `cv.LEDGER`. The drawings' words come from `cv.PIPELINE_ART` in each language; the only figures in them are the ones the steps state. Hidden in Quick read and in print; the bars stay, finished.
- Light palette for share images; dark only where the context is dark (the dark GitHub header).
- No gradient washes, no glassmorphism, no grey drop shadows, no glows, no emoji, no stock or AI-generated pictures.

## Monogram

Lowercase "vi" in STIX Two Text over a highlighter stroke, with the dot of the i and the tops of the letters rising above it. The letters are paths, so the files need no fonts.

- `monogram.svg` is the full mark on a paper tile. `favicon.svg` is a heavier, simplified cut for 16 to 48 px and follows the browser's colour scheme.
- Keep the paper tile around it. Don't recolour it, outline it, add shadows or set it on photographs.

## Where assets live

| Asset | Path | Size |
|-------|------|------|
| Monogram | `static/img/brand/monogram.svg` | vector, 512 px nominal |
| Favicon | `static/img/brand/favicon.svg`, `favicon-32.png` | vector, 32 x 32 |
| Touch and app icons | `static/img/brand/apple-touch-icon.png`, `icon-512.png` | 180 x 180, 512 x 512 |
| Share images | `static/img/og/{home,experience,projects,research,skills,press,education,walkthrough}.png` | 1200 x 630 |
| LinkedIn banner | `static/img/brand/linkedin-banner.png` | 1584 x 396 |
| GitHub README card | `/github.svg?theme=light|dark` (`services/github_card.py`), fonts from `build_card_fonts.py` | 880 wide, live totals |
| GitHub header | `static/img/brand/github-header.png`, `github-header-dark.png` | 1280 x 320 |
| Page-head drawings | `templates/partials/heads/{experience,projects,research}.svg` | inline SVG |
| Ink drawings | `templates/partials/ink/` from `build_ink_art.py`: `story-1` to `story-4`, `step-1` to `step-4`, `internals`, `contact`, `skills`, `education`, `press`, `night` | inline SVG, 200 x 200 (internals 220, steps 240, skills, education and press 260 wide; night 640 x 220) |
| Pipeline drawings | `templates/partials/pipeline/{rules,ingest,forecast,optimizer,platform,agents}.svg` from `build_pipeline_art.py`, Django templates worded by `cv.PIPELINE_ART` | inline SVG, 320 x 240 |
| Hero portrait | `static/img/portrait/` from `build_portrait.py`: a halftone, dots that grow with the shadows on paper and with the light in dark mode | 88 cells wide |
| Photos | `static/img/prints/` from `build_prints.py`: printed in the one ink, with a positive for dark mode; Dataxip on the experience page, the home rack beside the story; hidden in Quick read and print | 720 wide WebP |
| Generator | `docs/brand-src/` | `python -X utf8 docs/brand-src/build_all.py`; drawings: `build_heads.py`, `build_pipeline_art.py`, `build_ink_art.py` |

The generator needs fonttools, brotli, Pillow and Microsoft Edge (set `EDGE` to use another Chromium). It reads copy from `cv/content.py` and fonts from `static/fonts`.
