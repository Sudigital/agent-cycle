# UI layer

How a frontend workspace picks its component layer. `CLAUDE.md` →
**Capability skills** carries the one-line rule; this page carries the
comparison, how a project declares its choice, and how to switch.

Two on-demand skills cover the choice, and a project uses one per component tree:

- **`shadcn`** — components are added as styled source from a registry.
- **`ui-sdk`** — components are behaviors: keyboard, focus, selection,
  dismissal, popups, drag and drop, and the ARIA they need. The app supplies the
  styles.

## What each adds

|                     | `shadcn`                                                  | `ui-sdk`                                                                               |
| ------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| What you get        | Component source copied into the project, with its styles | Behavior primitives, unstyled by default                                               |
| Styles              | Tailwind and semantic tokens from `tailwindCssFile`       | App CSS targeting `data-slot` and state attributes; `@ui-sdk/core/web.css` is optional |
| Frameworks          | React, on Radix or Base UI primitives                     | React, Vue, Svelte, Solid, web components, Angular                                     |
| A missing component | Compose it, or add one from a registry                    | Build it from the same behaviors in `@ui-sdk/core`                                     |
| Docs source         | `npx shadcn@latest docs <component>`                      | `node_modules/@ui-sdk/<framework>/docs/llms.txt`, then one page                        |
| Custom triggers     | `asChild` (Radix) or `render` (Base)                      | `render` on the part                                                                   |
| Agent surface       | —                                                         | `createAgent` tools and WebMCP                                                         |

## How a project declares its choice

- A `components.json` at the project root means `shadcn`.
- Any `@ui-sdk/*` dependency means `ui-sdk`.
- Both installed: split by route or workspace. Never put the two inside one
  component tree — each owns focus, dismissal, and roving tabindex, and two
  owners in one tree fight.
- Neither installed, new interface: pick at the ticket and record the choice in
  its `## Decisions`. A project-wide component convention that is hard to
  reverse becomes an ADR.

Read the installed docs before writing components either way: they match the
version in the project, and the online pages may not.

## Install the skill

Both are on demand, so the core profile never pays for them:

```bash
agent-cycle install --target . --both --with-docs --skill frontend-design,shadcn
agent-cycle install --target . --both --with-docs --skill frontend-design,ui-sdk
```

`frontend-design` guides the visual direction; it is not a component library.

## Rules that hold for both

- Name every control: the component's label part, or `aria-label` when there is
  no visible text. People on screen readers and agents both find controls by
  name.
- Check color in a real browser: text 4.5:1, control edges, focus rings, and
  state fills 3:1. jsdom cannot see color.
- Test the keyboard path, focus order, and ARIA, not just the mouse path.
- Import from the layer's own entries: the project alias for shadcn, the
  component entry for ui-sdk. Never reach into `@ui-sdk/core/internal/*`.
- Do not hand-roll a `role="listbox"`, `"menu"`, `"dialog"`, `"tablist"`,
  `"switch"`, or `"tree"` when the chosen layer ships that component.

## Switching

A cross-layer conversion is its own ticket: one behavior owner per tree, and
both layers do the same work, so a half-moved tree is a defect. Keep the two
apart until every tree on the surface has moved.
