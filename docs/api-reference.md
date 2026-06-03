# 百度网盘 API 参考

> 官方文档：https://pan.baidu.com/union/doc/

## 概述

百度网盘开放平台基于 RESTful 风格，使用 HTTPS 协议通信。

### 基础信息

| 项目 | 值 |
|------|-----|
| API 域名 | `https://pan.baidu.com` |
| 授权域名 | `https://openapi.baidu.com` |
| 协议 | HTTPS |
| 数据格式 | JSON |
| 字符编码 | UTF-8 |

### 通用请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `access_token` | string | 是 | OAuth 授权令牌 |
| `method` | string | 是 | API 方法名 |

### 通用响应结构

```json
{
  "errno": 0,
  "errmsg": "",
  "request_id": 1234567890,
  "data": { ... }
}
```

`errno` 为 0 表示成功，其他值为错误码。

---

## 1. 用户信息 API

### 获取用户信息

```
GET /rest/2.0/xpan/nas?method=uinfo
```

**参数：** `access_token` (必需)

**响应：**
```json
{
  "errno": 0,
  "baidu_name": "用户名",
  "netdisk_name": "网盘昵称",
  "vip_type": 1,
  "uk": 1234567890,
  "avatar_url": "https://...",
  "vip_level": 1,
  "used": 1073741824,
  "total": 214748364800
}
```

### 获取配额信息

```
GET /api/quota
```

**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `access_token` | string | 是 | |
| `checkfree` | int | 否 | 1=返回免费容量 |
| `checkexpire` | int | 否 | 1=返回过期容量 |

**响应：**
```json
{
  "errno": 0,
  "used": 1073741824,
  "total": 214748364800,
  "free": 213670023168
}
```

---

## 2. 文件列表 API

### 获取文件列表

```
GET /rest/2.0/xpan/file?method=list
```

**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `access_token` | string | 是 | |
| `dir` | string | 否 | 目录路径，默认 `/` |
| `order` | string | 否 | 排序：`time`/`name`/`size` |
| `desc` | int | 否 | 1=降序 |
| `start` | int | 否 | 起始位置 |
| `limit` | int | 否 | 每页数量，默认 100 |
| `web` | int | 否 | 1=返回缩略图等信息 |
| `folder` | int | 否 | 0=不返回文件夹 |

**响应：**
```json
{
  "errno": 0,
  "list": [
    {
      "fs_id": 1234567890,
      "path": "/我的文档/test.txt",
      "filename": "test.txt",
      "isdir": 0,
      "size": 1024,
      "md5": "abc123...",
      "category": 1,
      "server_filename": "test.txt",
      "ctime": 1609459200,
      "mtime": 1609459200,
      "thumbs": { ... }
    }
  ],
  "request_id": 1234567890
}
```

---

## 3. 文件搜索 API

```
GET /rest/2.0/xpan/file?method=search
```

**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `access_token` | string | 是 | |
| `key` | string | 是 | 搜索关键词 |
| `dir` | string | 否 | 搜索目录，默认全盘 |
| `page` | int | 否 | 页码 |
| `num` | int | 否 | 每页数量 |
| `web` | int | 否 | 1=返回缩略图 |
| `recursion` | int | 否 | 1=递归搜索子目录 |

---

## 4. 文件元信息 API

```
GET /rest/2.0/xpan/multimedia?method=filemetas
```

**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `access_token` | string | 是 | |
| `fsids` | string | 是 | JSON 数组，如 `[123,456]` |
| `dlink` | int | 否 | 1=返回下载链接 |
| `thumb` | int | 否 | 1=返回缩略图 |
| `extra` | int | 否 | 1=返回额外信息 |

---

## 5. 文件管理 API

### 创建文件夹

```
POST /rest/2.0/xpan/file?method=create
```

**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `access_token` | string | 是 | |
| `path` | string | 是 | 文件夹路径 |
| `isdir` | int | 是 | 1=创建文件夹 |
| `rtype` | int | 否 | 重名处理：1=覆盖 2=重命名 3=跳过 |

### 重命名

```
POST /rest/2.0/xpan/file?method=filemanager
```

**body 参数：**
```json
{
  "access_token": "xxx",
  "operate": "rename",
  "filelist": [
    { "path": "/旧名.txt", "newname": "新名.txt" }
  ]
}
```

### 移动文件

```json
{
  "access_token": "xxx",
  "operate": "move",
  "filelist": [
    { "path": "/源目录/file.txt", "dest": "/目标目录/", "newname": "file.txt" }
  ]
}
```

### 复制文件

```json
{
  "access_token": "xxx",
  "operate": "copy",
  "filelist": [
    { "path": "/源目录/file.txt", "dest": "/目标目录/" }
  ]
}
```

### 删除文件

```json
{
  "access_token": "xxx",
  "operate": "delete",
  "filelist": [
    { "path": "/要删除的文件.txt" }
  ]
}
```

---

## 6. 文件上传 API

### 秒传（快速上传）

```
POST /rest/2.0/xpan/file?method=rapidupload
```

如果文件已存在于百度服务器，可以秒传。

**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `access_token` | string | 是 | |
| `path` | string | 是 | 保存路径 |
| `size` | int | 是 | 文件大小（字节） |
| `isdir` | int | 是 | 0=文件 |
| `block_list` | string | 是 | 文件 MD5 JSON 数组 |
| `rtype` | int | 否 | 重名策略 |

### 分片上传

上传大文件需要分三步：

**1. 预上传（创建任务）**
```
POST /rest/2.0/xpan/file?method=precreate
```

**2. 分片上传数据**
```
POST /rest/2.0/xpan/file?method=upload
```

**3. 创建文件（合并分片）**
```
POST /rest/2.0/xpan/file?method=create
```

---

## 7. 文件下载 API

### 获取下载链接

```
GET /rest/2.0/xpan/multimedia?method=filemetas&dlink=1
```

返回 `dlink` 字段即为下载链接。

**使用 dlink 下载：**
```
GET {dlink}&access_token=xxx
```

> ⚠️ dlink 有效期有限，需要带 `access_token` 参数。

---

## 8. 分享 API

### 创建分享链接

```
POST /rest/2.0/xpan/share?method=rapidshare
```

**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `access_token` | string | 是 | |
| `schannel` | int | 是 | 1=公开分享 4=私密分享 |
| `channel_list` | string | 否 | 渠道列表 |
| `pwd` | string | 否 | 提取码（私密分享时） |
| `period_type` | int | 否 | 有效期：0=永久 1=1天 7=7天 30=30天 |
| `fsid_list` | string | 是 | 文件 fs_id 列表 JSON |

### 查询分享列表

```
GET /rest/2.0/xpan/share?method=recordlist
```

---

## 错误码

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| -1 | 系统错误 |
| 2 | 参数错误 |
| 3 | 未登录或 access_token 过期 |
| 4 | 无权限 |
| 6 | 不支持此类文件操作 |
| 7 | 文件不存在 |
| 9 | 文件已存在 |
| 10 | 超过配额限制 |
| 11 | 访问过于频繁 |
| 12 | 用户空间不足 |
| 31034 | 需要验证（风控） |
| 31066 | 文件已被标记为违规 |

## 频率限制

| 接口类型 | 限制 |
|---------|------|
| 普通接口 | 1000 次/天 |
| 上传接口 | 100 次/天 |
| 下载接口 | 1000 次/天 |

> 具体限制以应用审核后的配额为准，可在 [openapi.baidu.com](https://openapi.baidu.com) 查看。
