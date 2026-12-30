import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { sanitizeSlug } from "./config.js";

export type DetectedTestRunner =
  | "vitest"
  | "jest"
  | "bun"
  | "node-test"
  | "pytest"
  | "go"
  | "npm-test";

export interface InitOptions {
  repoDir: string;
  outPath: string;
  fromCommits: number;
  grep?: string;
  maxScan?: number;
  force?: boolean;
}

export interface HarvestedCommit {
  sha: string;
  shortSha: string;
  subject: string;
  body: string;
  isFix: boolean;
  sourceFiles: string[];
  testFiles: Array<{ path: string; status: "A" | "M" }>;
}

export interface InitResult {
  outPath: string;
  repoDir: string;
  suiteName: string;
  testRunner: DetectedTestRunner;
  isPnpmWorkspace: boolean;
  instructionFiles: string[];
  skillDirs: string[];
  tasksGenerated: number;
  yamlContent: string;
}

const TEST_FILE_PATTERNS = [
  /(?:^|\/)(?:__tests__|tests?|specs?)\/.+\.[cm]?[jt]sx?$/i,
  /\.(?:test|spec)\.[cm]?[jt]sx?$/i,
  /_test\.go$/i,
  /(?:^|\/)test_[^/]+\.py$/i,
  /_test\.py$/i,
];

const IGNORED_SOURCE_PATTERNS = [
  /^\.changeset\//,
  /^\.github\//,
  /^docs?\//i,
  /(?:^|\/)(?:__tests__|tests?|specs?|fixtures?)\//i,
  /(?:^|\/)(?:AGENTS|CLAUDE|README|CHANGELOG|LICENSE)\.md$/i,
  /\.(?:md|mdx|txt|lock|snap|png|jpe?g|gif|svg|ico|woff2?)$/i,
  /(?:^|\/)(?:pnpm-lock\.yaml|package-lock\.json|yarn\.lock|bun\.lockb?)$/i,
];

export function isTestFilePath(relPath: string): boolean {
  return TEST_FILE_PATTERNS.some((re) => re.test(relPath));
}

export function isSourceFilePath(relPath: string): boolean {
  if (isTestFilePath(relPath)) return false;
  if (IGNORED_SOURCE_PATTERNS.some((re) => re.test(relPath))) return false;
  return true;
}

