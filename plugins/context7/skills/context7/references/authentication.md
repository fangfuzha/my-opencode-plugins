# Context7 认证

服务端点是 Context7 的 OAuth 保护端点 `https://mcp.context7.com/mcp/oauth`。未登录时第一次调用会返回 `401 Unauthorized`，OpenCode 会走 OAuth 2.1 授权码 + PKCE 流程；插件本身不含任何凭据。

## 登录步骤

1. 请用户在 OpenCode 里运行 `/mcps`，选择 `context7`，在浏览器中完成登录（也可以在终端运行 `opencode mcp auth context7`）。
2. 登录完成后重新连接该服务，然后重试同一个 Context7 调用。
3. 需要切换账号或重新授权时，先在终端运行 `opencode mcp logout context7` 清除已存凭据，再重复第 1 步。

**不要**让用户把 token 粘到对话里；也**不要**自己在 shell 里运行交互式 `opencode mcp auth`，授权链接可能被隐藏。

调用返回 `401` 或授权错误时，先让用户完成登录，再重复同一个 Context7 调用；不要因为认证失败就改用 WebSearch 或 WebFetch。
