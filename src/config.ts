import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import type {
  AdapterId,
  ArmSpec,
  ModelPricing,
  SkillInput,
  SuiteConfig,
  TaskSpec,
  VariantConfig,
} from "./types.js";

const VALID_ADAPTERS = new Set<AdapterId>(["claude", "codex"]);

export function assertAdapter(value: string): AdapterId {
  const norm = value.trim().toLowerCase() as AdapterId;
  if (!VALID_ADAPTERS.has(norm)) {
    throw new Error(`Unsupported agent adapter "${value}". Supported: claude, codex.`);
  }
  return norm;
}

export function inferSkillName(skillPath: string): string {
  const abs = path.resolve(skillPath);
  const stat = fs.existsSync(abs) ? fs.statSync(abs) : null;
  if (stat?.isFile() || path.basename(abs).toLowerCase() === "skill.md") {
    const raw = fs.existsSync(abs) ? fs.readFileSync(abs, "utf8") : "";
    const frontmatterName = extractFrontmatterName(raw);
    if (frontmatterName) return sanitizeSlug(frontmatterName);
    const parent = path.basename(path.dirname(abs));
    if (parent && parent !== "." && parent !== "/") return sanitizeSlug(parent);
    return sanitizeSlug(path.basename(abs, path.extname(abs)));
  }

  const skillMdPath = path.join(abs, "SKILL.md");
  if (fs.existsSync(skillMdPath)) {
    const raw = fs.readFileSync(skillMdPath, "utf8");
    const frontmatterName = extractFrontmatterName(raw);
    if (frontmatterName) return sanitizeSlug(frontmatterName);
  }
  return sanitizeSlug(path.basename(abs));
}

export function extractFrontmatterName(markdown: string): string | null {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  try {
    const parsed = YAML.parse(match[1]) as Record<string, unknown> | null;
    if (parsed && typeof parsed.name === "string" && parsed.name.trim().length > 0) {
      return parsed.name.trim();
    }
  } catch {
    // Ignore malformed frontmatter; fall back to directory name.
  }
  return null;
}

export function sanitizeSlug(input: string): string {
  const slug = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "unnamed";
}

