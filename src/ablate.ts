import fs from "node:fs";
import path from "node:path";
import { inferSkillName, resolveSkillPaths, sanitizeSlug } from "./config.js";
import type { AblationVerdict, AdapterId, ArmSpec, ArmSummary, SkillInput } from "./types.js";

export interface MarkdownSection {
  name: string;
  headingLine: string;
  content: string;
}

export interface SlicedMarkdown {
  frontmatter: string;
  preamble: string;
  sections: MarkdownSection[];
}

/**
 * Slices a Markdown file (AGENTS.md or SKILL.md) by heading level (default H2 `## `),
 * preserving optional YAML frontmatter and preamble while ignoring `#` inside fenced code blocks.
 */
export function sliceMarkdownSections(markdown: string, headingLevel = 2): SlicedMarkdown {
  let frontmatter = "";
  let body = markdown;

  const fmMatch = markdown.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  if (fmMatch) {
    frontmatter = fmMatch[0];
    body = markdown.slice(frontmatter.length);
  }

  const lines = body.split(/\r?\n/);
  const headingPrefix = "#".repeat(Math.max(1, Math.min(6, headingLevel)));
  const headingRegex = new RegExp(`^${headingPrefix}\\s+(.+?)\\s*#*$`);

  const preambleLines: string[] = [];
  const sections: MarkdownSection[] = [];
  let current: { name: string; headingLine: string; lines: string[] } | null = null;
  let inFence = false;
  let fenceChar = "";
  let openFenceLen = 0;

  for (const line of lines) {
    const trimmed = line.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      const fenceLen = fenceMatch[1].length;
      const rest = fenceMatch[2] ?? "";
      if (!inFence) {
        inFence = true;
        fenceChar = marker;
        openFenceLen = fenceLen;
      } else if (marker === fenceChar && fenceLen >= openFenceLen && rest.trim() === "") {
        inFence = false;
        fenceChar = "";
        openFenceLen = 0;
      }
    }

    if (!inFence) {
      const match = line.match(headingRegex);
      if (match) {
        if (current) {
          sections.push({
            name: current.name,
            headingLine: current.headingLine,
            content: current.lines.join("\n"),
          });
        }
        current = {
          name: match[1].trim(),
          headingLine: line,
          lines: [line],
        };
        continue;
      }
    }

    if (current) {
      current.lines.push(line);
    } else {
      preambleLines.push(line);
    }
  }

  if (current) {
    sections.push({
      name: current.name,
      headingLine: current.headingLine,
      content: current.lines.join("\n"),
    });
  }

  return {
    frontmatter,
    preamble: preambleLines.join("\n"),
    sections,
  };
}

export function rebuildMarkdownWithoutSection(sliced: SlicedMarkdown, omitIndex: number): string {
  const kept = sliced.sections.filter((_, idx) => idx !== omitIndex).map((s) => s.content);
  const parts: string[] = [];
  if (sliced.preamble.trim().length > 0) {
    parts.push(sliced.preamble.trimEnd());
  }
  for (const sectionContent of kept) {
    parts.push(sectionContent.trimEnd());
  }
  const body = parts.join("\n\n");
  const combined = sliced.frontmatter
    ? `${sliced.frontmatter.trimEnd()}\n\n${body}`
    : body;
  return `${combined.trimEnd()}\n`;
}

export interface BuildAblationParams {
  target?: string;
  skillPaths?: string[];
  agent: AdapterId;
  model?: string;
  headingLevel?: number;
  cwd: string;
}

export interface AblationPlan {
  kind: "section" | "skill";
  targetDescription: string;
  arms: ArmSpec[];
}

export function buildAblationPlan(params: BuildAblationParams): AblationPlan {
  const headingLevel = params.headingLevel ?? 2;

  // Case 1: Multiple explicit --skill paths -> Skill-bundle LOO
  if (params.skillPaths && params.skillPaths.length > 0 && !params.target) {
    const skills = resolveSkillPaths(params.skillPaths, params.cwd);
    if (skills.length >= 2) {
      return buildSkillBundleAblation(skills, params.agent, params.model, params.skillPaths.join(", "));
    }
    // Single skill passed via --skill -> ablate sections inside its SKILL.md
    return buildSingleSkillSectionAblation(skills[0], params.agent, params.model, headingLevel);
  }

  if (!params.target) {
    throw new Error("`agent-ablate ablate` requires `--target <file-or-dir>` (or repeatable `--skill <path>`).");
  }

  const absTarget = path.resolve(params.cwd, params.target);
  if (!fs.existsSync(absTarget)) {
    throw new Error(`Ablation target not found: ${absTarget}`);
  }

  const stat = fs.statSync(absTarget);

  // Case 2: Directory target
  if (stat.isDirectory()) {
    const directSkillMd = path.join(absTarget, "SKILL.md");
    if (fs.existsSync(directSkillMd)) {
      const skill: SkillInput = {
        name: inferSkillName(absTarget),
        sourcePath: absTarget,
        isFile: false,
      };
      return buildSingleSkillSectionAblation(skill, params.agent, params.model, headingLevel);
    }
    const skills = resolveSkillPaths([absTarget], params.cwd);
    if (skills.length < 2) {
      return buildSingleSkillSectionAblation(skills[0], params.agent, params.model, headingLevel);
    }
    return buildSkillBundleAblation(skills, params.agent, params.model, params.target);
  }

  // Case 3: Single file target (SKILL.md vs AGENTS.md/CLAUDE.md)
  if (path.basename(absTarget).toLowerCase() === "skill.md") {
    const skill: SkillInput = {
      name: inferSkillName(absTarget),
      sourcePath: absTarget,
      isFile: true,
    };
    return buildSingleSkillSectionAblation(skill, params.agent, params.model, headingLevel);
  }

  return buildAgentsMdSectionAblation(absTarget, params.target, params.agent, params.model, headingLevel);
}

