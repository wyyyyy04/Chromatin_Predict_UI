# AGENTS.md — AI 协作约定

本文件是本仓库对 AI 编码助手的统一约定，与具体工具无关（Claude Code、Codex、Cursor 等均适用）。
在本仓库进行任何代码改动前，先完整阅读本文件并遵守其中的流程和约束。
`CLAUDE.md` 只是指向本文件的入口，内容以本文件为准。

## 项目概览

- 染色质相互作用预测平台（CIPP）前端，Vue 2.6 + Element UI 2.15 + Vuex 3 + Vue Router 3 + Vue CLI 4。
- 后端仓库：`Chromatin_Predict_System`（Spring Boot），本地启动步骤见 `doc/local-dev-setup.md`。
- 核心业务页：`src/views/chromatin.vue`（预测平台）；其余页面多为系统管理（用户、角色、菜单、字典、通知等）。

## 常用命令

- 开发：`npm run dev`（默认 80 端口，`/dev-api` 代理到后端 8080）
- 构建：`npm run build:stage` / `npm run build:prod`
- Lint：`npm run lint`（不自动修复；需修复时手动执行 `npm run lint -- --fix`）
- 测试：`npm test`（Jest + @vue/test-utils，用例位于 `tests/unit/`）
- 每次改动在 review 阶段必须执行 `npm run lint` 与 `npm test` 并确认通过；改动后至少保证编译通过、页面能正常加载。

## 仓库地图

| 路径 | 职责 |
|---|---|
| `src/views` | 页面（`chromatin.vue` 为业务页，`system/`、`monitor/`、`tool/` 为管理页） |
| `src/api` | 按后端模块封装的接口函数 |
| `src/components` | 公共组件（`Pagination`、`RightToolbar`、`DictTag`、`FileUpload`、`ImageUpload`、`Editor`、`TreePanel` 等） |
| `src/layout` | 布局（侧栏、顶栏、标签页、通知、帮助等） |
| `src/router` + `src/permission.js` | 静态路由与动态路由守卫 |
| `src/store/modules` | Vuex 状态（app、user、permission、settings、tagsView、dict、lock） |
| `src/directive` | 自定义指令（`v-hasPermi`、`v-hasRole` 等） |
| `src/utils/request.js` | 统一 axios 实例（token 注入、错误处理） |
| `src/plugins` | 全局插件（缓存、下载、弹窗等） |

## 工作流程（必须遵守）

### 1. 改动前先出方案，确认后再动手

除纯文字修改或单行修复外，任何改动都必须先输出方案并等待用户确认，再修改代码。
方案必须包含以下内容：

```markdown
## 方案：<一句话标题>

### 背景与目标
为什么改、解决什么问题、预期达成什么。

### 修复/实现思路
核心做法及关键取舍，必要时给出数据流或流程说明。

### 改动模块
- `path/to/file`：具体做什么
（只列必要的文件，不列无关文件）

### 预期效果
改完后可观察、可验证的表现（页面行为、接口调用、交互变化）。

### 潜在风险及应对
可能影响的功能、边界情况、回滚方式；没有风险也要写明"无"。

### 不重复造轮子核对
列出已检索过的可复用组件/工具函数/接口（如 `src/components`、`src/utils`、`src/api` 中已有项），
说明复用哪个，或说明为何必须新建。

### 最小化改动说明
哪些地方刻意不改、为什么，确认没有顺带重构、格式化无关代码。
```

- 方案先以对话形式给出，用户确认后再改代码。
- **阶段规划不等于实施方案**：`doc/plans/` 中的需求梳理/优先级/路线图文档只说明“做什么、先后顺序”，不能代替具体实施方案。每次进入某个阶段或功能点编码前，必须针对该阶段补充详细方案（具体接口与字段、文件清单、数据流、SQL、验证方式），经用户确认后才能修改代码。
- **SQL 先落盘再执行**：涉及表结构、菜单、权限等数据库变更时，必须先修改后端仓库的 SQL 脚本（`sql/ry_20260417.sql` 与 `sql/upgrade/YYYYMMDD_xxx.sql` 保持一致），再执行 SQL 脚本；禁止只手动改数据库而不更新脚本，也禁止先执行 SQL 再补脚本。
- 涉及多个模块、架构调整或较大功能时，把方案保存为 `doc/plans/YYYY-MM-DD-主题.md` 并随改动一起提交，供后续 review 对照。
- 如果实现过程中发现方案需要变更，先说明原因并更新方案，再继续。

