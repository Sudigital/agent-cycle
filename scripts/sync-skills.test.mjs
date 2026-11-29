import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { contentsUrl, listFiles, parseSource, rawUrl, refresh, rewritePin } from "./sync-skills.mjs";
import { drop, makeRoot, put } from "./test-helpers.mjs";

const OLD = "a".repeat(40);
const NEW = "b".repeat(40);

test("parses a GitHub source URL", () => {
  assert.deepEqual(parseSource("https://github.com/mattpocock/skills"), {
    owner: "mattpocock",
    repo: "skills",
  });
  assert.deepEqual(parseSource("https://github.com/owner/repo.git/"), { owner: "owner", repo: "repo" });
  assert.throws(() => parseSource("git@github.com:owner/repo.git"), /unsupported source/);
});

test("rewrites only the requested skill's pin", () => {
  const markdown = ["| `a` | x | `" + OLD + "` |", "| `b` | x | `" + OLD + "` |"].join("\n");
  const result = rewritePin(markdown, "b", NEW);
  assert.equal(result, ["| `a` | x | `" + OLD + "` |", "| `b` | x | `" + NEW + "` |"].join("\n"));
});

test("lists files recursively and skips upstream license files", async () => {
  const source = { owner: "o", repo: "r" };
  const entries = new Map([
    [
      contentsUrl(source, OLD, "skills/x"),
      [
        { type: "file", name: "SKILL.md", path: "skills/x/SKILL.md" },
        { type: "file", name: "LICENSE", path: "skills/x/LICENSE" },
        { type: "dir", name: "rules", path: "skills/x/rules" },
      ],
    ],
    [contentsUrl(source, OLD, "skills/x/rules"), [{ type: "file", name: "one.md", path: "skills/x/rules/one.md" }]],
  ]);
  const client = { getJson: async (url) => entries.get(url) };
  const files = await listFiles(client, source, OLD, "skills/x");
  assert.deepEqual(files, [
    { relative: "SKILL.md", url: rawUrl(source, OLD, "skills/x/SKILL.md") },
    { relative: "rules/one.md", url: rawUrl(source, OLD, "skills/x/rules/one.md") },
  ]);
});

function seed(root, { pin = OLD } = {}) {
  put(
    root,
    "provenance.json",
    JSON.stringify(
      {
        skills: [
          {
            path: "skills/foo",
            classification: "vendored",
            source: "https://github.com/owner/repo",
            commit: pin,
            upstreamPath: "skills/foo",
            license: "MIT",
            licenseFile: "LICENSE.txt",
          },
        ],
      },
      null,
      2,
    ),
  );
  put(root, "UPSTREAM.md", `| \`foo\` | vendored | https://github.com/owner/repo | \`${pin}\` | skills/foo |\n`);
  put(root, "THIRD-PARTY-NOTICES.md", `| \`foo\` | https://github.com/owner/repo | \`${pin}\` | MIT |\n`);
  put(root, "skills/foo/SKILL.md", "local body\n");
  put(root, "skills/foo/LICENSE.txt", "local license\n");
  put(root, "skills/foo/notes.md", "local note\n");
}

function client({ head = NEW, content = "upstream body\n" } = {}) {
  return {
    getJson: async (url) => {
      if (url.includes("/commits?")) return [{ sha: head }];
      if (url.includes("/contents/")) {
        return [
          { type: "file", name: "SKILL.md", path: "skills/foo/SKILL.md" },
          { type: "file", name: "LICENSE", path: "skills/foo/LICENSE" },
        ];
      }
      throw new Error(`unexpected URL ${url}`);
    },
    getText: async () => content,
  };
}

test("reports a pin behind upstream and fails", async () => {
  const root = makeRoot();
  try {
    seed(root);
    const lines = [];
    const code = await refresh({ root, client: client(), log: (line) => lines.push(line) });
    assert.equal(code, 1);
    assert.match(lines.join("\n"), /foo: pin aaaaaaa is behind upstream bbbbbbb/);
  } finally {
    drop(root);
  }
});

test("passes when every pin matches upstream", async () => {
  const root = makeRoot();
  try {
    seed(root, { pin: NEW });
    const lines = [];
    const code = await refresh({ root, client: client(), log: (line) => lines.push(line) });
    assert.equal(code, 0);
    assert.match(lines.join("\n"), /0 of 1 vendored skills behind their pin/);
  } finally {
    drop(root);
  }
});

test("write refreshes files, bumps every pin, and keeps local-only files", async () => {
  const root = makeRoot();
  try {
    seed(root);
    const lines = [];
    const code = await refresh({ root, client: client(), write: true, log: (line) => lines.push(line) });
    assert.equal(code, 0);
    assert.equal(readFileSync(join(root, "skills/foo/SKILL.md"), "utf8"), "upstream body\n");
    assert.equal(readFileSync(join(root, "skills/foo/LICENSE.txt"), "utf8"), "local license\n");
    assert.equal(readFileSync(join(root, "skills/foo/notes.md"), "utf8"), "local note\n");
    const provenance = JSON.parse(readFileSync(join(root, "provenance.json"), "utf8"));
    assert.equal(provenance.skills[0].commit, NEW);
    assert.match(readFileSync(join(root, "UPSTREAM.md"), "utf8"), new RegExp(NEW));
    assert.match(readFileSync(join(root, "THIRD-PARTY-NOTICES.md"), "utf8"), new RegExp(NEW));
    assert.match(lines.join("\n"), /kept local-only notes\.md/);
  } finally {
    drop(root);
  }
});

test("fails loudly when a vendored skill lacks an upstream path", async () => {
  const root = makeRoot();
  try {
    seed(root);
    const provenance = JSON.parse(readFileSync(join(root, "provenance.json"), "utf8"));
    delete provenance.skills[0].upstreamPath;
    put(root, "provenance.json", JSON.stringify(provenance, null, 2));
    const code = await refresh({ root, client: client(), log: () => {} });
    assert.equal(code, 1);
  } finally {
    drop(root);
  }
});
