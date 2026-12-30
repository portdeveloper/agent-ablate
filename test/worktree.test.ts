import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { injectArmIntoWorktree } from "../src/inject.js";
import {
  captureWorktreeDiff,
  createWorktree,
  createWorktreeRoot,
  resolveGitCommit,
} from "../src/worktree.js";

function initTempGitRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "skilldiff-wt-repo-"));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "test@skilldiff.dev"], { cwd: dir });
  execFileSync("git", ["config", "user.name", "skilldiff test"], { cwd: dir });
  fs.writeFileSync(path.join(dir, "app.ts"), "export const v = 1;\n", "utf8");
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "# Committed stale instructions\n", "utf8");
  fs.writeFileSync(path.join(dir, ".gitignore"), "node_modules/\n", "utf8");
  execFileSync("git", ["add", "."], { cwd: dir });
  execFileSync("git", ["commit", "-q", "-m", "init"], { cwd: dir });

  // Simulate untracked node_modules in source repo
  fs.mkdirSync(path.join(dir, "node_modules", "fake-pkg"), { recursive: true });
  fs.writeFileSync(path.join(dir, "node_modules", "fake-pkg", "index.js"), "module.exports = 42;\n");
  return dir;
}

test("worktree isolation symlinks deps, excludes injected instructions from diff, and cleans up completely", async () => {
  const repo = initTempGitRepo();
  const root = createWorktreeRoot("wt-test");
  try {
    const sha = resolveGitCommit(repo, "HEAD");
    const wt = await createWorktree({
      repo,
      commitSha: sha,
      rootDir: root,
      label: "trial-1",
      symlinkPaths: ["node_modules"],
    });

    try {
      // Symlinked node_modules works without copying
      assert.equal(fs.lstatSync(path.join(wt.dir, "node_modules")).isSymbolicLink(), true);
      assert.equal(fs.existsSync(path.join(wt.dir, "node_modules", "fake-pkg", "index.js")), true);

      // Strip committed AGENTS.md & inject CLAUDE.md
      const inj = injectArmIntoWorktree(
        wt.dir,
        {
          id: "t",
          label: "t",
          agent: "claude",
          agentsMdContent: "# New\n",
          skills: [],
        },
        { rawPaths: false },
      );

      // Agent edits app.ts and creates new untracked file helper.ts
      fs.writeFileSync(path.join(wt.dir, "app.ts"), "export const v = 2;\n", "utf8");
      fs.writeFileSync(path.join(wt.dir, "helper.ts"), "export const h = true;\n", "utf8");

      const { diffStat, gitDiff } = captureWorktreeDiff(wt.dir, [
        ...inj.injectedPaths,
        ...inj.strippedPaths,
        "node_modules",
      ]);

      // Agent changes appear; injected CLAUDE.md & stripped AGENTS.md do NOT pollute the diff
      assert.match(gitDiff, /app\.ts/);
      assert.match(gitDiff, /helper\.ts/);
      assert.doesNotMatch(gitDiff, /CLAUDE\.md/);
      assert.doesNotMatch(gitDiff, /AGENTS\.md/);
      assert.match(diffStat, /app\.ts/);
    } finally {
      wt.cleanup();
    }

    // Worktree directory and git worktree registration are completely cleaned up
    const list = execFileSync("git", ["worktree", "list", "--porcelain"], {
      cwd: repo,
      encoding: "utf8",
    });
    const count = list.split("\n").filter((l) => l.startsWith("worktree ")).length;
    assert.equal(count, 1, "Only main repo worktree should remain after cleanup");
    // Original repo node_modules untouched
    assert.equal(fs.existsSync(path.join(repo, "node_modules", "fake-pkg", "index.js")), true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(repo, { recursive: true, force: true });
  }
});
