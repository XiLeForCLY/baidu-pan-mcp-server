# MCP Server 开发指南

本文档介绍如何从零开发一个百度网盘 MCP Server。

## MCP 协议基础

### 什么是 MCP？

Model Context Protocol (MCP) 是一个开放协议，让 AI 应用能连接外部工具。核心概念：

- **Host**：AI 应用（Claude Code、Codex 等）
- **Server**：提供工具的服务（本项目）
- **Transport**：通信方式（stdio、HTTP、SSE）

### 通信格式

MCP 使用 JSON-RPC 2.0 协议：

```json
// 请求
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "list_files",
    "arguments": { "dir": "/" }
  }
}

// 响应
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      { "type": "text", "text": "..." }
    ]
  }
}
```

## 开发步骤

### 1. 初始化项目

```bash
mkdir baidu-pan-mcp-server
cd baidu-pan-mcp-server
npm init -y
npm install @modelcontextprotocol/sdk zod
npm install -D typescript @types/node
```

### 2. 实现 Server

核心代码参考 `src/index.ts`：

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new McpServer({
  name: "baidu-pan",
  version: "1.0.0",
});

// 注册工具
server.tool("list_files", { dir: z.string().optional() }, async (args) => {
  const files = await baiduPanApi.listFiles(args.dir || "/");
  return { content: [{ type: "text", text: JSON.stringify(files) }] };
});

// 启动
const transport = new StdioServerTransport();
await server.connect(transport);
```

### 3. 实现 API 客户端

封装百度网盘 API 调用，参考 `src/baidu-pan-api.ts`。

### 4. 构建和测试

```bash
# 构建
npm run build

# 测试
npx @modelcontextprotocol/inspector node dist/index.js
```

## Tool 定义最佳实践

### 命名规范

- 使用 `snake_case` 命名
- 名称应清晰描述操作
- 示例：`list_files`、`create_folder`、`search_files`

### 参数设计

- 使用 `zod` 定义参数 schema
- 必填参数用 `.string()`，可选用 `.optional()`
- 提供合理的默认值

### 返回格式

- 成功：返回 `{ content: [{ type: "text", text: "..." }] }`
- 错误：返回 `{ content: [{ type: "text", text: "错误描述" }], isError: true }`

## 错误处理

```typescript
async function safeApiCall<T>(fn: () => Promise<T>): Promise<McpResponse> {
  try {
    const result = await fn();
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  } catch (error) {
    if (error.errno === 3) {
      return {
        content: [{ type: "text", text: "❌ Access Token 已过期，请重新授权" }],
        isError: true,
      };
    }
    return {
      content: [{ type: "text", text: `❌ API 错误: ${error.message}` }],
      isError: true,
    };
  }
}
```

## Transport 选择

| Transport | 适用场景 | 说明 |
|-----------|---------|------|
| **stdio** | 本地使用（推荐） | 最简单，Host 直接启动进程 |
| **Streamable HTTP** | 远程服务 | 需要独立部署 |
| **SSE** | 远程服务（旧版） | 兼容旧客户端 |

本地使用推荐 stdio，无需额外网络配置。

## 测试 MCP Server

```bash
# 使用官方 Inspector 调试
npx @modelcontextprotocol/inspector node dist/index.js

# 在 Claude Code 中测试
claude mcp add --transport stdio baidu-pan -- node dist/index.js
# 然后在会话中使用：列出网盘根目录
```
