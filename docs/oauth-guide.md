# 百度网盘 OAuth 授权指南

## 概述

百度网盘开放 API 使用 OAuth 2.0 授权码模式（Authorization Code Grant）进行用户授权。

## 授权流程

```
┌──────────┐    1. 引导用户访问授权页     ┌──────────────┐
│  你的应用  │────────────────────────────►│  百度授权服务器  │
│          │                              │              │
│          │    2. 用户登录并授权           │              │
│          │◄──────────────────────────────│              │
│          │    3. 返回 authorization_code  │              │
│          │                              └──────────────┘
│          │
│          │    4. 用 code 换取 access_token
│          │──────────────────────────────►┌──────────────┐
│          │                              │  Token 服务器  │
│          │    5. 返回 access_token        │              │
│          │◄──────────────────────────────│              │
└──────────┘                              └──────────────┘
```

## 第一步：创建应用

1. 访问 [openapi.baidu.com](https://openapi.baidu.com)
2. 登录百度账号
3. 点击「创建应用」
4. 填写应用信息：
   - 应用名称
   - 应用描述
5. 在「安全设置」中添加**回调地址**（Redirect URI）
   - 例如：`http://localhost:3000/callback`
6. 记录 **App Key** 和 **Secret Key**

### 需要开通的 API 权限

在应用管理页面，开通以下权限：

| 权限 | 说明 |
|------|------|
| 百度网盘 | 基础读写权限 |
| netdisk | 网盘文件操作 |

## 第二步：获取 Authorization Code

引导用户在浏览器中访问：

```
https://openapi.baidu.com/oauth/2.0/authorize?
  response_type=code&
  client_id={AppKey}&
  redirect_uri={RedirectURI}&
  scope=basic,netdisk&
  state=random_string
```

| 参数 | 说明 |
|------|------|
| `response_type` | 固定为 `code` |
| `client_id` | 你的 App Key |
| `redirect_uri` | 回调地址（需与应用设置一致） |
| `scope` | 权限范围 |
| `state` | 防 CSRF 随机字符串 |

用户授权后，百度会重定向到你的回调地址：
```
http://localhost:3000/callback?code=AUTHORIZATION_CODE&state=random_string
```

## 第三步：用 Code 换取 Access Token

```
POST https://openapi.baidu.com/oauth/2.0/token
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code&
code={AUTHORIZATION_CODE}&
client_id={AppKey}&
client_secret={SecretKey}&
redirect_uri={RedirectURI}
```

**响应：**
```json
{
  "access_token": "xxx",
  "expires_in": 2592000,
  "refresh_token": "xxx",
  "scope": "basic netdisk",
  "session_key": "",
  "session_secret": ""
}
```

| 字段 | 说明 |
|------|------|
| `access_token` | 访问令牌，有效期 30 天 |
| `expires_in` | 有效期（秒），2592000 = 30 天 |
| `refresh_token` | 刷新令牌，有效期 10 年 |

## 第四步：刷新 Access Token

当 `access_token` 过期时，使用 `refresh_token` 刷新：

```
POST https://openapi.baidu.com/oauth/2.0/token
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token&
refresh_token={REFRESH_TOKEN}&
client_id={AppKey}&
client_secret={SecretKey}
```

## 自动授权脚本

项目提供了一个自动授权辅助脚本：

```bash
# 启动本地授权服务
node scripts/oauth-helper.js

# 浏览器会自动打开授权页面
# 授权完成后，脚本自动获取并保存 token
```

### 脚本代码参考

```javascript
// scripts/oauth-helper.js
const http = require('http');
const open = require('open');

const APP_KEY = process.env.BAIDU_APP_KEY;
const SECRET_KEY = process.env.BAIDU_SECRET_KEY;
const REDIRECT_URI = 'http://localhost:3000/callback';

// 1. 启动本地 HTTP 服务器监听回调
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI);
  const code = url.searchParams.get('code');
  
  if (code) {
    // 2. 用 code 换取 token
    const resp = await fetch('https://openapi.baidu.com/oauth/2.0/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: APP_KEY,
        client_secret: SECRET_KEY,
        redirect_uri: REDIRECT_URI,
      }),
    });
    const data = await resp.json();
    
    console.log('✅ Access Token:', data.access_token);
    console.log('🔄 Refresh Token:', data.refresh_token);
    console.log('⏰ Expires In:', data.expires_in, 'seconds');
    
    res.end('授权成功！可以关闭此页面。');
    server.close();
  }
});

server.listen(3000, () => {
  // 3. 打开授权页面
  const authUrl = `https://openapi.baidu.com/oauth/2.0/authorize?response_type=code&client_id=${APP_KEY}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=basic,netdisk`;
  console.log('🔗 请在浏览器中授权:', authUrl);
  open(authUrl);
});
```

## 重要注意事项

1. **Access Token 有效期 30 天**，过期后需要用 Refresh Token 刷新
2. **Refresh Token 有效期 10 年**，务必妥善保存
3. **每个用户的 Token 独立**，不同百度账号需要分别授权
4. **Scope 要匹配**，确保请求的权限范围与应用开通的一致
5. **回调地址必须一致**，redirect_uri 需与应用设置完全匹配
