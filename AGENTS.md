# AGENTS.md

本文件指导在本仓库中进行后续开发、校验与发布。修改插件或发布流程前请先读完本文。

## 项目概览

这是面向 **OpenCode V2** 的插件仓库，包含两个相互独立的插件：

| 目录 | npm 包名 | 注册的 MCP | 注册的 Skill |
|---|---|---|---|
| `plugins/context7` | `opencode-context7-plugin` | `context7` → `https://mcp.context7.com/mcp/oauth` | `context7` |
| `plugins/deepwiki` | `opencode-deepwiki-plugin` | `deepwiki` → `https://mcp.deepwiki.com/mcp` | `deepwiki` |

- 每个插件 = 1 个 MCP 服务 + 1 个引导 Agent 使用该 MCP 的 Skill。
- 根目录 `package.json` 是 `private: true` 的开发壳，只提供校验/测试脚本，**不发布**，也不注册为插件。
- 两个子目录各自是独立 npm 包，独立版本、独立发布、独立安装。
- 项目无构建步骤、无运行时依赖打包；插件目录依赖宿主提供的 `@opencode/plugin` 与 `effect`。

## 目录结构

```text
.github/workflows/publish.yml     # npm Trusted Publishing（OIDC）发布工作流
AGENTS.md                         # 本文件
plugins/
  context7/
    package.json                  # 独立 npm 包
    index.js                      # OpenCode V2 插件入口：注册 MCP + Skill
    skills/context7/
      SKILL.md                    # Skill 正文（精简版，指向 references）
      references/
        experimental-tools.md     # 实验性工具、源码查询参数、可见性配置
        authentication.md         # OAuth 登录与排障
    README.md, LICENSE, icon*.png
  deepwiki/
    package.json
    index.js
    skills/deepwiki/SKILL.md
    README.md, LICENSE, icon*.png
scripts/validate.mjs              # 结构与约定校验（59 项）
tests/plugins.test.mjs            # 用 mock ctx 测试 MCP 与 Skill 注册
README.md                         # 用户向安装/验证/发布说明
```

## 开发约定

### 插件入口（`plugins/<name>/index.js`）

- 使用 ESM，导入 `Plugin` 与 `Skill` 自 `@opencode/plugin`：
  `import { Plugin, Skill } from "@opencode/plugin"`。
- 默认导出 `Plugin.define({ id, async setup(ctx) { ... } })`，`id` 与插件目录名/服务名保持一致。
- 注册 MCP：

  ```js
  await ctx.mcp.transform((editor) => {
    editor.set(SERVER_NAME, { type: "remote", url })
  })
  ```

- 注册 Skill：

  ```js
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
  ```

  - `path` 必须是 `SKILL.md` 的绝对路径；
  - `content` 必须是去掉 YAML frontmatter 后的 Markdown 正文；
  - `description` 来自 frontmatter，`autoinvoke: true`。
- 在模块加载时读取 `SKILL.md`：

  ```js
  const SKILL_PATH = fileURLToPath(new URL("./skills/<id>/SKILL.md", import.meta.url))
  const skill = parseSkillFile(readFileSync(SKILL_PATH, "utf8"))
  ```

- 不要用名为 `URL` 的常量遮蔽全局 `URL` 构造函数（DeepWiki 曾因此出过 bug，统一使用 `SERVER_URL` 之类的名字）。
- `parseSkillFile` 只支持简单的单行 `key: value` frontmatter；`description` 必须保持单行，外层单/双引号会被去掉。不要把 frontmatter 改成多行 YAML 块。
- Context7 支持 `ctx.options.experimental === true`，此时 URL 变为
  `https://mcp.context7.com/mcp/oauth?experimental=1`；DeepWiki 忽略未知 options。

### Skill 与 references

- 主 `SKILL.md` 保持精简：何时必须使用、工具清单摘要、工作流、质量规则、适用范围。
- 详细内容拆到 `skills/<id>/references/*.md`，主 `SKILL.md` 必须用相对路径明确指向它们（例如 `` `references/authentication.md` ``）。
- 支持文件通过 `package.json` 的 `"files": ["index.js", "skills", ...]` 一并进入 npm 包；新增 reference 文件不需要改 `files`，但要确认它实际存在并被主 `SKILL.md` 引用。
- 所有 Skill 文案使用 OpenCode 表述，不得残留 `MiniMax Code` 字样（校验脚本会检查）。
- Context7 的 `references/authentication.md` 必须保持 OpenCode 操作方式：`/mcps`、`opencode mcp auth context7`、`opencode mcp logout context7`；不要让用户粘贴 token，不要在 shell 里运行交互式 `opencode mcp auth`，401 时不要回退到 WebSearch/WebFetch。
- 修改 Skill 文案时同步检查 `README.md`、插件 README 与校验脚本中的期望标记。

