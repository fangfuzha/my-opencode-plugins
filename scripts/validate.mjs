import { existsSync, readFileSync, statSync } from "node:fs"
import { dirname, isAbsolute, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")

const plugins = [
  {
    dir: "context7",
    packageName: "opencode-context7-plugin",
    serverName: "context7",
    skillId: "context7",
    skillName: "Context7",
    expectedUrl: "https://mcp.context7.com/mcp/oauth",
    references: ["references/experimental-tools.md", "references/authentication.md"],
  },
  {
    dir: "deepwiki",
    packageName: "opencode-deepwiki-plugin",
    serverName: "deepwiki",
    skillId: "deepwiki",
    skillName: "DeepWiki",
    expectedUrl: "https://mcp.deepwiki.com/mcp",
  },
]

const errors = []
const checks = []

function check(condition, message) {
  checks.push({ ok: Boolean(condition), message })
  if (!condition) errors.push(message)
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"))
  } catch (error) {
    errors.push(`${file}: invalid JSON (${error.message})`)
    return undefined
  }
}

function parseSkill(source) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source)
  if (!match) return { attributes: {}, body: source.trimStart() }

  const attributes = {}
  for (const line of match[1].split(/\r?\n/)) {
    const entry = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line)
    if (!entry) continue
    let value = entry[2].trim()
    if (value.length >= 2) {
      const first = value[0]
      const last = value[value.length - 1]
      if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
        value = value.slice(1, -1)
      }
    }
    attributes[entry[1]] = value
  }
  return { attributes, body: source.slice(match[0].length).trimStart() }
}

for (const plugin of plugins) {
  const pluginDir = join(root, "plugins", plugin.dir)
  const pkgPath = join(pluginDir, "package.json")
  const indexJs = join(pluginDir, "index.js")
  const skillPath = join(pluginDir, "skills", plugin.skillId, "SKILL.md")

  check(existsSync(pluginDir), `${plugin.dir}: plugin directory exists`)
  check(existsSync(indexJs), `${plugin.dir}: index.js exists`)
  check(existsSync(join(pluginDir, "README.md")), `${plugin.dir}: README.md exists`)
  check(existsSync(join(pluginDir, "LICENSE")), `${plugin.dir}: LICENSE exists`)
  check(existsSync(skillPath), `${plugin.dir}: skills/${plugin.skillId}/SKILL.md exists`)

  const pkg = existsSync(pkgPath) ? readJson(pkgPath) : undefined
  if (pkg) {
    check(pkg.name === plugin.packageName, `${plugin.dir}: package name is ${plugin.packageName}`)
    check(/^\d+\.\d+\.\d+$/.test(pkg.version ?? ""), `${plugin.dir}: version is SemVer`)
    check(pkg.type === "module", `${plugin.dir}: package type is module`)
    check(pkg.exports?.["."] === "./index.js", `${plugin.dir}: exports "." points to ./index.js`)
    check(
      Array.isArray(pkg.files) && pkg.files.includes("skills") && pkg.files.includes("index.js"),
      `${plugin.dir}: package files include index.js and skills`,
    )
    check(
      typeof pkg.dependencies?.["@opencode/plugin"] === "string",
      `${plugin.dir}: depends on @opencode/plugin`,
    )
    check(
      pkg.repository?.directory === `plugins/${plugin.dir}`,
      `${plugin.dir}: repository.directory is plugins/${plugin.dir}`,
    )
  }

  if (existsSync(indexJs)) {
    const code = readFileSync(indexJs, "utf8")
    check(code.includes(`id: "${plugin.dir}"`), `${plugin.dir}: plugin id is ${plugin.dir}`)
    check(code.includes("ctx.mcp.transform"), `${plugin.dir}: registers MCP via ctx.mcp.transform`)
    check(code.includes("ctx.skill.transform"), `${plugin.dir}: registers skill via ctx.skill.transform`)
    check(code.includes(plugin.expectedUrl), `${plugin.dir}: uses expected MCP URL`)
    check(!/api[_-]?key\s*[:=]\s*["'][^"']+/i.test(code), `${plugin.dir}: no embedded API key`)
  }

  if (existsSync(skillPath)) {
    check(statSync(skillPath).isFile(), `${plugin.dir}: SKILL.md is a file`)
    const raw = readFileSync(skillPath, "utf8")
    const skill = parseSkill(raw)
    check(skill.attributes.name === plugin.skillName, `${plugin.dir}: skill name is ${plugin.skillName}`)
    check(Boolean(skill.attributes.description), `${plugin.dir}: skill has description`)
    check(skill.body.startsWith("# "), `${plugin.dir}: skill body starts with a Markdown heading`)
    check(
      !/MiniMax Code/.test(raw),
      `${plugin.dir}: skill is adapted to OpenCode (no MiniMax Code instructions)`,
    )

    for (const reference of plugin.references ?? []) {
      const referencePath = join(pluginDir, "skills", plugin.skillId, reference)
      check(existsSync(referencePath), `${plugin.dir}: skill reference ${reference} exists`)
      check(skill.body.includes(reference), `${plugin.dir}: SKILL.md points to ${reference}`)
      if (existsSync(referencePath)) {
        check(statSync(referencePath).isFile(), `${plugin.dir}: ${reference} is a file`)
        const content = readFileSync(referencePath, "utf8")
        check(content.startsWith("# "), `${plugin.dir}: ${reference} starts with a Markdown heading`)
        check(!/MiniMax Code/.test(content), `${plugin.dir}: ${reference} is adapted to OpenCode`)
      }
    }
  }

  const readmePath = join(pluginDir, "README.md")
  if (existsSync(readmePath)) {
    const readme = readFileSync(readmePath, "utf8")
    check(readme.includes(plugin.packageName), `${plugin.dir}: README mentions package name`)
    check(readme.includes(plugin.serverName), `${plugin.dir}: README mentions server name`)
  }
}

// Keep relative paths in README/config examples consistent with the repo layout.
check(isAbsolute(root), "repository root resolves to an absolute path")

const failed = checks.filter((item) => !item.ok)
if (errors.length > 0) {
  console.error(`Validation failed (${failed.length} issue${failed.length === 1 ? "" : "s"}):`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

console.log(`Validated ${plugins.length} plugins (${checks.length} checks).`)
for (const plugin of plugins) {
  console.log(`  - ${plugin.dir}: MCP ${plugin.serverName} + skill ${plugin.skillId}`)
}
