# my-opencode-plugins

面向 OpenCode（V2）的两个插件包：**Context7** 与 **DeepWiki**。移植自 [minimax-code-plugins](https://github.com/fangfuzha/minimax-code-plugins) 中同名插件，每个插件各提供 1 个 MCP 服务与 1 个引导 Agent 使用该 MCP 的 Skill。

| 插件 | 包名 | MCP | Skill | 作用 |
|---|---|---|---|---|
| [Context7](plugins/context7) | `opencode-context7-plugin` | `https://mcp.context7.com/mcp/oauth`（remote，需 OAuth 登录） | `context7` | 查库/框架的当前版本文档、升级指南与源码 |
| [DeepWiki](plugins/deepwiki) | `opencode-deepwiki-plugin` | `https://mcp.deepwiki.com/mcp`（remote，基础工具无需凭据） | `deepwiki` | 读公开 GitHub 仓库的 Wiki 结构与内容，并对其提问 |

插件通过 OpenCode V2 插件 API 注册：

- `ctx.mcp.transform(...)` 添加名为 `context7` / `deepwiki` 的远程 MCP 服务；
- `ctx.skill.transform(...)` 添加同名的嵌入式 Skill（正文来自插件包内的 `skills/<id>/SKILL.md`，同目录 `references/` 作为按需读取的补充文档）。

插件不修改全局配置、不需要构建步骤、不携带任何凭据。

## 要求

- OpenCode V2（已在 2.6.7 上验证）。

## 安装

### 方式一：本地插件目录（仓库内直接使用）

在项目或全局 `opencode.jsonc` 的 `plugins` 中填入插件目录（相对路径从该配置文件所在目录解析）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    "./plugins/context7",
    "./plugins/deepwiki"
  ]
}
```

如果配置文件不在仓库根目录，请改用绝对路径，例如：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    "D:/Desktop/my-opencode-plugins/plugins/context7",
    "D:/Desktop/my-opencode-plugins/plugins/deepwiki"
  ]
}
```

也可以把插件目录复制到 OpenCode 的自动发现目录（全局 `~/.config/opencode/plugins/`，或项目 `.opencode/plugins/`）：

```text
~/.config/opencode/plugins/context7/
~/.config/opencode/plugins/deepwiki/
```

### 方式二：从 npm 安装

`plugins/context7` 与 `plugins/deepwiki` 已各自作为独立 npm 包发布：

```sh
opencode plugin add opencode-context7-plugin
opencode plugin add opencode-deepwiki-plugin
```

或在 `plugins` 数组里写包名。

配置保存后 OpenCode 会自动重载插件、MCP 与 Skill，无需重启；若未生效，可运行 `opencode service restart` 重启后台服务。

## 验证

```sh
opencode mcp list        # 应出现 context7（未登录时 needs authentication）与 deepwiki
opencode plugin list     # 应出现 context7 与 deepwiki 插件
```

- 如果后台服务刚启动，插件可能仍在加载，稍等几秒后再运行一次 `opencode mcp list`。
- **Context7**：首次使用前在 OpenCode 里运行 `/mcps`，选择 `context7` 并在浏览器完成登录（或在终端运行 `opencode mcp auth context7`）。
- **DeepWiki**：基础工具无需登录，配置后即可连接。
- 会话中应能看到 `context7` / `deepwiki` Skill，以及 `context7_*` / `deepwiki_*` MCP 工具（默认 Code Mode 下为 `tools.context7.*` / `tools.deepwiki.*`）。

## 目录结构

