# Context7（OpenCode 插件）

通过 Context7 查询库与框架的**当前版本**文档、升级指南和源码，让回答基于官方文档而不是记忆或搜索结果。

本插件是 [minimax-code-plugins](https://github.com/fangfuzha/minimax-code-plugins) 中 Context7 插件的 OpenCode V2 移植版：一个插件同时提供 1 个 MCP 服务与 1 个 Skill。

## 包含的能力

- `context7` MCP 服务（`https://mcp.context7.com/mcp/oauth`，remote / Streamable HTTP，需 OAuth 登录）
  - 基础工具：`resolve-library-id`、`query-docs`
  - 升级工具：`get-upgrade-guide`
  - 实验性源码工具：`grep-code`、`glob-code`、`read-code`、`find-symbol`
  - 反馈工具：`submit-docs-feedback`
- `context7` Skill：解析 → 查询 → 升级指南 → 源码定位 → 作答的完整流程；主文件保持精简，实验性工具与认证的详细说明拆到 `skills/context7/references/experimental-tools.md` 与 `skills/context7/references/authentication.md`。

在 OpenCode 中，工具名会被规范化：直接工具列表中是 `context7_resolve_library_id`、`context7_query_docs` 等；默认 Code Mode 下位于 `tools.context7.*`（如 `tools.context7.resolve_library_id(...)`）。

## 安装

### 本地插件目录

在 `opencode.jsonc` 的 `plugins` 中指向本目录（相对路径从该配置文件所在目录解析）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./plugins/context7"]
}
```

或使用绝对路径，例如：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["D:/Desktop/my-opencode-plugins/plugins/context7"]
}
```

也可以把整个 `context7` 目录复制到自动发现目录：全局 `~/.config/opencode/plugins/context7/` 或项目 `.opencode/plugins/context7/`。

### 发布到 npm 后

```sh
opencode plugin add opencode-context7-plugin
```

或在 `plugins` 数组中写 `"opencode-context7-plugin"`。

配置保存后 OpenCode 会自动重载，无需重启；若未生效，可运行 `opencode service restart` 重启后台服务。

## 验证

```sh
opencode mcp list      # 应出现 context7，未登录时为 needs authentication
opencode plugin list   # 应出现 context7 插件
```

在会话中应能看到 `context7` Skill 与 `context7_*`（或 Code Mode 下 `tools.context7.*`）MCP 工具。

## 认证

端点 `https://mcp.context7.com/mcp/oauth` 走 OAuth 2.1 授权码 + PKCE 流程，插件不含任何凭据，也不会要求用户在对话里粘贴 token。

1. 在 OpenCode 里运行 `/mcps`，找到 `context7` 条目并启动授权；
2. 在浏览器中登录 Context7；
3. 重新连接服务后重试调用。

也可以在终端运行 `opencode mcp auth context7` 完成同一流程。不要在 shell 工具里直接运行交互式 `opencode mcp auth`（授权链接可能被隐藏）。需要切换账号或重新授权时，先运行 `opencode mcp logout context7` 清除已存凭据，再重新登录。

## 实验性工具

源码类实验性工具（`grep-code`、`glob-code`、`read-code`、`find-symbol`）是否下发由 Context7 服务端决定：已登录的客户端可在 Context7 Dashboard 的 Settings → MCP Tools 中逐个开启；也可以让插件在 URL 后加 `?experimental=1` 一次性开启：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    {
      "package": "./plugins/context7",
      "options": { "experimental": true }
    }
  ]
}
```

开启后保存配置并按需重新登录/重连。工具不可见时，插件仍可用基础工具与 `get-upgrade-guide`，Skill 会如实说明。

## 数据与网络

- `mcp.context7.com` — Context7 MCP 服务端，查询只发送库标识与问题文本；
- Context7 授权服务器（OAuth 发现）— 用于登录与令牌刷新；
- 本插件无遥测、无分析、不携带凭据，也不写入任何配置文件。

## 许可

MIT，见 [LICENSE](LICENSE)。