function runGit(repoDir: string, args: string[]): string {
  return execFileSync("git", args, {
    cwd: repoDir,
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

export function detectTestRunner(repoDir: string): DetectedTestRunner {
  const pkgPath = path.join(repoDir, "package.json");
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as {
        scripts?: Record<string, string>;
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
      const testScript = pkg.scripts?.test ?? "";
      if (allDeps.vitest || /\bvitest\b/.test(testScript)) return "vitest";
      if (allDeps.jest || /\bjest\b/.test(testScript)) return "jest";
      if (
        /\bbun\s+test\b/.test(testScript) ||
        fs.existsSync(path.join(repoDir, "bun.lock")) ||
        fs.existsSync(path.join(repoDir, "bun.lockb"))
      ) {
        return "bun";
      }
      if (/\bnode\s+--test\b/.test(testScript)) return "node-test";
      return "npm-test";
    } catch {
      return "npm-test";
    }
  }
  if (
    fs.existsSync(path.join(repoDir, "pyproject.toml")) ||
    fs.existsSync(path.join(repoDir, "pytest.ini"))
  ) {
    return "pytest";
  }
  if (fs.existsSync(path.join(repoDir, "go.mod"))) {
    return "go";
  }
  return "npm-test";
}

function buildTestCommand(runner: DetectedTestRunner, testPath: string): string {
  const q = shellQuote(testPath);
  switch (runner) {
    case "vitest":
      return `./node_modules/.bin/vitest run ${q}`;
    case "jest":
      return `./node_modules/.bin/jest ${q}`;
    case "bun":
      return `bun test ${q}`;
    case "node-test":
      return `node --test ${q}`;
    case "pytest":
      return `pytest ${q}`;
    case "go": {
      const pkgDir = path.posix.dirname(testPath);
      return `go test ./${pkgDir === "." ? "" : pkgDir}`;
    }
    case "npm-test":
      return `npm test`;
  }
}

function shellQuote(value: string): string {
  if (/^[a-zA-Z0-9._/@:-]+$/.test(value)) return value;
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export function harvestCommitsFromGit(
  repoDir: string,
  options: { limit: number; maxScan?: number; grep?: string },
): HarvestedCommit[] {
  const maxScan = Math.max(options.limit * 5, options.maxScan ?? 200);
  const raw = runGit(repoDir, [
    "-c",
    "core.quotepath=false",
    "log",
    "-n",
    String(maxScan),
    "--no-merges",
    "--name-status",
    "--format=%x1e%H%x1f%h%x1f%s%x1f%b%x1f",
  ]);

  const grepRegex = options.grep ? new RegExp(options.grep, "i") : null;
  const parsed: HarvestedCommit[] = [];

  for (const record of raw.split("\x1e")) {
    const trimmed = record.trim();
    if (!trimmed) continue;
    const parts = trimmed.split("\x1f");
    if (parts.length < 5) continue;

    const [sha, shortSha, subjectRaw, bodyRaw, filesBlock] = parts;
    const subject = subjectRaw.trim();
    if (!subject) continue;
    if (grepRegex && !grepRegex.test(subject)) continue;

    const sourceFiles: string[] = [];
    const testFiles: Array<{ path: string; status: "A" | "M" }> = [];
    let totalFiles = 0;

    for (const line of filesBlock.split(/\r?\n/)) {
      const clean = line.trim();
      if (!clean) continue;
      const cols = clean.split("\t");
      const statusCode = cols[0] ?? "";
      const filePath = cols.length >= 3 ? cols[2] : cols[1];
      if (!filePath) continue;
      totalFiles += 1;

      if (isTestFilePath(filePath)) {
        // Renamed test files (R*) do not exist at sha^ under their new path, so treat as added ("A")
        if (statusCode.startsWith("A") || statusCode.startsWith("R")) {
          testFiles.push({ path: filePath, status: "A" });
        } else if (statusCode.startsWith("M")) {
          testFiles.push({ path: filePath, status: "M" });
        }
      } else if (isSourceFilePath(filePath) && !statusCode.startsWith("D")) {
        sourceFiles.push(filePath);
      }
    }

    if (sourceFiles.length === 0 || testFiles.length === 0) continue;
    // Skip massive sweep/refactor commits when auto-harvesting PR replays
    if (totalFiles > 25) continue;

    // Verify parent commit exists (shallow clones may truncate oldest commit's parent)
    try {
      runGit(repoDir, ["rev-parse", "--verify", `${sha}^`]);
    } catch {
      continue;
    }

    const isFix = /^(?:fix|bugfix)(?:\([^)]+\))?!?:/i.test(subject) || /\bfix(?:es|ed)?\b/i.test(subject);
    const cleanedBody = cleanCommitBody(bodyRaw);

    parsed.push({
      sha,
      shortSha,
      subject,
      body: cleanedBody,
      isFix,
      sourceFiles,
      testFiles,
    });
  }

  // Prioritize bug-fix commits first, then fall back to other source+test commits
  const fixes = parsed.filter((c) => c.isFix);
  const others = parsed.filter((c) => !c.isFix);
  return [...fixes, ...others].slice(0, options.limit);
}

function cleanCommitBody(rawBody: string): string {
  const lines = rawBody
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter(
      (l) =>
        !/^(?:Co-authored-by|Signed-off-by|Reviewed-by):/i.test(l.trim()) &&
        !/^(?:Fixes|Closes)\s+#\d+\.?$/i.test(l.trim()) &&
        !/^#{1,6}\s+/.test(l.trim()) &&
        !/^---+$/.test(l.trim()),
    );
  const joined = lines.join("\n").trim();
  if (!joined) return "";
  // Take first substantive paragraph, capped so prompts stay crisp
  const firstPara =
    joined
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .find((p) => p.length >= 20) ?? "";
  return firstPara.length > 360 ? `${firstPara.slice(0, 357)}...` : firstPara;
}

function buildTaskPrompt(commit: HarvestedCommit): string {
  const filesPreview = commit.sourceFiles.slice(0, 4).map((f) => `\`${f}\``).join(", ");
  const extraCount = commit.sourceFiles.length > 4 ? ` (+${commit.sourceFiles.length - 4} more)` : "";
  const summary = commit.subject.replace(/^(?:fix|feat|refactor|perf|chore)(?:\([^)]+\))?!?:\s*/i, "");
  const lines = [`Task: ${summary}`];
  if (commit.body) {
    lines.push("", `Context: ${commit.body}`);
  }
  lines.push(
    "",
    `Focus your fix on ${filesPreview}${extraCount}. Follow repository conventions and keep existing tests passing.`,
  );
  return lines.join("\n");
}

function buildTaskVerify(commit: HarvestedCommit, runner: DetectedTestRunner): string {
  const primaryTest = commit.testFiles[0];
  const quotedPath = shellQuote(primaryTest.path);
  const lines = ["set -e"];

  if (primaryTest.status === "A") {
    lines.push(`trap 'rm -f ${quotedPath}' EXIT`);
    const parentDir = path.posix.dirname(primaryTest.path);
    if (parentDir && parentDir !== ".") {
      lines.push(`mkdir -p ${shellQuote(parentDir)}`);
    }
  } else {
    lines.push(`trap 'git checkout HEAD -- ${quotedPath}' EXIT`);
  }

  lines.push(`git show ${commit.shortSha}:${quotedPath} > ${quotedPath}`);
  lines.push(buildTestCommand(runner, primaryTest.path));
  return lines.join("\n");
}

function buildUniqueTaskId(commit: HarvestedCommit, seen: Set<string>): string {
  const cleaned = commit.subject
    .replace(/^(?:fix|feat|refactor|perf|chore)(?:\([^)]+\))?!?:\s*/i, "")
    .replace(/\(#\d+\)\s*$/, "")
    .trim();
  const slugWords = sanitizeSlug(cleaned).split("-").filter(Boolean).slice(0, 5).join("-");
  let id = `${slugWords || "task"}-${commit.shortSha}`;
  let counter = 2;
  while (seen.has(id)) {
    id = `${slugWords || "task"}-${commit.shortSha}-${counter++}`;
  }
  seen.add(id);
  return id;
}

export function initSuiteFromCommits(options: InitOptions): InitResult {
  const absRepo = path.resolve(options.repoDir);
  if (!fs.existsSync(absRepo)) {
    throw new Error(`Repository directory not found: ${absRepo}`);
  }

  let repoRoot: string;
  try {
    repoRoot = runGit(absRepo, ["rev-parse", "--show-toplevel"]).trim();
  } catch {
    throw new Error(`Not a git repository: ${absRepo}`);
  }

  const outPath = path.resolve(options.outPath);
  if (fs.existsSync(outPath) && !options.force) {
    throw new Error(`Output file already exists: ${outPath} (pass --force to overwrite)`);
  }

  const outDir = path.dirname(outPath);
  fs.mkdirSync(outDir, { recursive: true });
  const realOutDir = fs.realpathSync(outDir);
  const realRepoRoot = fs.realpathSync(repoRoot);
  const relRepo = path.relative(realOutDir, realRepoRoot) || ".";
  const relRepoPosix = relRepo.split(path.sep).join("/");
  const suiteName = sanitizeSlug(path.basename(repoRoot));
  const testRunner = detectTestRunner(repoRoot);
  const isPnpmWorkspace = fs.existsSync(path.join(repoRoot, "pnpm-workspace.yaml"));

  const instructionFiles: string[] = [];
  for (const candidate of ["AGENTS.md", "CLAUDE.md"]) {
    if (fs.existsSync(path.join(repoRoot, candidate))) {
      instructionFiles.push(candidate);
    }
  }

  const skillDirs: string[] = [];
  for (const candidate of [".agents/skills", ".claude/skills"]) {
    const absSkillDir = path.join(repoRoot, candidate);
    if (fs.existsSync(absSkillDir) && fs.statSync(absSkillDir).isDirectory()) {
      const hasSkills = fs
        .readdirSync(absSkillDir, { withFileTypes: true })
        .some((d) => d.isDirectory() && fs.existsSync(path.join(absSkillDir, d.name, "SKILL.md")));
      if (hasSkills) skillDirs.push(candidate);
    }
  }

  const commits = harvestCommitsFromGit(repoRoot, {
    limit: Math.max(1, options.fromCommits),
    maxScan: options.maxScan,
    grep: options.grep,
  });

  if (commits.length === 0) {
    throw new Error(
      `No suitable commits touching both source and test files were found in the last ${options.maxScan ?? 200} commits of ${repoRoot}.`,
    );
  }

  const joinRel = (sub: string) =>
    relRepoPosix === "." ? `./${sub}` : `${relRepoPosix.replace(/\/+$/, "")}/${sub}`;

  const variants: Record<string, Record<string, unknown>> = {
    baseline: {},
  };
  if (instructionFiles.length > 0) {
    const primary = instructionFiles[0];
    const variantKey = primary.toLowerCase() === "claude.md" ? "claude-md" : "agents-md";
    variants[variantKey] = { agentsMd: joinRel(primary) };
  }
  if (skillDirs.length > 0) {
    variants.skills = { skills: [joinRel(skillDirs[0])] };
  }

  const seenIds = new Set<string>();
  const tasks = commits.map((commit) => {
    const promptScalar = new YAML.Scalar(buildTaskPrompt(commit));
    promptScalar.type = YAML.Scalar.BLOCK_LITERAL;
    const verifyScalar = new YAML.Scalar(buildTaskVerify(commit, testRunner));
    verifyScalar.type = YAML.Scalar.BLOCK_LITERAL;
    return {
      id: buildUniqueTaskId(commit, seenIds),
      ref: `${commit.shortSha}^`,
      prompt: promptScalar,
      verify: verifyScalar,
    };
  });

  const docObj: Record<string, unknown> = {
    name: suiteName,
    repo: relRepoPosix === "." ? "." : relRepoPosix.startsWith(".") ? relRepoPosix : `./${relRepoPosix}`,
    ref: "HEAD",
  };

  if (isPnpmWorkspace) {
    docObj.setup = "pnpm install --offline --prefer-offline --ignore-scripts";
  } else if (fs.existsSync(path.join(repoRoot, "package.json"))) {
    docObj.symlinkPaths = ["node_modules"];
  }

  docObj.trials = 1;
  docObj.concurrency = 2;
  docObj.timeoutSec = 240;
  docObj.variants = variants;
  docObj.tasks = tasks;

  const headerLines = [
    `# Auto-generated by \`agent-ablate init --from-commits ${options.fromCommits}\``,
    `# Detected test runner: ${testRunner}${isPnpmWorkspace ? " (pnpm workspace: using per-worktree offline install)" : ""}`,
    `# Review prompts & verify commands, then run:`,
    `#   npx agent-ablate run ${path.basename(outPath)} --agent claude,codex`,
  ];
  if (instructionFiles.length > 0) {
    headerLines.push(
      `#   npx agent-ablate ablate ${path.basename(outPath)} --target ${joinRel(instructionFiles[0])} --agent codex`,
    );
  }
  headerLines.push("");

  const yamlContent = `${headerLines.join("\n")}${YAML.stringify(docObj, { lineWidth: 0 })}`;
  fs.writeFileSync(outPath, yamlContent, "utf8");

  return {
    outPath,
    repoDir: repoRoot,
    suiteName,
    testRunner,
    isPnpmWorkspace,
    instructionFiles,
    skillDirs,
    tasksGenerated: tasks.length,
    yamlContent,
  };
}