function buildSkillBundleAblation(
  skills: SkillInput[],
  agent: AdapterId,
  model: string | undefined,
  targetDescription: string,
): AblationPlan {
  const fullArm: ArmSpec = {
    id: "full",
    label: `full (${skills.length} skills)`,
    agent,
    model,
    skills,
  };

  const looArms: ArmSpec[] = skills.map((omitted, idx) => ({
    id: `without-${sanitizeSlug(omitted.name)}`,
    label: `without ${omitted.name}`,
    agent,
    model,
    skills: skills.filter((_, i) => i !== idx),
    ablationUnit: omitted.name,
    ablationKind: "skill",
  }));

  return {
    kind: "skill",
    targetDescription,
    arms: [fullArm, ...looArms],
  };
}

function buildSingleSkillSectionAblation(
  skill: SkillInput,
  agent: AdapterId,
  model: string | undefined,
  headingLevel: number,
): AblationPlan {
  const skillMdPath = skill.isFile ? skill.sourcePath : path.join(skill.sourcePath, "SKILL.md");
  const raw = fs.readFileSync(skillMdPath, "utf8");
  const sliced = sliceMarkdownSections(raw, headingLevel);
  if (sliced.sections.length === 0) {
    throw new Error(
      `No level-${headingLevel} Markdown sections (${"#".repeat(headingLevel)} ...) found in ${skillMdPath}.`,
    );
  }

  const fullArm: ArmSpec = {
    id: "full",
    label: `full (${skill.name})`,
    agent,
    model,
    skills: [skill],
  };

  const seenIds = new Set<string>(["full"]);
  const looArms: ArmSpec[] = sliced.sections.map((section, idx) => {
    const ablatedContent = rebuildMarkdownWithoutSection(sliced, idx);
    const baseId = `without-${sanitizeSlug(section.name)}`;
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    return {
      id,
      label: `without "${section.name}"`,
      agent,
      model,
      skills: [{ ...skill, contentOverride: ablatedContent }],
      ablationUnit: section.name,
      ablationKind: "section",
    };
  });

  return {
    kind: "section",
    targetDescription: skillMdPath,
    arms: [fullArm, ...looArms],
  };
}

function buildAgentsMdSectionAblation(
  absPath: string,
  displayTarget: string,
  agent: AdapterId,
  model: string | undefined,
  headingLevel: number,
): AblationPlan {
  const raw = fs.readFileSync(absPath, "utf8");
  const sliced = sliceMarkdownSections(raw, headingLevel);
  if (sliced.sections.length === 0) {
    throw new Error(
      `No level-${headingLevel} Markdown sections (${"#".repeat(headingLevel)} ...) found in ${absPath}.`,
    );
  }

  const fullArm: ArmSpec = {
    id: "full",
    label: `full (${path.basename(absPath)})`,
    agent,
    model,
    agentsMdPath: absPath,
    agentsMdContent: raw,
    skills: [],
  };

  const seenIds = new Set<string>(["full"]);
  const looArms: ArmSpec[] = sliced.sections.map((section, idx) => {
    const ablatedContent = rebuildMarkdownWithoutSection(sliced, idx);
    const baseId = `without-${sanitizeSlug(section.name)}`;
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    return {
      id,
      label: `without "${section.name}"`,
      agent,
      model,
      agentsMdPath: absPath,
      agentsMdContent: ablatedContent,
      skills: [],
      ablationUnit: section.name,
      ablationKind: "section",
    };
  });

  return {
    kind: "section",
    targetDescription: displayTarget,
    arms: [fullArm, ...looArms],
  };
}

/**
 * Classifies an ablated unit (section or skill) by comparing the leave-one-out arm
 * against the full control arm:
 * - essential: removing it drops pass rate
 * - helpful: equal pass rate, but removing it increases tokens, cost, or wall time by >=20%
 * - harmful: removing it improves pass rate, OR (with no timeouts) preserves pass rate while cutting tokens/cost by >=15%
 * - dead-weight: removing it leaves pass rate unchanged without meaningful efficiency impact
 */
export function classifyAblationVerdict(full: ArmSummary, withoutUnit: ArmSummary): AblationVerdict {
  const deltaPass = withoutUnit.passRate - full.passRate;
  if (deltaPass < -0.0001) {
    return "essential";
  }
  if (deltaPass > 0.0001) {
    return "harmful";
  }

  const hasReliableTelemetry = full.timedOutTrials === 0 && withoutUnit.timedOutTrials === 0;
  if (!hasReliableTelemetry) {
    return "dead-weight";
  }

  const tokenRegressionRatio =
    full.avgTotalTokens > 0
      ? (withoutUnit.avgTotalTokens - full.avgTotalTokens) / full.avgTotalTokens
      : 0;
  const costRegressionRatio =
    full.avgCostUsd > 0
      ? (withoutUnit.avgCostUsd - full.avgCostUsd) / full.avgCostUsd
      : 0;
  const wallRegressionRatio =
    full.avgWallTimeMs >= 2_000 && withoutUnit.avgWallTimeMs - full.avgWallTimeMs >= 2_000
      ? (withoutUnit.avgWallTimeMs - full.avgWallTimeMs) / full.avgWallTimeMs
      : 0;

  if (tokenRegressionRatio >= 0.2 || costRegressionRatio >= 0.2 || wallRegressionRatio >= 0.2) {
    return "helpful";
  }

  const tokenSavingsRatio = -tokenRegressionRatio;
  const costSavingsRatio = -costRegressionRatio;

  if (tokenSavingsRatio >= 0.15 || costSavingsRatio >= 0.15) {
    return "harmful";
  }

  return "dead-weight";
}
