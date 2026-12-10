#!/usr/bin/env node
/**
 * check-release-bump.mjs 夹具：
 * - destin 基线 + 只改第三方 workflow pin → 跳过 bump（exit 0）
 * - master 基线 + 改产品文件且 version 未升高 → 失败（exit 1）
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { test } from "node:test";

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, "check-release-bump.mjs");

function run({ base, changedFiles = [], env = {} }) {
  const args = [script, `--base=${base}`, "--tag-prefix=actions/v"];
  for (const f of changedFiles) {
    args.push(`--changed-file=${f}`);
  }
  return spawnSync(process.execPath, args, {
    encoding: "utf8",
    env: { ...process.env, ...env },
    cwd: join(here, "../.."),
  });
}

test("destin 基线 + 只改第三方 workflow pin → 跳过 bump", () => {
  const r = run({
    base: "dev_00_01_00",
    changedFiles: [".github/workflows/ci.yml"],
  });
  assert.equal(r.status, 0, `stdout=${r.stdout}\nstderr=${r.stderr}`);
  assert.match(r.stdout, /跳过 bump 检查/);
  assert.match(r.stdout, /dev_00_01_00/);
});

test("master 基线 + 改产品文件且 version 未升高 → 失败", () => {
  const r = run({
    base: "master",
    changedFiles: [".github/workflows/java-maven-verify.yml"],
  });
  assert.equal(r.status, 1, `stdout=${r.stdout}\nstderr=${r.stderr}`);
  assert.match(r.stderr, /未高于最新 tag/);
  assert.match(r.stderr, /Release PR/);
});

test("master 基线 + [skip actions-release] → 跳过 bump", () => {
  const r = run({
    base: "master",
    changedFiles: ["manifest/actions-bundle.yaml"],
    env: { PR_TITLE: "chore: backfill manifest [skip actions-release]" },
  });
  assert.equal(r.status, 0, `stdout=${r.stdout}\nstderr=${r.stderr}`);
  assert.match(r.stdout, /skip actions-release/);
});