```text
.github/
  workflows/
    publish.yml                   # GitHub Actions：npm Trusted Publishing（OIDC）
AGENTS.md                         # 开发与发布指引
plugins/
  context7/
    package.json
    index.js                      # OpenCode V2 插件入口：注册 MCP + Skill
    skills/context7/
      SKILL.md                    # Skill 正文（精简版，指向 references）
      references/
        experimental-tools.md     # 实验性工具与源码查询参数
        authentication.md         # OAuth 登录、重登与排障
    README.md, LICENSE, icon*.png
  deepwiki/
    package.json
    index.js
    skills/deepwiki/SKILL.md
    README.md, LICENSE, icon*.png
scripts/
  validate.mjs                    # 校验插件包与 Skill 结构
tests/
  plugins.test.mjs                # 用 mock ctx 验证 MCP 与 Skill 注册结果
```

## 本地开发与校验

```sh
npm install
npm run validate
npm test
```

## 发布到 npm（GitHub Actions 无密码发布）

发布使用 npm 的 [Trusted Publishing](https://docs.npmjs.com/trusted-publishers)（OIDC），不需要在 GitHub 里保存 `NPM_TOKEN`。工作流文件为 `.github/workflows/publish.yml`。

### 当前状态（已完成）

两个包已发布到 npm，且已配置 Trusted Publisher（`publish.yml`，权限包含 `publish` 与 `stage publish`）：

- `opencode-context7-plugin`：`1.0.0`（本地首次发布）、`1.0.1`（GitHub Actions OIDC 发布，含 provenance）
- `opencode-deepwiki-plugin`：`1.0.0`（本地首次发布）、`1.0.1`（GitHub Actions OIDC 发布，含 provenance）

首次发布新包时 npm 会先创建一个 `0.0.0-stage` 占位版本，真正的版本会在几分钟后出现并成为 `latest`。这是 npm 的正常处理流程，不要重复发布，也不要 unpublish `0.0.0-stage`。

### 首次发布（仅新增包时需要）

Trusted Publishing 只能绑定到已经存在于 npm 上的包，所以全新包名需要先在本地手动发布一次（交互终端中完成 2FA）：

```sh
npm login
cd plugins/context7
npm publish --access public
cd ../deepwiki
npm publish --access public
```

### Trusted Publisher 配置（当前两个包已配置）

在 npmjs.com 包的 **Settings → Trusted publishing → GitHub Actions** 中配置：

| 字段 | 值 |
|---|---|
| Organization or user | `fangfuzha` |
| Repository | `my-opencode-plugins` |
| Workflow filename | `publish.yml` |
| Environment name | 留空 |

**Allowed actions** 需要允许 `npm publish`（2026-09-03 之后新建的配置默认只允许 `npm stage publish`，不勾选 `npm publish` 时工作流会被拒绝）。

也可以用 `npm trust` 命令完成同样的配置（需要 npm 11.15+、账号开启 2FA，且包已存在于 npm）：

```sh
npm trust github opencode-context7-plugin --repo fangfuzha/my-opencode-plugins --file publish.yml --allow-publish
npm trust github opencode-deepwiki-plugin --repo fangfuzha/my-opencode-plugins --file publish.yml --allow-publish
```

配置完成后要在 2 天内完成第一次成功发布，否则配置会过期，需要删除后重新创建。可用 `npm trust list <包名>` 检查当前配置。

### 后续发布

在对应插件目录提升版本号，提交并推送，然后推送与版本一致的 tag：

```sh
cd plugins/context7
npm version patch --no-git-tag-version
cd ../..
git add plugins/context7/package.json
git commit -m "chore(context7): release v1.0.1"
git tag context7-v1.0.1
git push origin main context7-v1.0.1
```

也可以在 GitHub Actions 页面手动运行 `Publish plugin` 工作流并选择 `context7` / `deepwiki`。

DeepWiki 同理，把路径换成 `plugins/deepwiki`、tag 换成 `deepwiki-vX.Y.Z`。工作流会校验 tag 与对应 `package.json` 版本一致，运行 `npm run validate` 和 `npm test`，然后只发布该插件。`package.json` 中的 `repository.url` 必须与 GitHub 仓库一致。

## 许可

MIT，见 [LICENSE](LICENSE)。
