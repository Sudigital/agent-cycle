# Third-party notices

This repository's own prose is MIT (see `LICENSE`). Every adapted or vendored
skill keeps its upstream license text as `LICENSE.txt` in its skill directory,
and this file records the source, pinned commit, license, and license file for
every adapted or vendored skill in `skills/`. Repo-owned skills are authored
here and have no third-party notice.

| Skill                           | Source                                                   | Commit                                     | License    | License file                                       | Changes                                                                                |
| ------------------------------- | -------------------------------------------------------- | ------------------------------------------ | ---------- | -------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `grill-with-docs`               | https://github.com/mattpocock/skills                     | `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` | MIT        | `skills/grill-with-docs/LICENSE.txt`               | Adapted: workflow contract, tracker interface, stage mapping.                          |
| `handoff`                       | https://github.com/mattpocock/skills                     | `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` | MIT        | `skills/handoff/LICENSE.txt`                       | Adapted: ticket and handoff-path conventions.                                          |
| `grilling`                      | https://github.com/mattpocock/skills                     | `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` | MIT        | `skills/grilling/LICENSE.txt`                      | Adapted: kit skill names, harness-neutral wording.                                     |
| `domain-modeling`               | https://github.com/mattpocock/skills                     | `5bcbabacf49c8158152a05ce361e0b5b846dd888` | MIT        | `skills/domain-modeling/LICENSE.txt`               | Adapted: kit ADR format, `docs/agents/domain.md` layout, companion links.              |
| `to-spec`                       | https://github.com/mattpocock/skills                     | `5bcbabacf49c8158152a05ce361e0b5b846dd888` | MIT        | `skills/to-spec/LICENSE.txt`                       | Adapted: kit tracker interface, Spec page template and seams gate.                     |
| `to-tickets`                    | https://github.com/mattpocock/skills                     | `255351f0a1d3a3a1b6fcf87200c1110f5e8c5777` | MIT        | `skills/to-tickets/LICENSE.txt`                    | Adapted: kit tracker interface, parent/blocking conventions and review quiz.           |
| `wayfinder`                     | https://github.com/mattpocock/skills                     | `61703f8f71d668e40369940cc95e0d758d02e67b` | MIT        | `skills/wayfinder/LICENSE.txt`                     | Adapted: kit tracker interface, Wayfinding operations, available skill names.          |
| `tdd`                           | https://github.com/mattpocock/skills                     | `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` | MIT        | `skills/tdd/LICENSE.txt`                           | Adapted: ticket and plan references generalized.                                       |
| `code-review-and-quality`       | https://github.com/addyosmani/agent-skills               | `301b02b12bff98e4688e6984af6556802322bbde` | MIT        | `skills/code-review-and-quality/LICENSE.txt`       | Adapted: project-specific review references generalized.                               |
| `notion-cli`                    | https://github.com/makenotion/skills                     | `10e976aa591995fd60c75ef13beba1a8aa827fcc` | MIT        | `skills/notion-cli/LICENSE.txt`                    | Adapted: data-source query path, placeholder ids, tracker interface.                   |
| `pentest`                       | https://github.com/usestrix/strix                        | `4719329d1c3eb0db796714397551945c514a2301` | Apache-2.0 | `skills/pentest/LICENSE.txt`                       | Adapted: generic target paths and report destinations. Wraps the Strix CLI.            |
| `diagnosing-bugs`               | https://github.com/mattpocock/skills                     | `f3fc5632f401156837ee3872f14fe33ccf1024ea` | MIT        | `skills/diagnosing-bugs/LICENSE.txt`               | Vendored.                                                                              |
| `improve-codebase-architecture` | https://github.com/mattpocock/skills                     | `7739eaed7f8f3915437a8def198a6d0d7206dbc7` | MIT        | `skills/improve-codebase-architecture/LICENSE.txt` | Vendored: `domain-modeling` skill reference kept as prose.                             |
| `codebase-design`               | https://github.com/mattpocock/skills                     | `7739eaed7f8f3915437a8def198a6d0d7206dbc7` | MIT        | `skills/codebase-design/LICENSE.txt`               | Vendored.                                                                              |
| `shadcn`                        | https://github.com/shadcn-ui/ui                          | `4233ed1caded8c38f4bc14b14afe1f93ebcaf966` | MIT        | `skills/shadcn/LICENSE.txt`                        | Vendored.                                                                              |
| `ui-sdk`                        | https://github.com/vercel-labs/ui                        | `8ddf4aae9c4e351243c0a06894121adeec8836e1` | Apache-2.0 | `skills/ui-sdk/LICENSE.txt`                        | Vendored.                                                                              |
| `frontend-design`               | https://github.com/anthropics/skills                     | `41bbe19d1a1a7eaab5e7bb9050a417e5c6cffc8f` | Apache-2.0 | `skills/frontend-design/LICENSE.txt`               | Adapted: shared prose made platform-neutral; web rules moved to `frontend-design-web`. |
| `building-native-ui`            | https://github.com/expo/skills                           | `066928d49a2d25092efe8f32726eaf8bb14b1891` | MIT        | `skills/building-native-ui/LICENSE.txt`            | Adapted: pinned the pre-split expo-app-design revision; packaged under the kit name.   |
| `tamagui`                       | https://github.com/tamagui/tamagui                       | `c901b4cc58cd0c7b6bd70d3274715025639db92b` | MIT        | `skills/tamagui/LICENSE.txt`                       | Adapted: v2-era `$` token examples retained; upstream now targets v3.                  |
| `material-design-3-ui`          | https://github.com/skydashnet/material-design-3-ui-skill | `82783f76de4a5b08a60421cae935cf8de7ca1ee8` | MIT        | `skills/material-design-3-ui/LICENSE.txt`          | Adapted: repository-root skill repackaged as a skill directory; LICENSE renamed.       |
| `security-audit`                | https://github.com/cloudflare/security-audit-skill       | `c1c8a8c1471069fb0e188eeaff69b8e8db6564a8` | MIT        | `skills/security-audit/LICENSE.txt`                | Vendored.                                                                              |
| `product-brainstorming`         | https://github.com/anthropics/knowledge-work-plugins     | `a518709449b0a32276af38c9b2a2f38c3219f5bc` | Apache-2.0 | `skills/product-brainstorming/LICENSE.txt`         | Vendored: added `disable-model-invocation` frontmatter.                                |

