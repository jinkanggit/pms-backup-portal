# 个人博客管理系统 - 前端

基于 Vue 3 + Element Plus + Vue CLI 5 构建的个人博客管理系统前端，提供文章管理、RSS阅读、笔记管理、图库管理、AI聊天、日历事务等功能。

## 技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| Vue | 3.2.47 | 前端框架 |
| Vue Router | 4.1.6 | 路由管理 |
| Vuex | 4.1.0 | 状态管理 |
| Element Plus | 2.2.32 | UI 组件库 |
| Axios | 1.3.4 | HTTP 请求 |
| ECharts | 5.4.1 | 图表 |
| TinyMCE | 6.3.2 | 富文本编辑器 |
| md-editor-v3 | 4.21.3 | Markdown 编辑器 |
| FullCalendar | 6.1.8 | 日历组件 |
| CryptoJS | 4.1.1 | 数据加密存储 |
| Vue CLI | 5.0.8 | 构建工具 |

## 快速开始

### 环境要求

- Node.js 14+
- npm 6+

### 安装与启动

```bash
# 克隆项目
git clone https://github.com/jinkanggit/pms-backup-portal.git

# 进入项目目录
cd pms-backup-portal

# 安装依赖
npm install

# 启动开发服务器
npm run serve
```

启动后访问 `http://localhost:6789`

> 开发服务器端口由 `.env.development` 中的 `VUE_APP_PORT` 控制，默认 6789。

### 默认登录凭据

| 字段 | 值 |
|------|-----|
| 用户名 | admin |
| 密码 | admin123 |

## 环境配置

### 开发环境（.env.development）

```bash
NODE_ENV=development
VUE_APP_TITLE=个人博客管理系统(DEV)
VUE_APP_API_BASEURL=http://localhost:8080/blog
VUE_APP_PORT=6789
VUE_APP_PROXY=true
```

开发模式下，前端通过 `vue.config.js` 中配置的代理将 `/blog` 开头的请求转发到后端 `http://localhost:8080`。

### 生产环境（.env.production）

```bash
NODE_ENV=production
VUE_APP_TITLE=个人博客管理系统
VUE_APP_API_BASEURL=https://your-api-domain.com/blog
```

> 生产环境必须修改 `VUE_APP_API_BASEURL` 为实际后端地址。

### 运行时配置（public/config.js）

构建后仍可修改的运行时配置，无需重新构建：

```javascript
var APP_CONFIG = {
    APP_NAME: '个人博客管理系统',
    APP_VER: '2.0.0',
    // API_URL: 'https://your-api-domain.com/blog'  // 取消注释并设置
}
```

优先级：`APP_CONFIG.API_URL` > `.env.production` 中的 `VUE_APP_API_BASEURL`

## 构建部署

### 构建

```bash
npm run build
```

构建产物输出到 `dist/` 目录，包含 `index.html` 和静态资源。

### Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态资源
    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;  # SPA 路由回退
    }

    # API 反向代理
    location /blog/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # AI 聊天 SSE 流（必须禁用缓冲）
    location /blog/api/ai/chat/stream {
        proxy_pass http://127.0.0.1:8080;
        proxy_buffering off;
        proxy_cache off;
        proxy_set_header Connection '';
        proxy_http_version 1.1;
        chunked_transfer_encoding off;
    }

    # 数据库备份 SSE 流（必须禁用缓冲）
    location /blog/database/backup/stream {
        proxy_pass http://127.0.0.1:8080;
        proxy_buffering off;
        proxy_cache off;
        proxy_set_header Connection '';
        proxy_http_version 1.1;
        chunked_transfer_encoding off;
    }
}
```

## 项目结构

```
src/
├── api/                # API 请求封装
│   ├── request.js      # 基础请求封装（自动加 /blog 前缀）
│   └── user.js         # 用户相关 API
├── assets/             # 静态资源
├── config/             # 全局配置
│   ├── index.js        # 应用配置（Token、超时等）
│   └── route.js        # 静态路由配置
├── layout/             # 布局组件
├── router/             # 路由配置
│   ├── index.js        # 路由守卫（Token 验证、动态路由加载）
│   └── systemRouter.js # 系统路由（登录页等）
├── store/              # Vuex 状态管理
├── utils/              # 工具函数
│   ├── request.js      # Axios 实例与拦截器
│   └── tool.js         # 通用工具（Cookie、加密等）
└── views/              # 页面组件
    ├── login/          # 登录页
    ├── dashboard/      # 控制台
    ├── blog/           # 博客管理
    ├── note/           # 笔记管理
    ├── album/          # 图库管理
    ├── rss/            # RSS 阅读
    ├── event/          # 事务管理
    └── system/         # 系统管理
```

## 认证流程

1. 用户登录 → 后端返回 Token → 存储到 Cookie（`TOKEN`）
2. 后续请求通过 `Authorization: Bearer <token>` 头携带 Token
3. 路由守卫在首次进入或刷新页面时，调用 `/user/info` 验证 Token 有效性
4. Token 无效或 Session 过期（后端返回 code=100 或 401）→ 自动清除状态并跳转登录页
5. 后端重启后 Session 丢失，前端会检测到并引导用户重新登录

## 开发说明

### API 请求

所有业务 API 通过 `src/api/request.js` 发送，自动添加 `/blog` 前缀：

```javascript
import request from '@/api/request'

// GET 请求
request({ url: '/user/info', method: 'get', params: { token } })

// POST 请求
request({ url: '/user/login', method: 'post', data: { userName, passWord } })
```

### SSE 流式请求

AI 聊天和数据库备份使用 SSE（Server-Sent Events），开发环境已在 `vue.config.js` 中配置代理禁用缓冲。

### 动态路由

登录后根据用户角色和后端菜单数据动态加载路由，路由数据存储在 localStorage 中（加密）。
