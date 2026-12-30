import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { sanitizeSlug } from "./config.js";
import {
  killAllActiveChildProcesses,
  killProcessTree,
  registerChildProcess,
  unregisterChildProcess,
} from "./process-group.js";

export interface WorktreeHandle {
  repo: string;
  /** Effective working directory (subdirectory inside worktreeRoot when repo is a subpath). */
  dir: string;
  /** Root directory of the git worktree checkout. */
  worktreeRoot: string;
  symlinksCreated: string[];
  cleanup: () => void;
}

interface ActiveEntry {
  repo: string;
  dir: string;
  symlinksCreated: string[];
}

const activeWorktrees = new Map<string, ActiveEntry>();
let signalHandlersInstalled = false;

function runGit(repo: string, args: string[]): string {
  return execFileSync("git", args, {
    cwd: repo,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function forceCleanupEntry(entry: ActiveEntry): void {
  // Remove created symlinks first so rm/git never follows them
  for (const linkFull of entry.symlinksCreated) {
    try {
      const stat = fs.lstatSync(linkFull);
      if (stat.isSymbolicLink()) {
        fs.unlinkSync(linkFull);
      }
    } catch {
      // Ignore if already removed
    }
  }

  try {
    execFileSync("git", ["worktree", "remove", "--force", entry.dir], {
      cwd: entry.repo,
      stdio: ["ignore", "ignore", "ignore"],
    });
  } catch {
    // Fallback removal if git metadata is already gone
    try {
      fs.rmSync(entry.dir, { recursive: true, force: true });
    } catch {
      // Ignore
    }
  }

  try {
    execFileSync("git", ["worktree", "prune"], {
      cwd: entry.repo,
      stdio: ["ignore", "ignore", "ignore"],
    });
  } catch {
    // Ignore
  }
}

export function cleanupAllWorktrees(): void {
  for (const [key, entry] of activeWorktrees.entries()) {
    forceCleanupEntry(entry);
    activeWorktrees.delete(key);
  }
}

function installCleanupHandlers(): void {
  if (signalHandlersInstalled) return;
  signalHandlersInstalled = true;

  const onSignal = (signal: NodeJS.Signals) => {
    killAllActiveChildProcesses();
    cleanupAllWorktrees();
    process.exit(signal === "SIGINT" ? 130 : 143);
  };

  process.on("SIGINT", onSignal);
  process.on("SIGTERM", onSignal);
  process.on("exit", () => {
    cleanupAllWorktrees();
  });
}

export function resolveGitCommit(repo: string, ref: string): string {
  if (!fs.existsSync(repo)) {
    throw new Error(`Repository path does not exist: ${repo}`);
  }
  try {
    return runGit(repo, ["rev-parse", "--verify", `${ref}^{commit}`]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to resolve git ref "${ref}" in repo "${repo}": ${msg}`);
  }
}

export function createWorktreeRoot(runId: string): string {
  const root = path.join(os.tmpdir(), `agent-ablate-${sanitizeSlug(runId)}`);
  fs.mkdirSync(root, { recursive: true });
  return root;
}

export async function createWorktree(params: {
  repo: string;
  commitSha: string;
  rootDir: string;
  label: string;
  symlinkPaths?: string[];
  setupCommand?: string;
  setupTimeoutMs?: number;
}): Promise<WorktreeHandle> {
  installCleanupHandlers();

  const dirName = `${sanitizeSlug(params.label)}-${Math.random().toString(36).slice(2, 8)}`;
  const worktreeRootDir = path.join(params.rootDir, dirName);
  fs.mkdirSync(params.rootDir, { recursive: true });

  const realRepo = fs.realpathSync(params.repo);
  const gitTopLevel = fs.realpathSync(runGit(params.repo, ["rev-parse", "--show-toplevel"]));
  const subPath = path.relative(gitTopLevel, realRepo);
  const worktreeDir = subPath ? path.join(worktreeRootDir, subPath) : worktreeRootDir;

  runGit(params.repo, ["worktree", "add", "--detach", worktreeRootDir, params.commitSha]);

  const symlinksCreated: string[] = [];
  const entry: ActiveEntry = { repo: params.repo, dir: worktreeRootDir, symlinksCreated };
  activeWorktrees.set(worktreeRootDir, entry);

  try {
    // Symlink fast untracked dependencies (e.g. node_modules) from source repo
    for (const rel of params.symlinkPaths ?? []) {
      const src = path.resolve(params.repo, rel);
      const dest = path.resolve(worktreeDir, rel);
      if (!fs.existsSync(src)) continue;
      if (fs.existsSync(dest)) continue;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.symlinkSync(src, dest);
      symlinksCreated.push(dest);
    }

    // Optional setup command inside worktree
    if (params.setupCommand) {
      await runShellSetup(worktreeDir, params.setupCommand, params.setupTimeoutMs ?? 180_000);
    }
  } catch (err) {
    forceCleanupEntry(entry);
    activeWorktrees.delete(worktreeRootDir);
    throw err;
  }

  return {
    repo: params.repo,
    dir: worktreeDir,
    worktreeRoot: worktreeRootDir,
    symlinksCreated,
    cleanup: () => {
      if (!activeWorktrees.has(worktreeRootDir)) return;
      forceCleanupEntry(entry);
      activeWorktrees.delete(worktreeRootDir);
    },
  };
}

function runShellSetup(cwd: string, command: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("/bin/sh", ["-c", command], {
      cwd,
      detached: process.platform !== "win32",
      stdio: ["ignore", "pipe", "pipe"],
    });
    registerChildProcess(child);
    let output = "";
    child.stdout.on("data", (d: Buffer) => {
      output += d.toString("utf8");
    });
    child.stderr.on("data", (d: Buffer) => {
      output += d.toString("utf8");
    });

    const timer = setTimeout(() => {
      killProcessTree(child, "SIGTERM");
      setTimeout(() => killProcessTree(child, "SIGKILL"), 2_000).unref();
      reject(new Error(`Worktree setup command timed out after ${timeoutMs}ms: ${command}`));
    }, timeoutMs);

    child.on("error", (err) => {
      clearTimeout(timer);
      unregisterChildProcess(child);
      reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      unregisterChildProcess(child);
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Worktree setup command failed (exit ${code}): ${command}\n${output}`));
      }
    });
  });
}