export function resolveSkillInput(rawPath: string, baseDir: string): SkillInput {
  const abs = path.resolve(baseDir, rawPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Skill path not found: ${abs}`);
  }
  const stat = fs.statSync(abs);
  if (stat.isFile()) {
    return {
      name: inferSkillName(abs),
      sourcePath: abs,
      isFile: true,
    };
  }
  if (stat.isDirectory()) {
    const skillMd = path.join(abs, "SKILL.md");
    if (!fs.existsSync(skillMd)) {
      throw new Error(`Skill directory is missing SKILL.md: ${abs}`);
    }
    return {
      name: inferSkillName(abs),
      sourcePath: abs,
      isFile: false,
    };
  }
  throw new Error(`Unsupported skill path (not file or directory): ${abs}`);
}

export function resolveSkillPaths(paths: string[], baseDir: string): SkillInput[] {
  const resolved: SkillInput[] = [];
  for (const p of paths) {
    const abs = path.resolve(baseDir, p);
    if (!fs.existsSync(abs)) {
      throw new Error(`Skill path not found: ${abs}`);
    }
    const stat = fs.statSync(abs);
    if (stat.isDirectory() && !fs.existsSync(path.join(abs, "SKILL.md"))) {
      // Treat as a parent skills bundle directory containing <skill>/SKILL.md children
      const entries = fs
        .readdirSync(abs, { withFileTypes: true })
        .filter((d) => d.isDirectory() && fs.existsSync(path.join(abs, d.name, "SKILL.md")))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (entries.length === 0) {
        throw new Error(`Directory has neither SKILL.md nor child skill directories: ${abs}`);
      }
      for (const entry of entries) {
        resolved.push(resolveSkillInput(path.join(abs, entry.name), baseDir));
      }
    } else {
      resolved.push(resolveSkillInput(abs, baseDir));
    }
  }
  return resolved;
}

export function loadSuiteConfig(suitePathInput: string): SuiteConfig {
  const suitePath = path.resolve(suitePathInput);
  if (!fs.existsSync(suitePath)) {
    throw new Error(`Suite file not found: ${suitePath}`);
  }
  const suiteDir = path.dirname(suitePath);
  const rawText = fs.readFileSync(suitePath, "utf8");

  let parsed: unknown;
  if (suitePath.endsWith(".json")) {
    parsed = JSON.parse(rawText);
  } else {
    parsed = YAML.parse(rawText);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Suite file must parse to an object: ${suitePath}`);
  }
  const obj = parsed as Record<string, unknown>;

  const name =
    typeof obj.name === "string" && obj.name.trim()
      ? obj.name.trim()
      : path.basename(suitePath, path.extname(suitePath));

  const repo = path.resolve(suiteDir, typeof obj.repo === "string" ? obj.repo : ".");
  const ref = typeof obj.ref === "string" && obj.ref.trim() ? obj.ref.trim() : "HEAD";
  const symlinkPaths = Array.isArray(obj.symlinkPaths)
    ? obj.symlinkPaths.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    : [];
  const setup = typeof obj.setup === "string" && obj.setup.trim() ? obj.setup.trim() : undefined;
  const setupTimeoutSec =
    typeof obj.setupTimeoutSec === "number" && obj.setupTimeoutSec >= 1
      ? obj.setupTimeoutSec
      : undefined;
  if (
    symlinkPaths.some((p) => p.includes("node_modules")) &&
    fs.existsSync(path.join(repo, "pnpm-workspace.yaml"))
  ) {
    process.stderr.write(
      `[agent-ablate] warning: "${name}" symlinks node_modules inside a pnpm workspace (${repo}). ` +
        `Subpackage workspace:* symlinks may resolve back to the unedited source repo; ` +
        `prefer \`setup: "pnpm install --offline --prefer-offline --ignore-scripts"\` instead of \`symlinkPaths\`.\n`,
    );
  }
  const trials = typeof obj.trials === "number" && obj.trials >= 1 ? Math.floor(obj.trials) : 1;
  const concurrency =
    typeof obj.concurrency === "number" && obj.concurrency >= 1 ? Math.floor(obj.concurrency) : 2;
  const timeoutSec =
    typeof obj.timeoutSec === "number" && obj.timeoutSec >= 1 ? obj.timeoutSec : 300;

  const pricing: Record<string, ModelPricing> = {};
  if (obj.pricing && typeof obj.pricing === "object" && !Array.isArray(obj.pricing)) {
    for (const [modelKey, val] of Object.entries(obj.pricing as Record<string, unknown>)) {
      if (val && typeof val === "object" && !Array.isArray(val)) {
        const p = val as Record<string, unknown>;
        if (
          typeof p.inputPerMillion === "number" &&
          typeof p.outputPerMillion === "number"
        ) {
          pricing[modelKey] = {
            inputPerMillion: p.inputPerMillion,
            cachedInputPerMillion:
              typeof p.cachedInputPerMillion === "number"
                ? p.cachedInputPerMillion
                : p.inputPerMillion * 0.1,
            outputPerMillion: p.outputPerMillion,
          };
        }
      }
    }
  }

  const variants: Record<string, VariantConfig> = {};
  if (obj.variants && typeof obj.variants === "object" && !Array.isArray(obj.variants)) {
    for (const [vName, vVal] of Object.entries(obj.variants as Record<string, unknown>)) {
      if (vVal === null || vVal === undefined) {
        variants[vName] = {};
        continue;
      }
      if (typeof vVal !== "object" || Array.isArray(vVal)) {
        throw new Error(`Variant "${vName}" must be an object.`);
      }
      const vObj = vVal as Record<string, unknown>;
      const variant: VariantConfig = {};
      if (typeof vObj.agentsMd === "string" && vObj.agentsMd.trim()) {
        variant.agentsMd = path.resolve(suiteDir, vObj.agentsMd);
      }
      if (typeof vObj.agentsMdContent === "string") {
        variant.agentsMdContent = vObj.agentsMdContent;
      }
      if (Array.isArray(vObj.skills)) {
        variant.skills = vObj.skills
          .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
          .map((s) => path.resolve(suiteDir, s));
      } else if (typeof vObj.skill === "string" && vObj.skill.trim()) {
        variant.skills = [path.resolve(suiteDir, vObj.skill)];
      }
      if (typeof vObj.agent === "string" && vObj.agent.trim()) {
        variant.agent = assertAdapter(vObj.agent);
      }
      if (typeof vObj.model === "string" && vObj.model.trim()) {
        variant.model = vObj.model.trim();
      }
      variants[vName] = variant;
    }
  }

  if (!Array.isArray(obj.tasks) || obj.tasks.length === 0) {
    throw new Error(`Suite "${name}" must define a non-empty tasks array.`);
  }

  const seenIds = new Set<string>();
  const tasks: TaskSpec[] = obj.tasks.map((rawTask, idx) => {
    if (!rawTask || typeof rawTask !== "object" || Array.isArray(rawTask)) {
      throw new Error(`Task at index ${idx} must be an object.`);
    }
    const t = rawTask as Record<string, unknown>;
    const id = typeof t.id === "string" && t.id.trim() ? t.id.trim() : `task-${idx + 1}`;
    if (seenIds.has(id)) {
      throw new Error(`Duplicate task id "${id}" in suite "${name}".`);
    }
    seenIds.add(id);

    let prompt = "";
    if (typeof t.prompt === "string" && t.prompt.trim()) {
      prompt = t.prompt.trim();
    } else if (typeof t.promptFile === "string" && t.promptFile.trim()) {
      const promptPath = path.resolve(suiteDir, t.promptFile);
      if (!fs.existsSync(promptPath)) {
        throw new Error(`Task "${id}" promptFile not found: ${promptPath}`);
      }
      prompt = fs.readFileSync(promptPath, "utf8").trim();
    } else {
      throw new Error(`Task "${id}" must define either "prompt" or "promptFile".`);
    }

    let verify: string[] = [];
    if (typeof t.verify === "string" && t.verify.trim()) {
      verify = [t.verify.trim()];
    } else if (Array.isArray(t.verify)) {
      verify = t.verify.filter((v): v is string => typeof v === "string" && v.trim().length > 0);
    }
    if (verify.length === 0) {
      throw new Error(`Task "${id}" must define a non-empty deterministic "verify" command.`);
    }

    const expectedSkills = Array.isArray(t.expectedSkills)
      ? t.expectedSkills
          .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
          .map((s) => sanitizeSlug(s))
      : [];

    const tags = Array.isArray(t.tags)
      ? t.tags.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
      : [];

    const taskRef = typeof t.ref === "string" && t.ref.trim() ? t.ref.trim() : undefined;

    const taskTimeoutSec =
      typeof t.timeoutSec === "number" && t.timeoutSec >= 1 ? t.timeoutSec : undefined;

    return {
      id,
      prompt,
      verify,
      expectedSkills,
      tags,
      ref: taskRef,
      timeoutSec: taskTimeoutSec,
    };
  });

  return {
    name,
    suiteDir,
    suitePath,
    repo,
    ref,
    symlinkPaths,
    setup,
    setupTimeoutSec,
    trials,
    concurrency,
    timeoutSec,
    pricing,
    variants,
    tasks,
  };
}

