# 方案：全局浅色主题与布局样式统一

## 背景与目标

原界面沿用若依默认深色侧边栏、默认蓝色主色与四色 plain 按钮，视觉风格不统一。
本次仅调整全局主题变量、Element UI 全局样式与 Layout 布局，不改业务页面模板、接口与权限逻辑。

## 实现思路

- 以 SCSS 设计 token + `:root` CSS 变量集中管理颜色、边框、圆角和高度。
- Element UI 编译期变量与运行时主题色统一为 `#4F46E5`，并忽略 `localStorage` 中旧的 `theme` / `sideTheme` 缓存。
- 侧边栏、顶栏、标签页改为白底浅色极简风格；顶栏移除搜索、字号切换、布局设置入口，新增帮助文档图标。
- 全局覆写按钮、输入框、表格、分页、卡片、弹层等组件样式；列表页内容整体包裹为白色圆角卡片。
- 首页、缓存/服务监控大屏、登录等自带深色全屏样式的页面不套用白卡片规则。

## 改动模块

- `src/assets/styles/variables.scss`：设计 token、侧边栏宽度 220px、浅色菜单变量
- `src/assets/styles/element-variables.scss`：Element 编译期主题色与边框/圆角/文字变量
- `src/assets/styles/index.scss`：`:root` 变量、全局底色、`.app-container` 卡片化与特殊页面排除
- `src/assets/styles/sidebar.scss`：白底侧边栏、菜单项尺寸与选中/悬停态
- `src/assets/styles/element-ui.scss`：按钮、表单控件、表格、分页、弹层等全局覆写
- `src/assets/styles/ruoyi.scss`：同步旧样式配色，适配左右分栏用户页
- `src/layout/components/Navbar.vue`：56px 顶栏、精简工具项、新增帮助入口、移除布局设置
- `src/layout/components/Sidebar/Logo.vue`：Logo 区 56px 白底
- `src/layout/components/Help/index.vue`：新增帮助文档弹窗
- `src/layout/components/TagsView/index.vue`：极简标签页样式
- `src/layout/components/AppMain.vue`：页面底色与高度计算（56 / 90）
- `src/layout/components/HeaderNotice/index.vue`：通知弹层主色对齐
- `src/layout/index.vue`：移除隐藏的设置抽屉挂载，对齐主题变量
- `src/settings.js`：默认浅色侧边栏、隐藏设置入口
- `src/store/modules/settings.js`：固定默认主题色并忽略旧主题缓存

## 预期效果

- 全站浅色工作台风格：`#F5F6FA` 画布、白色卡片与侧栏/顶栏、细边框。
- 侧边栏选中项为浅紫底 + `#4F46E5` 文字图标；按钮统一为主按钮实心 + 次要按钮白底细边框。
- 顶栏右侧仅保留全屏、帮助文档、消息通知、用户菜单。
- 列表页筛选区与表格位于白色圆角卡片内；首页与大屏页面保持原有深色视觉。

## 潜在风险及应对

- 全局样式仅通过选择器覆盖，不修改业务模板；若个别页面布局异常，回滚对应 SCSS 文件即可。
- CSS `:has` 等高版本选择器未用于关键样式，兼容性与原项目一致。
- 主题色后续调整只需修改 `variables.scss`、`element-variables.scss`、`index.scss` 的 `:root` 及 `store/modules/settings.js` 默认值。

## 不重复造轮子核对

- 复用现有 `src/layout/components` 布局结构、`TagsView`、`HeaderNotice` 与 Element UI 组件，未引入新依赖。
- 帮助入口新建独立的 `Help` 组件，仅在 Layout 顶栏中使用，不涉及业务模块。

## 最小化改动说明

- 未改动任何业务页面模板、接口、权限指令与路由配置。
- 未调整删除按钮识别逻辑（按要求保持行内文本按钮统一 neutral hover）。
- 未重写 `Settings` 组件，仅通过 `settings.js` 开关并移除 Navbar 入口。
