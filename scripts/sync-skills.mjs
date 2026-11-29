#!/usr/bin/env node
// Refresh vendored skills from their upstream sources.
// --check (default) reports skills whose pin is behind the source HEAD.
// --write copies the source HEAD content into skills/<name> and bumps the pin
// in provenance.json, UPSTREAM.md, and THIRD-PARTY-NOTICES.md.
// Adapted skills are never refreshed here: their deltas are the contract port.

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const API = "https://api.github.com";
const RAW = "https://raw.githubusercontent.com";
const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function parseSource(source) {
  const match = /^https:\/\/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?\/?$/.exec(source ?? "");
  if (!match) throw new Error(`unsupported source: ${source}`);
  return { owner: match[1], repo: match[2] };
}

export function commitsUrl({ owner, repo }, upstreamPath) {
  return `${API}/repos/${owner}/${repo}/commits?path=${encodeURIComponent(upstreamPath)}&per_page=1`;
}

export function contentsUrl({ owner, repo }, sha, path) {
  return `${API}/repos/${owner}/${repo}/contents/${path}?ref=${sha}`;
}

export function rawUrl({ owner, repo }, sha, path) {
  return `${RAW}/${owner}/${repo}/${sha}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export function rewritePin(markdown, skill, sha) {
  const prefix = `| \`${skill}\``;
  const lines = markdown.split("\n").map((line) => {
    if (!line.startsWith(prefix)) return line;
    return line.replace(/`[0-9a-f]{40}`/, `\`${sha}\``);
  });
  return lines.join("\n");
}

export function vendoredRows(provenance, only) {
  return provenance.skills.filter(
    (row) => row.classification === "vendored" && (only === undefined || row.path === `skills/${only}`),
  );
}

export async function listFiles(client, source, sha, upstreamPath, base = upstreamPath) {
  const entries = await client.getJson(contentsUrl(source, sha, upstreamPath));
  if (!Array.isArray(entries)) throw new Error(`${upstreamPath} is not a directory upstream`);
  const files = [];
  for (const entry of entries) {
    if (/^license/i.test(entry.name) || /^copying/i.test(entry.name)) continue;
    if (entry.type === "dir") {
      files.push(...(await listFiles(client, source, sha, entry.path, base)));
    } else if (entry.type === "file") {
      const relative = entry.path.slice(base.length).replace(/^\//, "");
      files.push({ relative, url: rawUrl(source, sha, entry.path) });
    }
  }
  return files;
}

export function createClient(token = process.env.GITHUB_TOKEN) {
  const headers = { accept: "application/vnd.github+json", "user-agent": "agent-cycle-sync" };
  if (token) headers.authorization = `Bearer ${token}`;
  const request = async (url) => {
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
    return response;
  };
  return {
    getJson: async (url) => (await request(url)).json(),
    getText: async (url) => (await request(url)).text(),
  };
}

function walkLocal(root, skill) {
  const out = [];
  const base = join(root, "skills", skill);
  if (!existsSync(base)) return out;
  const visit = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile())
        out.push(
          full
            .slice(base.length + 1)
            .split(sep)
            .join("/"),
        );
    }
  };
  visit(base);
  return out;
}

export async function refresh({
  root = DEFAULT_ROOT,
  client = createClient(),
  write = false,
  only,
  log = console.log,
} = {}) {
  const provenancePath = join(root, "provenance.json");
  const provenance = JSON.parse(readFileSync(provenancePath, "utf8"));
  const rows = vendoredRows(provenance, only);
  if (rows.length === 0) {
    log("no vendored skills to refresh");
    return 0;
  }

  let failures = 0;
  const stale = [];
  for (const row of rows) {
    const skill = row.path.slice("skills/".length);
    try {
      const source = parseSource(row.source);
      if (typeof row.upstreamPath !== "string" || row.upstreamPath.trim() === "") {
        throw new Error("missing upstreamPath in provenance.json");
      }
      const commits = await client.getJson(commitsUrl(source, row.upstreamPath));
      const head = Array.isArray(commits) ? commits[0]?.sha : undefined;
      if (typeof head !== "string") throw new Error(`no upstream commit for ${row.upstreamPath}`);
      if (head === row.commit) continue;
      stale.push({ row, source, skill, head });
    } catch (error) {
      failures += 1;
      console.error(`${skill}: ${error.message}`);
    }
  }

  if (!write) {
    for (const { row, skill, head } of stale) {
      log(`${skill}: pin ${row.commit.slice(0, 7)} is behind upstream ${head.slice(0, 7)}`);
    }
    log(`${stale.length} of ${rows.length} vendored skills behind their pin`);
    return failures > 0 || stale.length > 0 ? 1 : 0;
  }

  let upstreamMd = readFileSync(join(root, "UPSTREAM.md"), "utf8");
  let noticesMd = readFileSync(join(root, "THIRD-PARTY-NOTICES.md"), "utf8");

  for (const { row, source, skill, head } of stale) {
    try {
      const files = await listFiles(client, source, head, row.upstreamPath);
      if (files.length === 0) throw new Error(`no files at ${row.upstreamPath}`);
      const written = [];
      for (const file of files) {
        const target = join(root, "skills", skill, file.relative);
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, await client.getText(file.url));
        written.push(file.relative);
      }
      const kept = walkLocal(root, skill).filter(
        (relative) => !written.includes(relative) && !/^license/i.test(relative.split("/").pop()),
      );
      row.commit = head;
      upstreamMd = rewritePin(upstreamMd, skill, head);
      noticesMd = rewritePin(noticesMd, skill, head);
      log(`${skill}: refreshed ${written.length} file(s) to ${head.slice(0, 7)}`);
      if (kept.length > 0) log(`${skill}: kept local-only ${kept.join(", ")}`);
    } catch (error) {
      failures += 1;
      console.error(`${skill}: ${error.message}`);
    }
  }

  writeFileSync(provenancePath, `${JSON.stringify(provenance, null, 2)}\n`);
  writeFileSync(join(root, "UPSTREAM.md"), upstreamMd);
  writeFileSync(join(root, "THIRD-PARTY-NOTICES.md"), noticesMd);
  return failures > 0 ? 1 : 0;
}

async function main() {
  const args = process.argv.slice(2);
  const rootIndex = args.indexOf("--root");
  const root = rootIndex === -1 ? DEFAULT_ROOT : resolve(args[rootIndex + 1]);
  const onlyIndex = args.indexOf("--only");
  const only = onlyIndex === -1 ? undefined : args[onlyIndex + 1];
  const write = args.includes("--write");
  if (rootIndex !== -1 && !args[rootIndex + 1]) {
    console.error("--root needs a directory");
    process.exit(2);
  }
  if (onlyIndex !== -1 && !only) {
    console.error("--only needs a skill name");
    process.exit(2);
  }
  try {
    process.exitCode = await refresh({ root, write, only });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
