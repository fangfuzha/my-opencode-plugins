import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { dirname, isAbsolute, resolve } from "node:path"
import { test } from "node:test"
import context7Plugin from "../plugins/context7/index.js"
import deepwikiPlugin from "../plugins/deepwiki/index.js"

const plugins = [
  {
    name: "context7",
    plugin: context7Plugin,
    skillId: "context7",
    skillName: "Context7",
    skillFile: resolve("plugins/context7/skills/context7/SKILL.md"),
    expectedMcp: { type: "remote", url: "https://mcp.context7.com/mcp/oauth" },
    bodyMarker: "resolve-library-id",
    references: ["references/experimental-tools.md", "references/authentication.md"],
  },
  {
    name: "deepwiki",
    plugin: deepwikiPlugin,
    skillId: "deepwiki",
    skillName: "DeepWiki",
    skillFile: resolve("plugins/deepwiki/skills/deepwiki/SKILL.md"),
    expectedMcp: { type: "remote", url: "https://mcp.deepwiki.com/mcp" },
    bodyMarker: "read_wiki_structure",
  },
]

function parseFrontmatter(source) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source)
  assert.ok(match, "SKILL.md has YAML frontmatter")
  const attributes = {}
  for (const line of match[1].split(/\r?\n/)) {
    const entry = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line)
    if (entry) attributes[entry[1]] = entry[2].trim()
  }
  return { attributes, body: source.slice(match[0].length).trimStart() }
}

function createContext(options = {}) {
  const servers = new Map()
  const skills = new Map()

  const ctx = {
    options,
    mcp: {
      async transform(callback) {
        callback({
          list: () => [...servers.entries()],
          get: (name) => servers.get(name),
          set: (name, config) => {
            servers.set(name, config)
          },
          update: (name, update) => {
            const current = servers.get(name)
            if (!current) return
            const draft = structuredClone(current)
            update(draft)
            servers.set(name, draft)
          },
          remove: (name) => {
            servers.delete(name)
          },
        })
        return { dispose: async () => {} }
      },
    },
    skill: {
      async transform(callback) {
        callback({
          list: () => [...skills.values()],
          get: (id) => skills.get(id),
          add: (skill) => {
            skills.set(skill.id, skill)
          },
          update: (id, update) => {
            const current = skills.get(id)
            if (!current) return
            const draft = structuredClone(current)
            update(draft)
            skills.set(id, draft)
          },
          remove: (id) => {
            skills.delete(id)
          },
        })
        return { dispose: async () => {} }
      },
    },
  }

  return { ctx, servers, skills }
}

for (const spec of plugins) {
  test(`${spec.name}: plugin defines id and setup`, () => {
    assert.equal(spec.plugin.id, spec.name)
    assert.equal(typeof spec.plugin.setup, "function")
  })

  test(`${spec.name}: registers remote MCP server and skill`, async () => {
    const { ctx, servers, skills } = createContext()
    await spec.plugin.setup(ctx)

    assert.equal(servers.size, 1)
    assert.deepEqual(servers.get(spec.name), spec.expectedMcp)

    assert.equal(skills.size, 1)
    const skill = skills.get(spec.skillId)
    assert.ok(skill, "skill is registered under its id")
    assert.equal(skill.name, spec.skillName)
    assert.equal(skill.autoinvoke, true)
    assert.ok(isAbsolute(skill.path), "skill path is absolute")
    assert.equal(skill.path, spec.skillFile)
    assert.ok(existsSync(skill.path), "skill path exists on disk")

    const raw = readFileSync(spec.skillFile, "utf8")
    const parsed = parseFrontmatter(raw)
    assert.equal(skill.description, parsed.attributes.description)
    assert.equal(skill.content, parsed.body)
    assert.ok(skill.content.includes(spec.bodyMarker), "skill body contains MCP tool guidance")
    assert.ok(!skill.content.startsWith("---"), "skill content excludes frontmatter")
    assert.doesNotMatch(skill.content, /MiniMax Code/)

    for (const reference of spec.references ?? []) {
      const referencePath = resolve(dirname(skill.path), reference)
      assert.ok(existsSync(referencePath), `skill reference ${reference} exists`)
      assert.ok(skill.content.includes(reference), `skill body points to ${reference}`)
      const content = readFileSync(referencePath, "utf8")
      assert.ok(content.startsWith("# "), `${reference} starts with a Markdown heading`)
    }
  })
}

test("context7: experimental option enables experimental tools URL", async () => {
  const { ctx, servers } = createContext({ experimental: true })
  await context7Plugin.setup(ctx)
  assert.deepEqual(servers.get("context7"), {
    type: "remote",
    url: "https://mcp.context7.com/mcp/oauth?experimental=1",
  })
})

test("deepwiki: ignores unknown options and keeps default URL", async () => {
  const { ctx, servers } = createContext({ experimental: true })
  await deepwikiPlugin.setup(ctx)
  assert.deepEqual(servers.get("deepwiki"), {
    type: "remote",
    url: "https://mcp.deepwiki.com/mcp",
  })
})
