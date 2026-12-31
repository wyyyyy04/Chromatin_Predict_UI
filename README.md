# 染色质相互作用预测平台 · 前端（CIPP UI）

染色质相互作用预测平台（Chromatin Interaction Prediction Platform，CIPP）的前端管理端/用户端界面，基于 Vue 2 + Element UI 开发，加载的预测模型为 **SDP-ChroNet**。

## 技术栈

- Vue 2.6 + Vue Router 3 + Vuex 3
- Element UI 2.15
- axios、Vue CLI 4 + webpack

## 本地开发

```bash
# 安装依赖
npm install

# 如下载慢可改用镜像
npm install --registry=https://registry.npmmirror.com

# 启动开发服务（默认 http://localhost:80，/dev-api 代理到后端 8080）
npm run dev
```

后端仓库：`Chromatin_Predict_System`（Spring Boot 4.0.3 / JDK 17）。本地启动清单见 [doc/local-dev-setup.md](doc/local-dev-setup.md)。

## 构建

```bash
# 测试环境
npm run build:stage

# 生产环境（输出到 dist/）
npm run build:prod
```

## 目录说明

| 目录 | 说明 |
|---|---|
| `src/views` | 页面（`chromatin.vue` 为预测平台业务页，其余为系统管理页面） |
| `src/api` | 接口封装 |
| `src/layout` | 布局（侧栏、顶栏、标签页） |
| `src/router` + `src/permission.js` | 静态路由与动态路由守卫 |
| `src/store` | Vuex 状态 |
| `src/utils/request.js` | axios 实例（token 注入、统一错误处理） |

## 开源协议

[MIT](LICENSE)
