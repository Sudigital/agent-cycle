---
name: frontend-design-mobile
description: Native mobile UI rules for touch screens, safe areas, platform navigation, and mobile accessibility. Load with frontend-design on a mobile app; pairs with building-native-ui, tamagui, or material-design-3-ui.
---

# Frontend Design — Mobile App

`skill://frontend-design` owns the shared visual direction, typography, copy,
and self-critique. This skill adds the rules that only hold on a native mobile
device. This is not a small browser: never copy web layout, hover, or CSS habits
into it.

## Touch and layout

- Make every tap target at least 44 pt on iOS and 48 dp on Android, with enough
  spacing that adjacent targets are not mistaken for one.
- Design for the primary action within thumb reach; keep destructive actions
  separated from the normal path.
- Respect safe areas, notches, cutouts, the home indicator, edge-to-edge system
  bars, and the software keyboard/IME. Content scrolls above the keyboard
  instead of being covered by it.
- Design for the available window, not a guessed device category: phones,
  foldables, tablets, and landscape all use the same screen.
- Check large text and display scaling; avoid fixed-height rows that clip
  scaled type.

## Platform conventions

- Follow the target platform's navigation conventions: native tab and stack
  patterns, the system back gesture/button, and platform sheets and pickers.
- Prefer the platform's native controls when they solve the interaction;
  style custom controls with tokens, states, motion, and accessibility as well
  as the platform components do.
- Match the platform's safe typography and density: iOS and Android differ in
  default rhythm; don't ship a web dashboard shell on a phone.
- Support light and dark themes from semantic tokens (Material 3 roles when
  using `skill://material-design-3-ui`, Tamagui tokens when using
  `skill://tamagui`); never hardcode colors on screens.

## Motion and feedback

- Motion answers the user's action (open, expand, confirm, dismiss) and shows
  what changed; avoid decorative ambient animations that burn battery.
- Use the platform's native/reanimated animation driver and respect the
  system's reduced-motion setting.
- Give every action immediate feedback: pressed/disabled/loading/error states,
  haptics where appropriate, and an empty state that offers the next action.

## Accessibility

- Give every control an accessible label, role, and state; test with a screen
  reader, not only by sight.
- Keep focus order and modal/sheet dismissal correct; never trap a user behind
  content that a hardware back action cannot close.
- Do not rely on color alone for state; pair it with text, icon, or shape.
- Keep text selectable and controls reachable with one hand.

## Performance and verification

- Use virtualized lists for long collections, memoize expensive rows, and keep
  image sizes tied to their rendered size.
- Test on a device or simulator where available, and record a real click/tap
  path with screenshots or a recorded run in `## Verify`.
- Use `skill://building-native-ui` for Expo Router structure, native controls,
  tabs, sheets, and media; `skill://tamagui` for styled components and tokens;
  `skill://material-design-3-ui` for Material 3 roles, components, and adaptive
  layouts.
- Do not add web-only dependencies, DOM/CSS-only tricks, or desktop hover menus
  to a native screen.