export function variantToArmSpec(
  variantName: string,
  variant: VariantConfig,
  defaultAgent: AdapterId,
  defaultModel: string | undefined,
  baseDir: string,
  idSuffix = "",
): ArmSpec {
  const agent = variant.agent ?? defaultAgent;
  const model = variant.model ?? defaultModel;
  const skills = variant.skills ? resolveSkillPaths(variant.skills, baseDir) : [];
  if (variant.agentsMd && !fs.existsSync(path.resolve(baseDir, variant.agentsMd))) {
    throw new Error(`AGENTS.md file not found: ${path.resolve(baseDir, variant.agentsMd)}`);
  }

  const id = idSuffix ? `${sanitizeSlug(variantName)}-${sanitizeSlug(idSuffix)}` : sanitizeSlug(variantName);
  const label = idSuffix ? `${variantName} (${idSuffix})` : variantName;

  return {
    id,
    label,
    agent,
    model,
    agentsMdPath: variant.agentsMd ? path.resolve(baseDir, variant.agentsMd) : undefined,
    agentsMdContent: variant.agentsMdContent,
    skills,
  };
}

/**
 * Parse an ad-hoc `--a` / `--b` spec for `agent-ablate compare`.
 * Supported forms:
 * - Named variant from suite YAML (e.g. `baseline`, `agents-md`, `skills`)
 * - `baseline` (built-in empty arm if not declared in YAML)
 * - `agents-md:<path>` or `agents:<path>`
 * - `skill:<path>` or `skills:<path1,path2>`
 * - `claude` / `codex` / `claude:<model>` / `codex:<model>`
 */
