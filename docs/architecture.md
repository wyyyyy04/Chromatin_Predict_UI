# 架构说明

本文档记录前端整体架构、模块职责和关键约定。只写"为什么、约束、地图"，具体实现以代码为准。
AI 协作流程见仓库根目录 `AGENTS.md`。

## 1. 系统定位

- 染色质相互作用预测平台（CIPP）的前端，面向管理员和普通用户。
- 后端服务在同级仓库 `Chromatin_Predict_System`（Spring Boot），前端通过 `/dev-api`（开发）或 `/prod-api`（生产）代理访问，接口字段以后端 DTO 为准。
- 预测模型：SDP-ChroNet。

## 2. 技术栈

- Vue 2.6（Options API）+ Vue Router 3 + Vuex 3
- Element UI 2.15
- axios 0.30（统一封装在 `src/utils/request.js`）
- Vue CLI 4 / webpack，无 TypeScript；Lint 使用 ESLint（`npm run lint`），单元测试使用 Jest + @vue/test-utils（`npm test`）
- 图表：echarts 5；其他工具库见 `package.json`

## 3. 目录与模块职责

| 路径 | 职责 |
|---|---|
| `src/main.js` | 应用入口：注册全局插件、指令、样式 |
| `src/App.vue` | 根组件 |
| `src/permission.js` | 全局路由守卫：登录态、白名单、锁屏、动态路由加载 |
| `src/router/index.js` | 静态路由（登录、404、个人中心、系统管理子页面等） |
| `src/store/modules` | Vuex：`user`（token/角色/权限）、`permission`（动态路由）、`settings`、`app`、`tagsView`、`dict`、`lock` |
| `src/api` | 按后端模块组织的接口函数，页面不直接拼 URL |
| `src/views/index.vue` | 管理员首页 Dashboard：用户数、在线用户数、预测任务数与平均指标（模型/细胞系筛选） |
| `src/views/predict` | 预测业务：`task`（预测工作台/任务列表、任务详情）、`node`（服务器节点：按模型-节点部署行展示，支持按模型/服务器筛选） |
| `src/views/chromatin.vue` | 预留业务页（当前为空） |
| `src/views/system` | 系统管理：用户、角色、菜单、部门、岗位、字典、参数、通知 |
| `src/views/monitor` | 系统监控：在线用户、定时任务、日志、服务、缓存等 |
| `src/views/tool` | 代码生成、表单构建、接口文档 |
| `src/layout` | 页面框架：侧栏 `Sidebar`、顶栏 `Navbar`、`AppMain`、通知 `HeaderNotice`、帮助 `Help`（TagsView 已停用，页面不缓存） |
| `src/components` | 公共组件（分页、字典标签、文件/图片上传、富文本、树面板等） |
| `src/directive` | 自定义指令：`v-hasPermi`、`v-hasRole` |
| `src/utils` | 工具函数；`request.js` 为 axios 实例（token 注入、统一错误处理） |
| `src/plugins` | 全局挂载：`$cache`、`$download`、`$modal`、`$tab`、`$auth` 等 |

## 4. 关键流程

### 登录与权限

1. 登录成功后 token 存入 cookie（`src/utils/auth.js`）。
2. 路由守卫 `src/permission.js` 在无角色信息时依次执行 `GetInfo`（拉取用户信息和权限）和 `GenerateRoutes`（根据后端返回的菜单生成动态路由），再 `addRoutes`。
3. 页面/按钮权限使用 `v-hasPermi`、`v-hasRole` 指令；动态路由对应菜单由后端下发，静态路由在 `src/router/index.js`。
4. 免登录白名单：`/login`、`/register`；锁屏状态由 `store/modules/lock.js` 管理。

### 请求链路

页面 → `src/api/<模块>.js` → `src/utils/request.js`（注入 token、统一错误码处理、防重复提交）→ 后端。
接口返回结构约定为 `{ code, msg, data }`，`code === 200` 视为成功。

### 状态管理

- 用户态：`store/modules/user.js`
- 路由/菜单：`store/modules/permission.js`
- 字典缓存：`store/modules/dict.js`
- 布局偏好（主题、侧栏、标题等）：`store/modules/settings.js`、`store/modules/app.js`
- 标签页：`store/modules/tagsView.js`

## 5. 布局结构

`src/layout/index.vue` 组合 `Sidebar`、`Navbar`、`AppMain` 等，不再渲染 TagsView（页面切换不缓存）。
顶栏包含左侧单行面包屑（模块名/当前页）、全屏、帮助入口 `Help`、通知 `HeaderNotice`、用户菜单等，按 `settings.js` 中的开关控制显示。
主题变量集中在 `src/assets/styles/variables.scss` 与 `index.scss` 的 `:root`，Element 编译期主色在 `element-variables.scss`，默认主题色在 `store/modules/settings.js`。

## 6. 约定与约束

- 新增页面：`src/views` 下建页面，接口放 `src/api`，动态菜单由后端配置，无需手改路由（特殊静态页面才改 `src/router/index.js`）。
- 新增按钮权限：后端菜单配置权限标识，前端用 `v-hasPermi`。
- 复用优先：分页用 `Pagination`，表格工具用 `RightToolbar`，字典展示用 `DictTag`，上传用 `FileUpload`/`ImageUpload`。
- 接口统一走 `request.js`，不裸写 axios。
- 新增页面/卡片/弹窗必须遵循「现代极简浅色主题」：使用 `src/assets/styles/variables.scss` 的设计 token 或 `index.scss` 的 `:root` CSS 变量，不硬编码旧版蓝色，不使用彩色 plain 按钮；页面使用 `.app-container` 卡片规范（详见 `AGENTS.md` 的「UI 视觉与卡片规范」）。
- 每次改动在 review 阶段必须运行 `npm run lint` 与 `npm test`。
- 不提交 `dist/`、`node_modules/`、`package-lock.json`（见 `.gitignore`）。

## 7. 文档索引

| 文档 | 内容 |
|---|---|
| `AGENTS.md` | AI 协作流程、方案模板、改动约束、review 约定 |
| `docs/architecture.md` | 本文档：架构与模块地图 |
| `doc/local-dev-setup.md` | 本地开发环境启动清单 |