/**
 * Captures the agent's code diff inside the throwaway worktree, including newly created
 * untracked files while excluding injected/stripped instruction files and symlinked paths.
 */
export function captureWorktreeDiff(
  worktreeDir: string,
  excludeRelPaths: string[],
): { diffStat: string; gitDiff: string } {
  const uniqueExcludes = Array.from(
    new Set(
      excludeRelPaths
        .map((p) => p.replace(/^\/+/, "").replace(/\/+$/, ""))
        .filter((p) => p.length > 0),
    ),
  );
  const pathspecs = [".", ...uniqueExcludes.map((p) => `:(exclude,literal)${p}`)];

  try {
    // Mark untracked agent files with intent-to-add so `git diff` includes them
    execFileSync("git", ["add", "-N", "--", ...pathspecs], {
      cwd: worktreeDir,
      stdio: ["ignore", "ignore", "ignore"],
    });
  } catch {
    // Ignore if no files match
  }

  let diffStat = "";
  let gitDiff = "";
  try {
    diffStat = execFileSync("git", ["diff", "--stat", "--", ...pathspecs], {
      cwd: worktreeDir,
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch {
    diffStat = "";
  }

  try {
    gitDiff = execFileSync("git", ["diff", "--", ...pathspecs], {
      cwd: worktreeDir,
      encoding: "utf8",
      maxBuffer: 20 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    gitDiff = "";
  }

  return { diffStat, gitDiff };
}
