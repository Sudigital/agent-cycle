---
name: frontend-design-web
description: Web and fullstack UI rules for pages, dashboards, forms, and component trees. Load with frontend-design on a web workspace; pairs with shadcn or ui-sdk.
---

# Frontend Design — Web / Fullstack

`skill://frontend-design` owns the shared visual direction, typography, copy,
and self-critique. This skill adds the rules that only hold in a browser.

## Composition

- The hero or first viewport is the first thing a visitor sees. Open with the
  most characteristic thing in the subject's world in the form that fits it
  best: a headline, an image, an animation, a live demo, or an interactive
  moment.
- Design from the smallest viewport up, then check wide layouts. Test at a
  narrow phone width, a laptop width, and a wide desktop width; never let
  content clip or require horizontal scroll.
- Keep line lengths comfortable on wide screens and let tables, shells, and
  sidebars collapse at the breakpoint where they stop fitting.
- Build the loading, empty, error, and disabled states as real states, not as
  afterthoughts. A failed action keeps the user's input and names the next step.

## CSS and layout discipline

- Avoid selector fights: do not mix a bare type or section selector with a
  component class that overrides the same spacing. Prefer one naming layer and
  explicit tokens over margin/padding guesses.
- Use CSS custom properties or the project's design tokens for color, spacing,
  radius, and type scale. Do not scatter one-off hex values or pixel margins.
- Respect `prefers-reduced-motion` for every animation that is not an immediate
  response to a user action.
- Never rely on hover alone to reveal the only path to an action; keyboard and
  touch users must reach it too.

## Component layer

Read `docs/agents/ui.md` and use the layer the project declares:

- `components.json` → `shadcn`; add components from the registry and edit the
  copied source in place.
- `@ui-sdk/*` → `ui-sdk`; compose behaviors from `@ui-sdk/core` and style the
  app's slots through `data-slot` and state attributes.
- Neither, new interface → pick one at the ticket and record the choice in
  `## Decisions`; use a project-wide ADR only when the choice is hard to
  reverse.

Never put both behavior layers in one component tree. Keep labels visible or
give every control an accessible name.

## Verify in a browser

- Check color in a real browser: body text 4.5:1, control edges, focus rings,
  and state fills 3:1. jsdom cannot see color.
- Drive the keyboard path, focus order, and ARIA states; not only the mouse
  path.
- Take a screenshot of the actual surface when the environment supports it,
  and compare it with the approved brief or design plan.
