#!/usr/bin/env node
/**
 * 百度网盘 OAuth 授权辅助脚本
 * 运行后自动打开浏览器引导用户授权
 */

import http from "node:http";
import { execSync } from "node:child_process";

const APP_KEY = process.env.BAIDU_APP_KEY;
const SECRET_KEY = process.env.BAIDU_SECRET_KEY;
const REDIRECT_URI = "http://localhost:3000/callback";

if (!APP_KEY || !SECRET_KEY) {
  console.error("❌ 请设置环境变量 BAIDU_APP_KEY 和 BAIDU_SECRET_KEY");
  process.exit(1);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI);
  const code = url.searchParams.get("code");

  if (!code) {
    res.end("未收到授权码");
    return;
  }

  console.log("🔄 正在获取 Access Token...");

  try {
    const resp = await fetch("https://openapi.baidu.com/oauth/2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: APP_KEY,
        client_secret: SECRET_KEY,
        redirect_uri: REDIRECT_URI,
      }).toString(),
    });
    const data = await resp.json();

    if (data.access_token) {
      console.log("\n✅ 授权成功！");
      console.log("─".repeat(50));
      console.log(`Access Token:  ${data.access_token}`);
      console.log(`Refresh Token: ${data.refresh_token}`);
      console.log(`有效期:        ${data.expires_in} 秒 (${Math.round(data.expires_in / 86400)} 天)`);
      console.log("─".repeat(50));
      console.log("\n📋 设置环境变量：");
      console.log(`export BAIDU_ACCESS_TOKEN="${data.access_token}"`);
      console.log(`export BAIDU_REFRESH_TOKEN="${data.refresh_token}"`);
      
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end("<h1>✅ 授权成功！</h1><p>可以关闭此页面。回到终端查看 Token。</p>");
    } else {
      console.error("❌ 获取 Token 失败:", data);
      res.end("授权失败: " + JSON.stringify(data));
    }
  } catch (e) {
    console.error("❌ 请求失败:", e);
    res.end("请求失败");
  }

  server.close();
});

server.listen(3000, () => {
  const authUrl = `https://openapi.baidu.com/oauth/2.0/authorize?response_type=code&client_id=${APP_KEY}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=basic,netdisk`;
  console.log("🔗 请在浏览器中完成授权：");
  console.log(authUrl);
  console.log("\n⏳ 等待授权回调...\n");

  // 尝试自动打开浏览器
  try {
    const platform = process.platform;
    if (platform === "win32") execSync(`start "" "${authUrl}"`);
    else if (platform === "darwin") execSync(`open "${authUrl}"`);
    else execSync(`xdg-open "${authUrl}"`);
  } catch {
    console.log("请手动打开上方链接");
  }
});