### 2. 改动原则

- **最小改动**：只改与需求直接相关的代码，不顺手重构、不批量格式化无关文件。
- **不重复造轮子**：动手前先搜索 `src/components`、`src/utils`、`src/api`、`src/directive`；优先复用已有组件和函数。
- **不随意新增依赖**：确需新增时在方案中说明理由和替代方案。
- **遵循现有风格**：Vue 2 Options API、Element UI 写法、现有命名和注释习惯。
- **接口统一走 `src/utils/request.js`**，不直接裸写 axios。
- **权限控制**：按钮/操作使用 `v-hasPermi`，菜单和路由遵循现有权限模型。
- **不修改** `dist/`、`node_modules/`、`package-lock.json`（新增依赖除外）。
- 前端接口字段以后端 DTO 为准；看不到后端代码时，不要臆造字段，先向用户确认。

### 3. 改动后自检与交付

- 保证编译通过（`npm run build:stage` 或开发服务启动无报错）。
- 对照方案逐条核对"预期效果"是否满足。
- 交付时输出变更摘要：改了哪些文件、如何验证、哪些部分未验证（例如需要人工看界面）。
- 需要人工验收的视觉/交互效果要明确列出验收点。

### 4. Review 约定

- Review 以方案为基准：先看是否达成目标，再看是否有超出方案范围的改动。
- 检查项：逻辑正确性、权限指令、接口字段与后端一致、loading/空态/错误态、
  事件监听与定时器/图表实例是否在销毁时清理、是否复用已有组件、最小改动原则。
- **Review 阶段必须运行 `npm run lint` 与 `npm test`，并在交付说明中记录结果；任一未通过不得提交。**
- Review 意见按严重程度列出，附文件路径和行号，给出修复建议。

## UI 视觉与卡片规范（必须遵守）

新页面、新弹窗、新卡片必须沿用当前「现代极简浅色主题」，不得引入新的硬编码主色或旧版若依配色：

- **颜色**：使用 `src/assets/styles/variables.scss` 的设计 token 或 `index.scss` 中 `:root` CSS 变量
  （`--bg-page: #F5F6FA`、`--bg-card: #FFFFFF`、`--border-color: #E8EAF0`、`--text-primary: #1F2329`、
  `--text-secondary: #646A73`、`--color-primary: #4F46E5`、`--color-primary-light: #F0EEFF`）。
- **页面容器**：业务列表/详情页使用 `.app-container`（自动为白底圆角卡片），画布底色由 `AppMain` 提供；
  不要自建整页背景色。自带深色全屏样式的页面（首页 `.home`、缓存大屏 `.tech-dashboard` 等）除外。
- **卡片**：主内容卡片使用 `el-card` 或统一 `border: 1px solid #E8EAF0; border-radius: 10px; background: #fff;`，
  不使用厚重阴影；表格表头 `#F8F9FB`、只保留浅色横向分割线。
- **按钮**：主操作使用 `type="primary"`（实心 `#4F46E5`）；次要与危险按钮使用默认样式（白底 + `#D9DCE3` 细边框），
  不使用 `success / warning / info / danger` 的彩色 `plain` 按钮。
- **表单控件**：输入框/下拉统一高度 32px、圆角 6px、边框 `#DFE1E6`（由全局样式覆写，页面不要重复写死）。
- **弹窗**：使用 `el-dialog` 默认样式（全局已统一圆角与头部/底部边框）；弹窗内分组可参考 `.help-doc` 的浅灰卡片写法。
- **图表**：echarts 配色使用主色 `#4F46E5` 与中性灰序列，不使用旧版亮蓝/深色背景。

以上全局样式集中在 `src/assets/styles/`，新增页面只需复用，不要复制粘贴样式文件。

## 文档维护

- 架构、目录或协作约定变化时：更新本文件；架构细节写入 `docs/architecture.md`。
- 业务逻辑或数据流变化时：更新 `docs/domain.md`；新术语写入 `docs/glossary.md`。
- 重要技术决策写入 `docs/adr/`，一条决策一个文件。
- 文档只写"为什么、约束、地图"，不抄代码细节；新增文档后在本节登记。
- 现有文档：`docs/architecture.md`（架构与模块地图）、`doc/local-dev-setup.md`（本地启动清单）、
  `doc/plans/2026-12-31-ui-theme-refresh.md`（浅色主题改造方案）、
  `doc/plans/2026-12-31-prediction-task-priority.md`（预测任务平台需求与优先级）。