### 修改后必须同步的位置

- 新增/改名插件：更新 `scripts/validate.mjs` 的 `plugins` 数组、`tests/plugins.test.mjs` 的 `plugins` 数组、根 `README.md` 的表格/目录树/发布说明。
- 新增 Skill reference：更新校验脚本的 `references` 列表、测试里的 `references` 列表、相关 README 的目录说明。
- 改变版本、包名或发布方式：更新插件 `package.json`、根 `README.md` 与 `.github/workflows/publish.yml`。

## 本地校验

```sh
npm install
npm run validate
npm test
```

- `npm run validate`：检查两个插件目录、package.json、入口、Skill frontmatter、references 与 README 约定。
- `npm test`：使用 mock `ctx` 验证 MCP 配置、Skill id/name/autoinvoke/path/description/content、reference 指向以及 Context7 的 `experimental` 选项。

### 真实 OpenCode 验证（建议）

- 不要修改用户全局配置，也不要停止/干扰用户已有的 OpenCode 服务。
- 用隔离的 `XDG_CONFIG_HOME`、`XDG_DATA_HOME`、`XDG_CACHE_HOME`、`XDG_STATE_HOME` 临时目录启动 `opencode serve`，配置里的 `plugins` 指向两个插件目录的绝对路径。
- 检查 `/api/plugin`、`/api/mcp`、`/api/skill`：
  - 两个插件应处于 active；
  - `deepwiki` 应为 `connected`；
  - `context7` 未登录时为 `needs_auth`（401 属预期）；
  - Skill 的 `id`、`name`、`autoinvoke`、`path` 与正文应正确。
- 插件加载是异步的；第一次请求可能早于插件加载完成，等待几秒或重试即可，不要误判为失败。
- 测试结束后停止自己启动的临时服务，清理临时目录；不要删除用户数据。

## 发布

### 当前状态

- 两个包的初版 `1.0.0` 已发布到 npm：
  - `opencode-context7-plugin@1.0.0`（9 个文件，含 `skills/context7/references/`）
  - `opencode-deepwiki-plugin@1.0.0`（7 个文件）
- `1.0.1` 已通过 `.github/workflows/publish.yml` 的 Trusted Publishing（OIDC）发布，并带有 SLSA provenance：
  - `opencode-context7-plugin@1.0.1`
  - `opencode-deepwiki-plugin@1.0.1`
- 两个包的 Trusted Publisher 已配置：GitHub Actions、仓库 `fangfuzha/my-opencode-plugins`、workflow `publish.yml`，权限为 `publish, stage publish`。
- 后续版本通过 `.github/workflows/publish.yml` + npm Trusted Publishing（OIDC）发布，不需要 `NPM_TOKEN`。
- 首次发布新包时 registry 会生成 `0.0.0-stage` 占位版本（`stub: true`），真正的 `1.0.0` 异步处理完成后才出现并成为 `latest`；看到占位版本时等待几分钟并用 `npm view <pkg> versions --json` 复查，不要重复发布，也不要 unpublish 该占位版本。

### 关键限制

- **首次发布必须手动完成**：npm Trusted Publisher 只能绑定到已经存在于 registry 上的包。
- 发布要求 npm 账号 2FA；非交互 shell 中 `npm publish` 可能直接以 `EOTP` 失败。需要在本地交互终端完成浏览器授权，或提供 `--otp=<code>`。
- **不要在仓库根目录运行 `npm publish`**（根包是 private）；必须进入 `plugins/context7` 或 `plugins/deepwiki`。
- `package.json` 的 `repository.url` 必须与 GitHub 仓库 `https://github.com/fangfuzha/my-opencode-plugins.git` 一致；Trusted Publishing 与 provenance 会校验它。
- 新包首次 `npm publish` 可能返回 202 并只显示 `0.0.0-stage`，同时提示 `Your package is being processed and may take a few minutes to become available`；这是正常现象，等待处理完成后再验证。

### Trusted Publisher 配置

当前两个包均已配置完成，可用以下命令复查：

