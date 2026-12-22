# DeepWiki（OpenCode 插件）

通过 DeepWiki 阅读公开 GitHub 仓库的结构化文档与问答，快速建立陌生代码库的地图。

本插件是 [minimax-code-plugins](https://github.com/fangfuzha/minimax-code-plugins) 中 DeepWiki 插件的 OpenCode V2 移植版：一个插件同时提供 1 个 MCP 服务与 1 个 Skill。

## 包含的能力

- `deepwiki` MCP 服务（`https://mcp.deepwiki.com/mcp`，remote / Streamable HTTP，基础工具无需凭据）
  - `read_wiki_structure`：列出仓库的 Wiki 主题目录
  - `read_wiki_contents`：读取指定主题的完整文档
  - `ask_wiki_question`：基于该仓库的 Wiki 直接提问
- `deepwiki` Skill：先读结构、再读内容或提问、结论要能对应到具体主题的工作流。

在 OpenCode 中，工具名会被规范化：直接工具列表中是 `deepwiki_read_wiki_structure`、`deepwiki_read_wiki_contents`、`deepwiki_ask_wiki_question`；默认 Code Mode 下位于 `tools.deepwiki.*`（如 `tools.deepwiki.read_wiki_structure(...)`）。

## 安装

### 本地插件目录

在 `opencode.jsonc` 的 `plugins` 中指向本目录（相对路径从该配置文件所在目录解析）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./plugins/deepwiki"]
}
```

或使用绝对路径，例如：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["D:/Desktop/my-opencode-plugins/plugins/deepwiki"]
}
```

也可以把整个 `deepwiki` 目录复制到自动发现目录：全局 `~/.config/opencode/plugins/deepwiki/` 或项目 `.opencode/plugins/deepwiki/`。

### 发布到 npm 后

```sh
opencode plugin add opencode-deepwiki-plugin
```

或在 `plugins` 数组中写 `"opencode-deepwiki-plugin"`。

配置保存后 OpenCode 会自动重载，无需重启；若未生效，可运行 `opencode service restart` 重启后台服务。

## 验证

```sh
opencode mcp list      # 应出现 deepwiki（connected）
opencode plugin list   # 应出现 deepwiki 插件
```

在会话中应能看到 `deepwiki` Skill 与 `deepwiki_*`（或 Code Mode 下 `tools.deepwiki.*`）MCP 工具。

## 典型提问

```text
React 这个仓库的渲染流程是怎么走的？
这个仓库的目录结构和核心模块有哪些？
vite 的插件机制在源码里怎么实现的？
```

预期结果：Agent 先列出 Wiki 主题，再读取或提问，把结论落到具体的架构、模块与文件位置上。

## 登录与私有模式工具

基础工具（`read_wiki_structure`、`read_wiki_contents`、`ask_wiki_question`）无需凭据。DeepWiki 服务端可能根据登录状态额外下发私有模式工具（如 `list_wiki_repos`、`generate_wiki`、`devin_*`）；本插件不强制登录，Skill 默认也只使用上面三个公开仓库工具，除非用户明确要求其他能力。

## 数据与网络

- `mcp.deepwiki.com` — DeepWiki MCP 服务端，查询只发送 `owner/repo` 与问题文本；
- 本插件无遥测、无分析、不携带凭据，也不写入任何配置文件；DeepWiki 只索引公开仓库。

## 许可

MIT，见 [LICENSE](LICENSE)。
