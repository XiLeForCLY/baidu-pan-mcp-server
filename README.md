<div align="center">

# 🔧 百度网盘 MCP Server

**基于百度网盘开放 API 的 Model Context Protocol 服务器实现**

让 Claude Code、OpenAI Codex 等 AI 助手直接操作百度网盘

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![MCP](https://img.shields.io/badge/MCP-Compatible-blue.svg)](https://modelcontextprotocol.io)

</div>

---

## 📖 项目简介

本项目提供百度网盘 [MCP Server](https://modelcontextprotocol.io) 的完整开发指南和参考实现，让 AI 编程助手（Claude Code、OpenAI Codex、Cursor 等）能够直接操作百度网盘中的文件。

### 功能概览

| 功能 | 说明 | 状态 |
|------|------|------|
| 📁 文件列表 | 获取目录下文件和文件夹 | ✅ |
| 📤 文件上传 | 上传本地文件到网盘 | ✅ |
| 📥 文件下载 | 从网盘下载文件 | ✅ |
| 🗑️ 文件删除 | 删除网盘中的文件 | ✅ |
| 📂 创建文件夹 | 在网盘中创建新文件夹 | ✅ |
| ✏️ 重命名 | 重命名文件或文件夹 | ✅ |
| 📋 移动/复制 | 移动或复制文件 | ✅ |
| 🔍 文件搜索 | 搜索网盘中的文件 | ✅ |
| 🔗 分享管理 | 创建和管理分享链接 | ✅ |
| 👤 用户信息 | 获取网盘用户信息和配额 | ✅ |

## 🚀 快速开始

### 前置条件

1. **百度开放平台应用** — [openapi.baidu.com](https://openapi.baidu.com) 创建应用
2. **Node.js 18+** — 运行环境
3. **AI 编程助手** — Claude Code 或 OpenAI Codex

### 第一步：创建百度开放平台应用

详细步骤请参考 [OAuth 授权指南](docs/oauth-guide.md)。

### 第二步：安装

```bash
# 克隆仓库
git clone https://github.com/XiLeForCLY/baidu-pan-mcp-server.git
cd baidu-pan-mcp-server

# 安装依赖
npm install

# 构建
npm run build
```

### 第三步：配置

```bash
# 设置环境变量
export BAIDU_APP_KEY=your_app_key
export BAIDU_SECRET_KEY=your_secret_key
export BAIDU_ACCESS_TOKEN=your_access_token
```

### 第四步：注册到 AI 助手

**Claude Code：**
```bash
claude mcp add --transport stdio baidu-pan -- node /path/to/baidu-pan-mcp-server/dist/index.js
```

**OpenAI Codex** (`~/.codex/mcp_servers.json`)：
```json
{
  "mcpServers": {
    "baidu-pan": {
      "command": "node",
      "args": ["/path/to/baidu-pan-mcp-server/dist/index.js"],
      "env": {
        "BAIDU_APP_KEY": "your_app_key",
        "BAIDU_SECRET_KEY": "your_secret_key",
        "BAIDU_ACCESS_TOKEN": "your_access_token"
      }
    }
  }
}
```

## 📐 架构设计

```
┌─────────────────┐     MCP (stdio)     ┌──────────────────┐
│   AI 助手        │◄───────────────────►│  MCP Server      │
│ Claude Code /   │     JSON-RPC 2.0    │  (本项目)         │
│ Codex           │                     │                  │
└─────────────────┘                     └────────┬─────────┘
                                                 │
                                                 │ REST API
                                                 ▼
                                        ┌──────────────────┐
                                        │  百度网盘开放 API  │
                                        │ pan.baidu.com    │
                                        └──────────────────┘
```

## 🛠️ MCP Tools 列表

| Tool 名称 | 功能 | 参数 |
|-----------|------|------|
| `list_files` | 列出目录文件 | `dir`, `page`, `num` |
| `get_file_info` | 获取文件元信息 | `fsids` |
| `search_files` | 搜索文件 | `key`, `dir`, `page` |
| `download_file` | 获取下载链接 | `fsid` |
| `create_folder` | 创建文件夹 | `path` |
| `delete_files` | 删除文件 | `file_list` |
| `rename_file` | 重命名 | `path`, `newname` |
| `move_files` | 移动文件 | `file_list`, `dest` |
| `copy_files` | 复制文件 | `file_list`, `dest` |
| `get_user_info` | 获取用户信息 | 无 |
| `get_quota` | 获取配额信息 | 无 |
| `create_share` | 创建分享链接 | `surl`, `password` |
| `upload_file` | 上传文件 | `local_path`, `remote_path` |

## 📚 文档

| 文档 | 内容 |
|------|------|
| [API 参考](docs/api-reference.md) | 百度网盘完整 API 文档 |
| [OAuth 授权指南](docs/oauth-guide.md) | OAuth 2.0 授权流程详解 |
| [MCP 开发指南](docs/mcp-dev-guide.md) | 如何开发 MCP Server |

## 🔧 开发

```bash
# 开发模式
npm run dev

# 构建
npm run build

# 运行
npm start

# 测试 MCP 连接
npx @modelcontextprotocol/inspector node dist/index.js
```

## 📄 License

MIT License © 2026