```sh
npm trust list opencode-context7-plugin
npm trust list opencode-deepwiki-plugin
```

如需重新配置或为新增包配置，可在 npmjs.com 两个包的 **Settings → Trusted publishing → GitHub Actions** 中填写：

| 字段 | 值 |
|---|---|
| Organization or user | `fangfuzha` |
| Repository | `my-opencode-plugins` |
| Workflow filename | `publish.yml` |
| Environment name | 留空 |

- **Allowed actions 必须允许 `npm publish`**：2026-09-03 之后新建的配置默认只允许 `npm stage publish`，不勾选 `npm publish` 时工作流会被拒绝。
- 也可用 CLI（npm 11.15+、账号已开 2FA、包已存在）：

  ```sh
  npm trust github opencode-context7-plugin --repo fangfuzha/my-opencode-plugins --file publish.yml --allow-publish
  npm trust github opencode-deepwiki-plugin --repo fangfuzha/my-opencode-plugins --file publish.yml --allow-publish
  ```

- 新建的 Trusted Publisher 配置必须在 **2 天**内完成第一次成功发布，否则会过期，需要删除后重建。
- 验证成功后，建议在包设置 → Publishing access 选择 **Require two-factor authentication and disallow tokens**。

### 发布工作流

`.github/workflows/publish.yml`：

- 触发：推送 `context7-v*` 或 `deepwiki-v*` tag，或在 Actions 页面手动运行 `Publish plugin` 并选择插件。
- 权限：`contents: read` + `id-token: write`。
- 环境：`ubuntu-latest`、Node 24、`actions/setup-node@v6`、`package-manager-cache: false`。
- 步骤：`npm ci` → `npm run validate` → `npm test` → 根据 tag/输入解析插件并校验 tag 与 `package.json` 版本一致 → 进入对应插件目录 `npm publish --access public`（由 npm CLI 自动走 OIDC，不配置 `NODE_AUTH_TOKEN`）。
- 修改工作流文件名会破坏 npm 上的 Trusted Publisher 绑定，非必要不要改名；如果改名，要同步更新 npm 设置与 README。

### 发布新版本步骤

```sh
cd plugins/context7
npm version patch --no-git-tag-version
cd ../..
git add plugins/context7/package.json
git commit -m "chore(context7): release v1.0.1"
git tag context7-v1.0.1
git push origin main context7-v1.0.1
```

DeepWiki 同理：路径改为 `plugins/deepwiki`，tag 改为 `deepwiki-vX.Y.Z`。tag 必须与对应 `package.json` 的 `version` 完全一致，否则工作流会在发布前失败。

### 新增插件

1. 创建 `plugins/<name>/`：`package.json`（`name: opencode-<name>-plugin`、`type: module`、`exports: {".": "./index.js"}`、`files`、`repository.directory`、`@opencode/plugin` 依赖）、`index.js`、`skills/<name>/SKILL.md`（及按需的 `references/`）、`README.md`、`LICENSE`、图标。
2. 更新 `scripts/validate.mjs` 与 `tests/plugins.test.mjs`。
3. 更新根 `README.md` 的插件表、目录树与发布说明。
4. 更新 `.github/workflows/publish.yml` 的 tag 规则与手动输入选项。
5. 运行 `npm run validate && npm test`。
6. 首次在交互终端手动 `npm publish --access public`；新包会先生成 `0.0.0-stage` 占位版本，等待几分钟确认目标版本成为 `latest`。
7. 配置 Trusted Publisher：`npm trust github <pkg> --repo fangfuzha/my-opencode-plugins --file publish.yml --allow-publish -y`（或 npmjs.com 页面，workflow 填 `publish.yml`，允许 `npm publish`）。
8. 后续通过 tag 触发工作流发布。

## 安全与边界

- 插件不携带任何凭据、不落盘用户数据、不做遥测；Context7 使用 OpenCode 内置 OAuth，DeepWiki 基础工具无需凭据。
- 不要要求用户在对话中粘贴 token、API key 或 OTP；不要在仓库中提交 `.npmrc`、`.env`、token 或任何密钥。
- 不要在测试中修改用户全局 `opencode.jsonc`、删除用户数据或终止用户已有的 OpenCode 进程。
- 遇到 Context7 401 时让用户完成登录并重试，不要让 Agent 回退到 WebSearch/WebFetch。
- 未经用户明确要求，不要执行 `git commit` / `git push` / `npm publish`；发布与推送属于显式操作，一次只做用户要求的那一步。
