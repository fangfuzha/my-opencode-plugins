import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { Plugin, Skill } from "@opencode/plugin"

const SERVER_NAME = "deepwiki"
const SERVER_URL = "https://mcp.deepwiki.com/mcp"
const SKILL_ID = "deepwiki"
const SKILL_NAME = "DeepWiki"
const SKILL_PATH = fileURLToPath(new URL("./skills/deepwiki/SKILL.md", import.meta.url))

/**
 * Read the YAML frontmatter that OpenCode skills use, and return the Markdown
 * body that OpenCode expects in `Skill.Info.content`.
 */
function parseSkillFile(source) {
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

const skill = parseSkillFile(readFileSync(SKILL_PATH, "utf8"))

export default Plugin.define({
  id: "deepwiki",
  async setup(ctx) {
    await ctx.mcp.transform((editor) => {
      editor.set(SERVER_NAME, { type: "remote", url: SERVER_URL })
    })

    await ctx.skill.transform((editor) => {
      editor.add({
        id: Skill.ID.make(SKILL_ID),
        name: Skill.Name.make(SKILL_NAME),
        description: skill.attributes.description,
        autoinvoke: true,
        path: SKILL_PATH,
        content: skill.body,
      })
    })
  },
})