## MIT license texts

Each MIT-licensed skill carries the upstream MIT text verbatim in
`skills/<skill>/LICENSE.txt`. The copyright lines are:

- `grill-with-docs`, `domain-modeling`, `to-spec`, `to-tickets`, `wayfinder`,
  `handoff`, `grilling`, `tdd`, `diagnosing-bugs`,
  `improve-codebase-architecture`, `codebase-design` — Copyright (c) 2026 Matt
  Pocock.
- `code-review-and-quality` — Copyright (c) 2025 Addy Osmani.
- `notion-cli` — Copyright (c) 2026 Notion Labs, Inc.
- `shadcn` — Copyright (c) 2023 shadcn.
- `security-audit` — Copyright (c) 2025-2026 Cloudflare, Inc.
- `building-native-ui` — Copyright (c) 2025-present 650 Industries, Inc. (aka Expo).
- `tamagui` — Copyright (c) 2020 Nate Wienert; Copyright (c) 2015-present Nicolas
  Gallagher; Copyright (c) 2015-present Facebook, Inc.; Copyright (c) 2021 Radix;
  Copyright (c) 2017 Carmelo Pullara; Copyright (c) 2018 Framer B.V.
- `material-design-3-ui` — Copyright (c) 2026 Material Design 3 UI Skill contributors.

The MIT permission notice and warranty disclaimer are reproduced in each file,
as the license requires.

## Apache License 2.0 texts

- `skills/frontend-design/LICENSE.txt` — from `anthropics/skills`; the file
  carries the unmodified Apache License 2.0 text.
- `skills/product-brainstorming/LICENSE.txt` — from
  `anthropics/knowledge-work-plugins`; the file carries the unmodified Apache
  License 2.0 text.
- `skills/ui-sdk/LICENSE.txt` — from `vercel-labs/ui`; the file carries the
  unmodified Apache License 2.0 text.
- `skills/pentest/LICENSE.txt` — from `usestrix/strix`, Copyright 2025
  OmniSecure Inc. (see the file for the exact notice).

All four files are distributed unmodified under the Apache License, Version 2.0.
You may obtain a copy of the license at
<https://www.apache.org/licenses/LICENSE-2.0>.

## Strix CLI

`skills/pentest` wraps the Strix command-line tool. Strix itself is not
vendored; install it from its upstream project and comply with its Apache-2.0
terms when you run it.
