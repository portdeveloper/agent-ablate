import fs from "node:fs";
import path from "node:path";
import type { ArmSpec, SkillInput } from "./types.js";

export interface InjectionResult {
  /** Relative POSIX paths injected into the worktree (excluded from failure git diffs). */
  injectedPaths: string[];
  /** Relative POSIX paths stripped from the worktree before injection. */
  strippedPaths: string[];
  /** Map of skill name -> relative POSIX path to its SKILL.md inside the worktree. */
  skillFilePaths: Record<string, string>;
}

const HERMETIC_STRIP_PATHS = [
  "AGENTS.md",
  "CLAUDE.md",
  ".claude/CLAUDE.md",
  ".claude/skills",
  ".agents/skills",
];

function toPosix(relPath: string): string {
  return relPath.split(path.sep).join("/");
}

function copyDirSync(src: string, dest: string): void {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function resolveAgentsMdTarget(arm: ArmSpec, rawPaths: boolean): string {
  if (rawPaths) {
    return arm.agentsMdPath ? path.basename(arm.agentsMdPath) : "AGENTS.md";
  }
  return arm.agent === "claude" ? "CLAUDE.md" : "AGENTS.md";
}

function resolveSkillsRoot(arm: ArmSpec, rawPaths: boolean): string {
  if (rawPaths) {
    return ".agents/skills";
  }
  return arm.agent === "claude" ? ".claude/skills" : ".agents/skills";
}

function materializeSkill(worktreeDir: string, skillsRoot: string, skill: SkillInput): string {
  const relDir = toPosix(path.join(skillsRoot, skill.name));
  const targetDir = path.join(worktreeDir, relDir);
  fs.mkdirSync(targetDir, { recursive: true });

  const targetSkillMd = path.join(targetDir, "SKILL.md");
  if (skill.isFile) {
    const content = skill.contentOverride ?? fs.readFileSync(skill.sourcePath, "utf8");
    fs.writeFileSync(targetSkillMd, content, "utf8");
  } else {
    copyDirSync(skill.sourcePath, targetDir);
    if (skill.contentOverride !== undefined) {
      fs.writeFileSync(targetSkillMd, skill.contentOverride, "utf8");
    }
  }

  return toPosix(path.join(relDir, "SKILL.md"));
}

/**
 * Prepares a worktree for a specific variant arm:
 * 1. Strips any pre-existing repo instruction/skill files for strict hermeticity.
 * 2. Materializes the arm's AGENTS.md and SKILL.md bundle into adapter-native paths
 *    (or literal paths when rawPaths=true).
 */
export function injectArmIntoWorktree(
  worktreeDir: string,
  arm: ArmSpec,
  options: { rawPaths: boolean; stripExisting?: boolean },
): InjectionResult {
  const stripExisting = options.stripExisting ?? true;
  const strippedPaths: string[] = [];
  const injectedPaths: string[] = [];
  const skillFilePaths: Record<string, string> = {};

  if (stripExisting) {
    for (const rel of HERMETIC_STRIP_PATHS) {
      const full = path.join(worktreeDir, rel);
      if (fs.existsSync(full)) {
        fs.rmSync(full, { recursive: true, force: true });
        strippedPaths.push(rel);
      }
    }
  }

  // Inject AGENTS.md / CLAUDE.md
  if (arm.agentsMdContent !== undefined || arm.agentsMdPath) {
    const content =
      arm.agentsMdContent !== undefined
        ? arm.agentsMdContent
        : fs.readFileSync(arm.agentsMdPath!, "utf8");
    const targetRel = resolveAgentsMdTarget(arm, options.rawPaths);
    const targetFull = path.join(worktreeDir, targetRel);
    fs.mkdirSync(path.dirname(targetFull), { recursive: true });
    fs.writeFileSync(targetFull, content, "utf8");
    injectedPaths.push(toPosix(targetRel));
  }

  // Inject SKILL.md files / directories
  if (arm.skills.length > 0) {
    const skillsRoot = resolveSkillsRoot(arm, options.rawPaths);
    for (const skill of arm.skills) {
      const skillMdRel = materializeSkill(worktreeDir, skillsRoot, skill);
      skillFilePaths[skill.name] = skillMdRel;
      injectedPaths.push(toPosix(path.join(skillsRoot, skill.name)));
    }
  }

  return {
    injectedPaths,
    strippedPaths,
    skillFilePaths,
  };
}
