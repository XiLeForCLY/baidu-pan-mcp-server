/**
 * 百度网盘 API 客户端
 * 封装所有百度网盘 REST API 调用
 */

const API_BASE = "https://pan.baidu.com";
const OPEN_API_BASE = "https://openapi.baidu.com";

export interface BaiduPanConfig {
  appKey: string;
  secretKey: string;
  accessToken: string;
}

export interface FileInfo {
  fs_id: number;
  path: string;
  filename: string;
  isdir: number;
  size: number;
  md5: string;
  category: number;
  ctime: number;
  mtime: number;
}

export interface ApiResponse<T = any> {
  errno: number;
  errmsg: string;
  request_id: number;
  data?: T;
  list?: T[];
}

export class BaiduPanApi {
  private config: BaiduPanConfig;

  constructor(config: BaiduPanConfig) {
    this.config = config;
  }

  private async request<T>(
    method: "GET" | "POST",
    path: string,
    params: Record<string, string> = {},
    body?: Record<string, any>
  ): Promise<ApiResponse<T>> {
    const url = new URL(path, API_BASE);
    url.searchParams.set("access_token", this.config.accessToken);
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }

    const options: RequestInit = { method };
    if (body) {
      options.headers = { "Content-Type": "application/x-www-form-urlencoded" };
      options.body = new URLSearchParams(
        Object.fromEntries(
          Object.entries(body).map(([k, v]) => [k, String(v)])
        )
      ).toString();
    }

    const resp = await fetch(url.toString(), options);
    return resp.json();
  }

  // ===== 用户信息 =====

  async getUserInfo() {
    return this.request("GET", "/rest/2.0/xpan/nas", { method: "uinfo" });
  }

  async getQuota() {
    return this.request("GET", "/api/quota", {
      checkfree: "1",
      checkexpire: "1",
    });
  }

  // ===== 文件列表 =====

  async listFiles(dir = "/", options: { order?: string; desc?: number; start?: number; limit?: number } = {}) {
    return this.request("GET", "/rest/2.0/xpan/file", {
      method: "list",
      dir,
      order: options.order || "time",
      desc: String(options.desc ?? 1),
      start: String(options.start || 0),
      limit: String(options.limit || 100),
      web: "1",
    });
  }

  // ===== 文件搜索 =====

  async searchFiles(key: string, dir?: string, page?: number, num?: number) {
    const params: Record<string, string> = {
      method: "search",
      key,
      web: "1",
      recursion: "1",
    };
    if (dir) params.dir = dir;
    if (page) params.page = String(page);
    if (num) params.num = String(num);
    return this.request("GET", "/rest/2.0/xpan/file", params);
  }

  // ===== 文件元信息 =====

  async getFileInfo(fsids: number[], dlink = true) {
    return this.request("GET", "/rest/2.0/xpan/multimedia", {
      method: "filemetas",
      fsids: JSON.stringify(fsids),
      dlink: dlink ? "1" : "0",
      thumb: "1",
      extra: "1",
    });
  }

  // ===== 文件操作 =====

  async createFolder(path: string) {
    return this.request("POST", "/rest/2.0/xpan/file", { method: "create" }, {
      path,
      isdir: 1,
      rtype: 2,
    });
  }

  async rename(path: string, newname: string) {
    return this.request(
      "POST",
      "/rest/2.0/xpan/file",
      { method: "filemanager" },
      {
        operate: "rename",
        filelist: JSON.stringify([{ path, newname }]),
      }
    );
  }

  async move(filelist: Array<{ path: string; dest: string; newname?: string }>) {
    return this.request(
      "POST",
      "/rest/2.0/xpan/file",
      { method: "filemanager" },
      {
        operate: "move",
        filelist: JSON.stringify(filelist),
      }
    );
  }

  async copy(filelist: Array<{ path: string; dest: string; newname?: string }>) {
    return this.request(
      "POST",
      "/rest/2.0/xpan/file",
      { method: "filemanager" },
      {
        operate: "copy",
        filelist: JSON.stringify(filelist),
      }
    );
  }

  async delete(filelist: Array<{ path: string }>) {
    return this.request(
      "POST",
      "/rest/2.0/xpan/file",
      { method: "filemanager" },
      {
        operate: "delete",
        filelist: JSON.stringify(filelist),
      }
    );
  }

  // ===== 下载 =====

  async getDownloadLink(fsid: number) {
    const result = await this.getFileInfo([fsid], true);
    return result;
  }

  // ===== 分享 =====

  async createShare(fsids: number[], options: { password?: string; period?: number } = {}) {
    return this.request(
      "POST",
      "/rest/2.0/xpan/share",
      { method: "rapidshare" },
      {
        schannel: options.password ? 4 : 1,
        pwd: options.password || "",
        period_type: options.period || 0,
        fsid_list: JSON.stringify(fsids),
      }
    );
  }

  async listShares(page?: number, num?: number) {
    const params: Record<string, string> = { method: "recordlist" };
    if (page) params.page = String(page);
    if (num) params.num = String(num);
    return this.request("GET", "/rest/2.0/xpan/share", params);
  }
}
