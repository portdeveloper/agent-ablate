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
  "AGENTS.override.md",
  "CLAUDE.md",
  "CLAUDE.local.md",
  ".claude/CLAUDE.md",
  ".claude/rules",
  ".claude/commands",
  ".claude/agents",
  ".claude/settings.json",
  ".claude/settings.local.json",
  ".claude/skills",
  ".agents/skills",
  ".codex/skills",
];

const NESTED_INSTRUCTION_NAMES = new Set([
  "AGENTS.md",
  "AGENTS.override.md",
  "CLAUDE.md",
  "CLAUDE.local.md",
]);

const SKIP_WALK_DIRS = new Set([
  ".git",
  "node_modules",
  ".pnpm",
  ".next",
  "dist",
  "build",
  "coverage",
  ".turbo",
]);

function pathExistsEvenIfDanglingSymlink(fullPath: string): boolean {
  try {
    fs.lstatSync(fullPath);
    return true;
  } catch {
    return false;
  }
}

function stripNestedInstructionFiles(
  rootDir: string,
  currentDir: string,
  stripped: Set<string>,
): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_WALK_DIRS.has(entry.name)) continue;
      stripNestedInstructionFiles(rootDir, full, stripped);
    } else if ((entry.isFile() || entry.isSymbolicLink()) && NESTED_INSTRUCTION_NAMES.has(entry.name)) {
      const rel = toPosix(path.relative(rootDir, full));
      if (!rel || stripped.has(rel)) continue;
      fs.rmSync(full, { recursive: true, force: true });
      stripped.add(rel);
    }
  }
}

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
  options: { rawPaths: boolean; stripExisting?: boolean; worktreeRoot?: string },
): InjectionResult {
  const stripExisting = options.stripExisting ?? true;
  const strippedPaths: string[] = [];
  const injectedPaths: string[] = [];
  const skillFilePaths: Record<string, string> = {};

  if (stripExisting) {
    const strippedSet = new Set<string>();
    for (const rel of HERMETIC_STRIP_PATHS) {
      const full = path.join(worktreeDir, rel);
      if (pathExistsEvenIfDanglingSymlink(full)) {
        fs.rmSync(full, { recursive: true, force: true });
        strippedSet.add(rel);
      }
    }
    stripNestedInstructionFiles(worktreeDir, worktreeDir, strippedSet);
    strippedPaths.push(...Array.from(strippedSet).sort());

    // When `repo` is a subdirectory inside a larger git repo, agents walk up to the git root
    // looking for AGENTS.md / CLAUDE.md / skills. Strip ancestor instruction files up to worktreeRoot.
    if (options.worktreeRoot) {
      const absDir = path.resolve(worktreeDir);
      const absRoot = path.resolve(options.worktreeRoot);
      const relToRoot = path.relative(absRoot, absDir);
      if (relToRoot && !relToRoot.startsWith("..") && !path.isAbsolute(relToRoot)) {
        let cur = path.dirname(absDir);
        while (true) {
          for (const rel of HERMETIC_STRIP_PATHS) {
            const full = path.join(cur, rel);
            if (pathExistsEvenIfDanglingSymlink(full)) {
              fs.rmSync(full, { recursive: true, force: true });
            }
          }
          if (cur === absRoot) break;
          const parent = path.dirname(cur);
          if (parent === cur) break;
          cur = parent;
        }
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
