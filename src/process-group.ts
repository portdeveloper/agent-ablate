import type { ChildProcess } from "node:child_process";

const activeChildPids = new Set<number>();

export function registerChildProcess(child: ChildProcess): void {
  if (typeof child.pid === "number" && child.pid > 0) {
    activeChildPids.add(child.pid);
  }
}

export function unregisterChildProcess(child: ChildProcess): void {
  if (typeof child.pid === "number" && child.pid > 0) {
    activeChildPids.delete(child.pid);
  }
}

/**
 * Kills an entire process group on POSIX (when spawned with `detached: true`)
 * so child tool trees (tsc, turbo, vitest, node) cannot outlive a timeout or abort.
 */
export function killProcessTree(child: ChildProcess, signal: NodeJS.Signals): void {
  const pid = child.pid;
  if (typeof pid === "number" && pid > 0 && process.platform !== "win32") {
    try {
      process.kill(-pid, signal);
      return;
    } catch {
      // Fall back to direct child kill if process group no longer exists or EPERM
    }
  }
  try {
    child.kill(signal);
  } catch {
    // Ignore if already exited
  }
}

export function killAllActiveChildProcesses(): void {
  for (const pid of Array.from(activeChildPids)) {
    if (process.platform !== "win32") {
      try {
        process.kill(-pid, "SIGTERM");
      } catch {
        try {
          process.kill(pid, "SIGTERM");
        } catch {
          // Ignore already exited
        }
      }
      try {
        process.kill(-pid, "SIGKILL");
      } catch {
        try {
          process.kill(pid, "SIGKILL");
        } catch {
          // Ignore already exited
        }
      }
    } else {
      try {
        process.kill(pid, "SIGKILL");
      } catch {
        // Ignore already exited
      }
    }
    activeChildPids.delete(pid);
  }
}
