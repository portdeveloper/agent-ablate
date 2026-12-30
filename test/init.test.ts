import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { main } from "../src/cli.js";
import { loadSuiteConfig } from "../src/config.js";
import { detectTestRunner, harvestCommitsFromGit, initSuiteFromCommits } from "../src/init.js";

function createSampleGitRepo(opts: { pnpmWorkspace?: boolean; runner?: "vitest" | "node-test" } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-init-"));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "test@agent-ablate.dev"], { cwd: dir });
  execFileSync("git", ["config", "user.name", "Test User"], { cwd: dir });

  const pkg =
    opts.runner === "node-test"
      ? { name: "sample-app", scripts: { test: "node --test" } }
      : { name: "sample-app", devDependencies: { vitest: "^4.0.0" }, scripts: { test: "vitest run" } };
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(pkg, null, 2), "utf8");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "# Guide\n\n## Commands\nRun tests.\n", "utf8");
  if (opts.pnpmWorkspace) {
    fs.writeFileSync(path.join(dir, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n", "utf8");
  }
  fs.mkdirSync(path.join(dir, "src"), { recursive: true });
  fs.mkdirSync(path.join(dir, "test"), { recursive: true });
  fs.writeFileSync(path.join(dir, "src", "math.ts"), "export const add = (a: number, b: number) => a + b;\n");
  fs.writeFileSync(path.join(dir, "test", "math.test.ts"), "import { add } from '../src/math';\n");
  execFileSync("git", ["add", "."], { cwd: dir });
  execFileSync("git", ["commit", "-q", "-m", "chore: initial commit"], { cwd: dir });

  // Commit 1: docs-only (should be skipped)
  fs.writeFileSync(path.join(dir, "README.md"), "# Sample\n");
  execFileSync("git", ["add", "."], { cwd: dir });
  execFileSync("git", ["commit", "-q", "-m", "docs: add readme"], { cwd: dir });

  // Commit 2: feat with new test file
  fs.writeFileSync(path.join(dir, "src", "sub.ts"), "export const sub = (a: number, b: number) => a - b;\n");
  fs.writeFileSync(path.join(dir, "test", "sub.test.ts"), "import { sub } from '../src/sub';\n");
  execFileSync("git", ["add", "."], { cwd: dir });
  execFileSync("git", ["commit", "-q", "-m", "feat: add subtraction helper"], { cwd: dir });

  // Commit 3: bug fix modifying existing test
  fs.writeFileSync(
    path.join(dir, "src", "math.ts"),
    "export const add = (a: number, b: number) => Number(a) + Number(b);\n",
  );
  fs.writeFileSync(
    path.join(dir, "test", "math.test.ts"),
    "import { add } from '../src/math';\n// regression test\n",
  );
  execFileSync("git", ["add", "."], { cwd: dir });
  execFileSync(
    "git",
    ["commit", "-q", "-m", "fix(math): coerce numeric inputs (#42)", "-m", "Prevents string concatenation."],
    { cwd: dir },
  );

  return dir;
}

test("initSuiteFromCommits prioritizes fix commits, detects pnpm workspace setup, and produces loadable YAML", () => {
  const repo = createSampleGitRepo({ pnpmWorkspace: true, runner: "vitest" });
  const outPath = path.join(repo, "agent-ablate.yaml");

  try {
    assert.equal(detectTestRunner(repo), "vitest");
    const harvested = harvestCommitsFromGit(repo, { limit: 2 });
    assert.equal(harvested.length, 2);
    // fix commit must be ranked ahead of feat commit
    assert.equal(harvested[0].isFix, true);
    assert.match(harvested[0].subject, /coerce numeric inputs/);
    assert.equal(harvested[0].testFiles[0].status, "M");
    assert.equal(harvested[1].testFiles[0].status, "A");

    const res = initSuiteFromCommits({ repoDir: repo, outPath, fromCommits: 2 });
    assert.equal(res.tasksGenerated, 2);
    assert.equal(res.isPnpmWorkspace, true);
    assert.deepEqual(res.instructionFiles, ["AGENTS.md"]);

    const loaded = loadSuiteConfig(outPath);
    assert.equal(loaded.tasks.length, 2);
    assert.equal(loaded.setup, "pnpm install --offline --prefer-offline --ignore-scripts");
    assert.equal(loaded.symlinkPaths.length, 0);
    assert.ok(loaded.variants["agents-md"]?.agentsMd?.endsWith("AGENTS.md"));
    assert.match(loaded.tasks[0].ref ?? "", /\^$/);
    assert.match(loaded.tasks[0].verify[0], /git checkout HEAD -- test\/math\.test\.ts/);
    assert.match(loaded.tasks[0].verify[0], /vitest run test\/math\.test\.ts/);
    assert.match(loaded.tasks[1].verify[0], /rm -f test\/sub\.test\.ts/);
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test("CLI `agent-ablate init` works end-to-end with --from-commits, --out, and --force", async () => {
  const repo = createSampleGitRepo({ pnpmWorkspace: false, runner: "node-test" });
  const outFile = path.join(repo, "eval.yaml");

  try {
    const code = await main(
      ["init", repo, "--from-commits", "1", "--out", outFile],
      repo,
    );
    assert.equal(code, 0);
    assert.ok(fs.existsSync(outFile));

    const loaded = loadSuiteConfig(outFile);
    assert.equal(loaded.tasks.length, 1);
    assert.deepEqual(loaded.symlinkPaths, ["node_modules"]);
    assert.match(loaded.tasks[0].verify[0], /node --test test\/math\.test\.ts/);

    // Refuses overwrite without --force
    await assert.rejects(
      () => main(["init", repo, "--from-commits", "1", "--out", outFile], repo),
      /already exists/,
    );

    // Succeeds with --force
    const code2 = await main(
      ["init", repo, "--from-commits", "2", "--out", outFile, "--force"],
      repo,
    );
    assert.equal(code2, 0);
    assert.equal(loadSuiteConfig(outFile).tasks.length, 2);
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test("CLI executes when invoked through a symlinked bin (npx / global install)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-bin-"));
  const cliDist = path.resolve(new URL("../../dist/cli.js", import.meta.url).pathname);
  const symlinkBin = path.join(dir, "agent-ablate");
  try {
    fs.symlinkSync(cliDist, symlinkBin);
    const out = execFileSync(process.execPath, [symlinkBin, "--version"], {
      encoding: "utf8",
    }).trim();
    assert.match(out, /^agent-ablate \d+\.\d+\.\d+$/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("initSuiteFromCommits treats renamed test files as added and CLI rejects multi-agent ablate/compare", async () => {
  const repo = createSampleGitRepo({ pnpmWorkspace: false, runner: "vitest" });
  const outPath = path.join(repo, "agent-ablate.yaml");
  try {
    // Commit with a renamed test file (R100) + source fix
    fs.writeFileSync(path.join(repo, "src", "math.ts"), "export const add = (a: number, b: number) => a + b + 0;\n");
    fs.mkdirSync(path.join(repo, "test", "unit"), { recursive: true });
    execFileSync("git", ["mv", "test/math.test.ts", "test/unit/math.test.ts"], { cwd: repo });
    execFileSync("git", ["add", "."], { cwd: repo });
    execFileSync("git", ["commit", "-q", "-m", "fix(math): handle edge case with relocated test"], { cwd: repo });

    const harvested = harvestCommitsFromGit(repo, { limit: 1 });
    assert.equal(harvested.length, 1);
    assert.equal(harvested[0].testFiles[0].path, "test/unit/math.test.ts");
    assert.equal(harvested[0].testFiles[0].status, "A");

    initSuiteFromCommits({ repoDir: repo, outPath, fromCommits: 1 });
    const loaded = loadSuiteConfig(outPath);
    assert.match(loaded.tasks[0].verify[0], /rm -f test\/unit\/math\.test\.ts/);
    assert.match(loaded.tasks[0].verify[0], /mkdir -p test\/unit/);

    await assert.rejects(
      () => main(["ablate", outPath, "--target", "AGENTS.md", "--agent", "claude,codex"], repo),
      /supports a single `--agent`/,
    );
    await assert.rejects(
      () => main(["compare", outPath, "--a", "baseline", "--b", "agents-md", "--agent", "claude,codex"], repo),
      /takes a single default `--agent`/,
    );
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
});
