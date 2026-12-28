# Upstream lineage

This file records where each adapted or vendored skill came from. The installer
copies these files and its lock detects drift in a consumer's copy. Repo-owned
skills are authored here and have no upstream row.

## Refreshing

Vendored skills are refreshed by script, never linked:

```bash
node scripts/sync-skills.mjs --check   # pins behind upstream HEAD; exit 1
node scripts/sync-skills.mjs --write   # copy upstream HEAD, bump every pin
```

`--write` reads `source`, `commit`, and `upstreamPath` from `provenance.json`,
rewrites `skills/<name>/` from the source's HEAD, keeps each skill's local
`LICENSE.txt` and any local-only file, and updates the pin here, in
`provenance.json`, and in `THIRD-PARTY-NOTICES.md`. Review the diff, re-apply the
packaging adjustments the skill needs, and run the checks before opening a pull
request. `--only <skill>` refreshes one skill. The scheduled `Upstream` workflow
runs `--check` weekly; it needs a `GITHUB_TOKEN` for the API calls.

Adapted skills are never refreshed automatically: their deltas are the
harness-neutral contract, so an upstream change is ported by hand. The `commit`
column stays the lineage pin.

| Skill                           | Classification | Source                                                                                            | Commit                                     | Upstream path                                       |
| ------------------------------- | -------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------- |
| `grill-with-docs`               | adapted        | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` | `skills/engineering/grill-with-docs`                |
| `handoff`                       | adapted        | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` | `skills/productivity/handoff`                       |
| `grilling`                      | adapted        | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` | `skills/productivity/grilling`                      |
| `domain-modeling`               | adapted        | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `5bcbabacf49c8158152a05ce361e0b5b846dd888` | `skills/engineering/domain-modeling`                |
| `to-spec`                       | adapted        | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `5bcbabacf49c8158152a05ce361e0b5b846dd888` | `skills/engineering/to-spec`                        |
| `to-tickets`                    | adapted        | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `255351f0a1d3a3a1b6fcf87200c1110f5e8c5777` | `skills/engineering/to-tickets`                     |
| `wayfinder`                     | adapted        | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `61703f8f71d668e40369940cc95e0d758d02e67b` | `skills/engineering/wayfinder`                      |
| `tdd`                           | adapted        | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` | `skills/engineering/tdd`                            |
| `code-review-and-quality`       | adapted        | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills)                             | `301b02b12bff98e4688e6984af6556802322bbde` | `skills/code-review-and-quality`                    |
| `notion-cli`                    | adapted        | [makenotion/skills](https://github.com/makenotion/skills)                                         | `10e976aa591995fd60c75ef13beba1a8aa827fcc` | `skills/notion-cli`                                 |
| `pentest`                       | adapted        | [usestrix/strix](https://github.com/usestrix/strix)                                               | `4719329d1c3eb0db796714397551945c514a2301` | `skills/`                                           |
| `diagnosing-bugs`               | vendored       | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `f3fc5632f401156837ee3872f14fe33ccf1024ea` | `skills/engineering/diagnosing-bugs`                |
| `improve-codebase-architecture` | vendored       | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `7739eaed7f8f3915437a8def198a6d0d7206dbc7` | `skills/engineering/improve-codebase-architecture`  |
| `codebase-design`               | vendored       | [mattpocock/skills](https://github.com/mattpocock/skills)                                         | `7739eaed7f8f3915437a8def198a6d0d7206dbc7` | `skills/engineering/codebase-design`                |
| `shadcn`                        | vendored       | [shadcn-ui/ui](https://github.com/shadcn-ui/ui)                                                   | `4233ed1caded8c38f4bc14b14afe1f93ebcaf966` | `skills/shadcn`                                     |
| `ui-sdk`                        | vendored       | [vercel-labs/ui](https://github.com/vercel-labs/ui)                                               | `8ddf4aae9c4e351243c0a06894121adeec8836e1` | `packages/core/skills/ui-sdk`                       |
| `frontend-design`               | adapted        | [anthropics/skills](https://github.com/anthropics/skills)                                         | `41bbe19d1a1a7eaab5e7bb9050a417e5c6cffc8f` | `skills/frontend-design`                            |
| `building-native-ui`            | adapted        | [expo/skills](https://github.com/expo/skills)                                                     | `066928d49a2d25092efe8f32726eaf8bb14b1891` | `plugins/expo-app-design/skills/building-native-ui` |
| `tamagui`                       | adapted        | [tamagui/tamagui](https://github.com/tamagui/tamagui)                                             | `c901b4cc58cd0c7b6bd70d3274715025639db92b` | `skills/tamagui`                                    |
| `material-design-3-ui`          | adapted        | [skydashnet/material-design-3-ui-skill](https://github.com/skydashnet/material-design-3-ui-skill) | `82783f76de4a5b08a60421cae935cf8de7ca1ee8` | `.`                                                 |
| `security-audit`                | vendored       | [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill)             | `c1c8a8c1471069fb0e188eeaff69b8e8db6564a8` | `skills/security-audit`                             |
| `product-brainstorming`         | vendored       | [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins)         | `a518709449b0a32276af38c9b2a2f38c3219f5bc` | `product-management/skills/product-brainstorming`   |

`llm-wiki` is repo-owned: the prose is authored here and follows the pattern in
[Karpathy's LLM Wiki gist](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f);
no gist text is copied, so it has no upstream row. `repo-owned` means the prose
was authored for this kit. `adapted` means upstream prose was changed to fit the
harness-neutral loop. `vendored` means the skill is carried with only the path
and packaging adjustments the kit requires. Every adapted or vendored skill
keeps its upstream license text as `LICENSE.txt`; `provenance.json` records the
source, pin, and license file for those skills.

Skills are discovered one level under `skills/` (`<skill>/SKILL.md`). `skills/`
and `adapters/` are excluded from the formatter (`.oxfmtrc.json`
`ignorePatterns`) so a formatter pass cannot rewrap the prose.
