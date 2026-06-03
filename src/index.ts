#!/usr/bin/env node
/**
 * 百度网盘 MCP Server
 * 让 Claude Code / Codex 等 AI 助手直接操作百度网盘
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { BaiduPanApi } from "./baidu-pan-api.js";

// ===== 初始化 API 客户端 =====

const api = new BaiduPanApi({
  appKey: process.env.BAIDU_APP_KEY || "",
  secretKey: process.env.BAIDU_SECRET_KEY || "",
  accessToken: process.env.BAIDU_ACCESS_TOKEN || "",
});

// ===== 工具函数 =====

function ok(text: string) {
  return { content: [{ type: "text" as const, text }] };
}

function err(msg: string) {
  return { content: [{ type: "text" as const, text: `❌ ${msg}` }], isError: true as const };
}

async function safeCall<T>(fn: () => Promise<T>) {
  try {
    const result = await fn();
    return ok(JSON.stringify(result, null, 2));
  } catch (e: any) {
    if (e?.errno === 3) return err("Access Token 已过期，请重新授权");
    if (e?.errno === 11) return err("请求过于频繁，请稍后重试");
    return err(`API 错误: ${e?.errmsg || e?.message || String(e)}`);
  }
}

// ===== 创建 MCP Server =====

const server = new McpServer({
  name: "baidu-pan",
  version: "1.0.0",
});

// ===== 注册 Tools =====

server.tool(
  "list_files",
  "列出百度网盘指定目录下的文件和文件夹",
  {
    dir: z.string().optional().describe("目录路径，默认为根目录 /"),
    order: z.enum(["time", "name", "size"]).optional().describe("排序方式"),
    desc: z.boolean().optional().describe("是否降序"),
    limit: z.number().optional().describe("返回数量，默认 100"),
  },
  async (args) => {
    return safeCall(() =>
      api.listFiles(args.dir || "/", {
        order: args.order,
        desc: args.desc ? 1 : 0,
        limit: args.limit,
      })
    );
  }
);

server.tool(
  "search_files",
  "在百度网盘中搜索文件",
  {
    key: z.string().describe("搜索关键词"),
    dir: z.string().optional().describe("限定搜索目录"),
    page: z.number().optional().describe("页码"),
    num: z.number().optional().describe("每页数量"),
  },
  async (args) => {
    return safeCall(() => api.searchFiles(args.key, args.dir, args.page, args.num));
  }
);

server.tool(
  "get_file_info",
  "获取指定文件的详细元信息，包括下载链接",
  {
    fsids: z.array(z.number()).describe("文件 fs_id 数组"),
  },
  async (args) => {
    return safeCall(() => api.getFileInfo(args.fsids));
  }
);

server.tool(
  "create_folder",
  "在百度网盘中创建新文件夹",
  {
    path: z.string().describe("文件夹完整路径，如 /新建文件夹"),
  },
  async (args) => {
    return safeCall(() => api.createFolder(args.path));
  }
);

server.tool(
  "rename_file",
  "重命名百度网盘中的文件或文件夹",
  {
    path: z.string().describe("文件当前完整路径"),
    newname: z.string().describe("新名称"),
  },
  async (args) => {
    return safeCall(() => api.rename(args.path, args.newname));
  }
);

server.tool(
  "move_files",
  "移动百度网盘中的文件到新目录",
  {
    files: z
      .array(
        z.object({
          path: z.string().describe("文件当前路径"),
          dest: z.string().describe("目标目录路径"),
        })
      )
      .describe("要移动的文件列表"),
  },
  async (args) => {
    return safeCall(() => api.move(args.files));
  }
);

server.tool(
  "copy_files",
  "复制百度网盘中的文件到新目录",
  {
    files: z
      .array(
        z.object({
          path: z.string().describe("文件当前路径"),
          dest: z.string().describe("目标目录路径"),
        })
      )
      .describe("要复制的文件列表"),
  },
  async (args) => {
    return safeCall(() => api.copy(args.files));
  }
);

server.tool(
  "delete_files",
  "删除百度网盘中的文件或文件夹",
  {
    paths: z.array(z.string()).describe("要删除的文件路径列表"),
  },
  async (args) => {
    return safeCall(() =>
      api.delete(args.paths.map((p) => ({ path: p })))
    );
  }
);

server.tool(
  "get_user_info",
  "获取当前百度网盘用户信息",
  {},
  async () => {
    return safeCall(() => api.getUserInfo());
  }
);

server.tool(
  "get_quota",
  "获取百度网盘存储配额（已用/总量）",
  {},
  async () => {
    return safeCall(() => api.getQuota());
  }
);

server.tool(
  "create_share",
  "创建百度网盘文件分享链接",
  {
    fsids: z.array(z.number()).describe("要分享的文件 fs_id 列表"),
    password: z.string().optional().describe("提取码（4位，留空则公开分享）"),
    period: z.number().optional().describe("有效期天数：0=永久，1=1天，7=7天，30=30天"),
  },
  async (args) => {
    return safeCall(() =>
      api.createShare(args.fsids, {
        password: args.password,
        period: args.period,
      })
    );
  }
);

server.tool(
  "download_file",
  "获取百度网盘文件的下载链接",
  {
    fsid: z.number().describe("文件的 fs_id"),
  },
  async (args) => {
    return safeCall(async () => {
      const result = await api.getFileInfo([args.fsid], true);
      return result;
    });
  }
);

// ===== 启动 Server =====

async function main() {
  if (!api) {
    console.error("❌ 请设置环境变量 BAIDU_APP_KEY, BAIDU_SECRET_KEY, BAIDU_ACCESS_TOKEN");
    process.exit(1);
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("✅ 百度网盘 MCP Server 已启动 (stdio)");
}

main().catch((e) => {
  console.error("启动失败:", e);
  process.exit(1);
});