export function parseCompareArmSpec(
  spec: string,
  suite: SuiteConfig,
  defaultAgent: AdapterId,
  defaultModel: string | undefined,
  cwd: string,
): ArmSpec {
  const trimmed = spec.trim();

  if (suite.variants[trimmed]) {
    return variantToArmSpec(trimmed, suite.variants[trimmed], defaultAgent, defaultModel, suite.suiteDir);
  }

  if (trimmed === "baseline" || trimmed === "none") {
    return {
      id: "baseline",
      label: "baseline",
      agent: defaultAgent,
      model: defaultModel,
      skills: [],
    };
  }

  const colonIdx = trimmed.indexOf(":");
  if (colonIdx !== -1) {
    const prefix = trimmed.slice(0, colonIdx).toLowerCase();
    const rest = trimmed.slice(colonIdx + 1).trim();

    if (prefix === "agents-md" || prefix === "agents" || prefix === "claude-md") {
      const abs = path.resolve(cwd, rest);
      if (!fs.existsSync(abs)) throw new Error(`Instruction file not found: ${abs}`);
      return {
        id: sanitizeSlug(`agents-md-${path.basename(abs, path.extname(abs))}`),
        label: `agents-md:${rest}`,
        agent: defaultAgent,
        model: defaultModel,
        agentsMdPath: abs,
        skills: [],
      };
    }

    if (prefix === "skill" || prefix === "skills") {
      const parts = rest.split(",").map((p) => p.trim()).filter(Boolean);
      const skills = resolveSkillPaths(parts, cwd);
      const namePart = skills.length === 1 ? skills[0].name : `${skills.length}-skills`;
      return {
        id: sanitizeSlug(`skill-${namePart}`),
        label: `skill:${rest}`,
        agent: defaultAgent,
        model: defaultModel,
        skills,
      };
    }

    if (prefix === "claude" || prefix === "codex") {
      return {
        id: sanitizeSlug(`${prefix}-${rest}`),
        label: `${prefix}:${rest}`,
        agent: prefix,
        model: rest || undefined,
        skills: [],
      };
    }
  }

  if (trimmed === "claude" || trimmed === "codex") {
    return {
      id: trimmed,
      label: trimmed,
      agent: trimmed,
      model: defaultModel,
      skills: [],
    };
  }

  // Fallback: if it points to an existing file/dir, auto-detect AGENTS.md vs skill
  const maybeAbs = path.resolve(cwd, trimmed);
  if (fs.existsSync(maybeAbs)) {
    const stat = fs.statSync(maybeAbs);
    if (stat.isFile() && path.basename(maybeAbs).toLowerCase() !== "skill.md") {
      return {
        id: sanitizeSlug(path.basename(maybeAbs, path.extname(maybeAbs))),
        label: trimmed,
        agent: defaultAgent,
        model: defaultModel,
        agentsMdPath: maybeAbs,
        skills: [],
      };
    }
    const skills = resolveSkillPaths([maybeAbs], cwd);
    return {
      id: sanitizeSlug(skills.length === 1 ? skills[0].name : path.basename(maybeAbs)),
      label: trimmed,
      agent: defaultAgent,
      model: defaultModel,
      skills,
    };
  }

  throw new Error(
    `Unknown compare arm "${spec}". Use a variant name from ${path.basename(suite.suitePath)}, "baseline", "agents-md:<path>", "skill:<path>", or "<claude|codex>:<model>".`,
  );
}
