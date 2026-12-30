import { spawn } from "node:child_process";
import type { VerifyResult } from "./types.js";

export async function runVerifier(
  cwd: string,
  commands: string[],
  timeoutMs: number,
  extraEnv: Record<string, string> = {},
): Promise<VerifyResult> {
  const start = Date.now();
  const chunks: string[] = [];

  for (const cmd of commands) {
    const remaining = Math.max(1_000, timeoutMs - (Date.now() - start));
    const step = await runSingleCommand(cwd, cmd, remaining, extraEnv);
    chunks.push(`$ ${cmd}\n${step.output}`.trimEnd());

    if (step.timedOut || step.exitCode !== 0) {
      return {
        passed: false,
        exitCode: step.exitCode,
        timedOut: step.timedOut,
        wallTimeMs: Date.now() - start,
        output: chunks.join("\n\n"),
        failedCommand: cmd,
      };
    }
  }

  return {
    passed: true,
    exitCode: 0,
    timedOut: false,
    wallTimeMs: Date.now() - start,
    output: chunks.join("\n\n"),
  };
}

function runSingleCommand(
  cwd: string,
  command: string,
  timeoutMs: number,
  extraEnv: Record<string, string>,
): Promise<{ exitCode: number; timedOut: boolean; output: string }> {
  return new Promise((resolve) => {
    const child = spawn("/bin/sh", ["-c", command], {
      cwd,
      env: { ...process.env, ...extraEnv, CI: "1", FORCE_COLOR: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    });

    let output = "";
    let timedOut = false;

    child.stdout.on("data", (buf: Buffer) => {
      output += buf.toString("utf8");
    });
    child.stderr.on("data", (buf: Buffer) => {
      output += buf.toString("utf8");
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
      setTimeout(() => child.kill("SIGKILL"), 2_000).unref();
    }, timeoutMs);

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        exitCode: 1,
        timedOut,
        output: `${output}\n[verifier spawn error]: ${err.message}`.trim(),
      });
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        exitCode: code ?? (timedOut ? 124 : 1),
        timedOut,
        output: timedOut ? `${output}\n[verifier timed out after ${timeoutMs}ms]`.trim() : output,
      });
    });
  });
}
