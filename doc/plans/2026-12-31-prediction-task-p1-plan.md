# 方案：预测任务模块 P1 MVP 详细实施方案

> 日期：2026-12-31
> 关联文档：`doc/plans/2026-12-31-prediction-task-priority.md`
> 状态：待确认后继续编码

## 背景与目标

按优先级文档进入 P1 MVP 阶段：实现预测任务的数据层与 CRUD、任务列表与新建两步弹窗、任务执行 mock 状态流转、任务详情指标展示、首页 Dashboard（管理员）、服务器节点列表（mock）、系统公告只读页，以及菜单/权限 SQL 调整。

## 实现思路

### 1. 后端（`Chromatin_Predict_System`）

在 `ruoyi-admin` 下新增业务包 `com.chromatin`（`controller` / `service` / `service/impl` / `mapper` / `domain`），Mapper XML 放在 `ruoyi-admin/src/main/resources/mapper/chromatin/`。调整配置使 MyBatis 扫描到新包：
- `ApplicationConfig` 的 `@MapperScan` 增加 `com.chromatin.**.mapper`；
- `application.yml` 的 `mybatis.typeAliasesPackage` 增加 `com.chromatin.**.domain`。

#### 1.1 数据表（`cp_` 前缀）

**`cp_model`**：`model_id`、`model_name`、`model_path`、`status`（0正常/1停用）、`order_num`、`create_by/time`、`update_by/time`、`remark`。初始化 3 条模型：`SDP-ChroNet`（默认）、`SDP-BERT`、`SDP-MATT`。

**`cp_predict_task`**：`task_id`（varchar 32，主键，16 位字母数字 UUID 带 `-` 分组，形如 `abcd-ccdc-ju8a-bbde`）、`task_name`、`cell_line`、`model_id`、`model_name`（快照）、`file_name`、`file_url`、`status`（0待执行/1进行中/2已完成/3已取消）、`acc`、`mcc`、`f1`、`auprc`、`create_by/time`、`update_by/time`、`remark`；索引 status、create_by、cell_line、model_name。

**`cp_server_node`**：`node_id`、`node_name`、`node_address`、`status`（0活跃/1繁忙/2停止维护）、`gpu_usage`、`memory_usage`、`order_num` 及审计字段。

**`cp_model_node`**：`model_id` + `node_id` 关联表（唯一约束），支持一个模型部署在多个节点、一个节点部署多个模型；初始数据三个模型均部署在节点「本机电脑」（活跃）。

执行模拟指标区间：ACC 0.87~0.92、MCC 0.71~0.79、F1 0.86~0.90、AUPRC 0.90~0.97（固定基准值 ± 随机波动）。

#### 1.2 接口契约

统一使用 `AjaxResult` / `TableDataInfo` 响应结构。

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/chromatin/model/list` | `chromatin:task:list` | 返回正常状态模型列表 |
| GET | `/chromatin/task/list` | `chromatin:task:list` | 分页列表；支持 taskName 模糊、cellLine、status、创建时间范围；普通用户强制仅本人 createBy |
| GET | `/chromatin/task/uuid` | `chromatin:task:add` | 生成新的 16 位任务 UUID |
| GET | `/chromatin/task/{taskId}` | `chromatin:task:query` | 任务详情（校验本人/管理员数据权限） |
| POST | `/chromatin/task` | `chromatin:task:add` | 新增任务；按 taskId 幂等（已存在则返回已有任务）；任务名为空时后端默认 `细胞系-yyyyMMdd预测任务`；校验 fileUrl 与 FASTA 后缀；默认待执行 |
| PUT | `/chromatin/task` | `chromatin:task:edit` | 编辑任务名称、模型 ID；进行中/已取消不可编辑 |
| PUT | `/chromatin/task/execute/{taskId}` | `chromatin:task:execute` | 待执行/已完成可执行；置进行中、清空旧指标，异步等待 10~20 秒后写入模拟指标并置已完成（代码中写 TODO 待接入真实推理） |
| PUT | `/chromatin/task/cancel/{taskId}` | `chromatin:task:cancel` | 仅进行中可终止，置已取消 |
| DELETE | `/chromatin/task/{taskIds}` | `chromatin:task:remove` | 批量删除；进行中任务拒绝删除；校验本人/管理员 |
| GET | `/chromatin/task/stats` | `@ss.hasRole('admin')` | 按 modelName/cellLine 返回任务数、平均 ACC/MCC/F1/AUPRC（仅统计已完成任务） |
| GET | `/chromatin/node/list` | `chromatin:node:list` | 查询服务器节点列表及每个节点部署的模型 |
| PUT | `/chromatin/node/status` | `@ss.hasRole('admin')` | 管理员修改节点状态（0活跃 1繁忙 2停止维护） |

公告不新增后端接口：复用现有 `/system/notice/list`、`/system/notice/{noticeId}`、`/system/notice/markRead` 等接口（`list` 需要 `system:notice:list` 权限）；普通角色通过「系统公告」菜单获得 `system:notice:list` 权限，前端复用现有 `src/views/system/notice/index.vue` 页面并隐藏管理操作。

补充说明：
- 普通用户数据隔离在 Service 层统一校验（`SecurityUtils.isAdmin()` / `SecurityUtils.getUsername()`）。
- 模拟执行使用已有 `AsyncManager.me().execute(TimerTask)` 定时线程，不新增依赖；`finishTask` SQL 带 `status='1'` 条件，避免已取消任务被回写。
- 用户数、在线用户数 Dashboard 直接调用现有 `/system/user/list` 与 `/monitor/online/list` 的 `total`（管理员登录拥有权限）；接口异常时前端使用 mock 兜底并标注 TODO。

#### 1.3 SQL 脚本与执行

- 新增 `sql/upgrade/20261231_prediction_task.sql`：创建 `cp_model`、`cp_predict_task`，初始化模型数据，调整菜单，授权普通角色。
- 同步更新 `sql/ry_20260417.sql`（追加新表、模型数据、菜单/角色授权变更），保证新库初始化即可用。
- 菜单调整内容：
  - `sys_menu` id=1 改名「系统工作台」；
  - id=108（日志管理）改为一级菜单「日志中心」，parent_id=0，order_num=4，操作日志/登录日志保持挂在 108 下；
  - 新增一级页面菜单「预测工作台」（2001，parent_id 0，path `predict/task`，组件 `predict/task/index`，权限 `chromatin:task:list`）；不再保留旧的独立预测工作台页面/菜单；单子菜单不保留「目录+子菜单」嵌套结构；
  - 新增一级页面菜单「服务器节点」（2004，parent_id 0，path `predict/node`，组件 `predict/node/index`，权限 `chromatin:node:list`）；
  - 新增一级页面菜单「系统公告」（2006，parent_id 0，path `announcement`，组件复用 `system/notice/index`，权限 `system:notice:list`）；
  - 新增预测任务按钮权限 2007~2012：`chromatin:task:query/add/edit/remove/execute/cancel`；
  - 普通角色 role_id=2 清空旧授权，仅授权 2000~2012。
- 脚本落盘后再连接本地 MySQL（ry-vue）执行 `20261231_prediction_task.sql`，并核对表与菜单数据。

### 2. 前端（`Chromatin_Predict_UI`）

#### 2.1 API 封装

- `src/api/predict/model.js`：`listModel`
- `src/api/predict/task.js`：`listTask`、`getTask`、`getTaskUuid`、`addTask`、`updateTask`、`delTask`、`executeTask`、`cancelTask`、`getTaskStats`
- 公告直接复用现有 `src/api/system/notice.js` 与 `src/views/system/notice/index.vue`，不新增公告 API。

#### 2.2 页面与组件

| 文件 | 说明 |
|---|---|
| `src/views/index.vue` | 重写为 Dashboard（仅管理员）：顶部指标卡片（用户数、在线用户数、预测任务数、平均 ACC、平均 MCC、平均 F1、平均 AUPRC）；右侧分段筛选栏（模型：全部/SDP-ChroNet/SDP-BERT/SDP-MATT；细胞系：全部/K562/IMR90/GM12878；**默认全部**）；筛选变化重新请求任务统计；用户数/在线数复用现有接口，失败时 mock 兜底 |
| `src/views/predict/task/index.vue` | **预测工作台**（原任务列表改名）：筛选（任务名称、细胞系、状态、创建时间）、分页、完整任务 UUID（等宽字体）、名称、状态标签、创建时间、创建人、操作（执行、更多：编辑/删除；进行中：终止）；右上角「新建任务」；有进行中任务时每 2 秒静默轮询，销毁时清理定时器；原首页的交互式预测工作台不再保留 |
| `src/views/predict/task/components/TaskCreateDialog.vue` | 两步新建弹窗：第一步细胞系单选卡片（K562/IMR90/GM12878）；第二步任务名（占位默认值 `细胞系-yyyyMMdd预测任务`）、模型下拉（来自 `/chromatin/model/list`，默认 SDP-ChroNet）、FASTA 拖拽上传（扩展名校验失败弹窗提示「需要 FASTA 格式的文件」）；右下角「创建」「创建并预测」；进入第二步时调用 `/chromatin/task/uuid` 获取幂等 UUID；关闭/取消重置表单 |
| `src/views/predict/task/components/TaskEditDialog.vue` | 编辑弹窗：仅任务名称和模型，提交 PUT `/chromatin/task` |
| `src/views/predict/task/detail.vue` | 任务详情页：基本信息卡片、ACC/MCC/F1/AUPRC 四个指标卡片、复用的 ROC / 性能图表（echarts，浅色主题新配色）；曲线数据在接口返回前按指标生成演示数据并写 TODO |
| `src/views/predict/node/index.vue` | 服务器节点列表（后端 `/chromatin/node/list`）：节点名称、地址、部署模型标签、状态（活跃/繁忙/停止维护）、GPU/显存占用、更新时间；管理员可通过操作列修改节点状态 |
| `src/views/system/notice/index.vue`（复用改造） | 系统公告只读复用：保留现有列表与详情抽屉（点击标题查看公告详情）；普通用户隐藏新增/修改/删除按钮、操作人员筛选、创建者列与表格勾选列、工具栏；管理员保持原通知公告管理功能不变 |

#### 2.3 路由、菜单与角色

- 后端动态菜单提供 `predict/task/index`（预测工作台）、`predict/node/index`（服务器节点）两个页面，以及复用 `system/notice/index` 的「系统公告」入口；旧的 `predict/workbench/index` 不再存在。
- `src/router/index.js` 的 `dynamicRoutes` 增加隐藏详情路由：`/predict/task-detail/:taskId`，权限 `chromatin:task:query`，`meta.activeMenu: '/predict/task'`。
- 普通用户隐藏首页与 Dashboard：
  - `store/modules/permission.js` 生成 `sidebarRouters` 时，对非 `admin` 角色过滤掉常量路由中的首页项；
  - `src/permission.js` 路由守卫对非 `admin` 访问 `/index`（含 `/` 重定向）时统一跳转到 `/predict/task`（预测工作台，即原任务列表）。

#### 2.4 样式与规范

- 所有新页面复用 `.app-container` 白卡片规范与现有设计 token（`#F5F6FA` / `#FFFFFF` / `#E8EAF0` / `#4F46E5` / `#F0EEFF` / `#1F2329` / `#646A73`），不新增硬编码旧蓝色；按钮为主按钮实心、次要按钮白底细边框。
- 图表配色使用主色 `#4F46E5` + 中性灰，不使用旧版深色背景。

### 3. 测试与验证

- 新增前端单元测试 `tests/unit/predict.spec.js`：覆盖细胞系/模型常量、默认任务名格式、状态文案映射、UUID 格式校验等纯函数（常量与辅助函数放在 `src/utils/predict.js`）。
- 前端：`npm run lint`、`npm test`、`npm run build:prod` 均需通过。
- 后端：`mvn -q clean package -DskipTests`（若本地后端进程占用 jar，先使用 `mvn -q -DskipTests compile` 或请用户停止进程后完整打包）；启动后端后对任务 CRUD、执行/终止、模型列表、统计、公告接口做接口冒烟。
- SQL：执行 `sql/upgrade/20261231_prediction_task.sql` 后检查 `cp_model` 初始化数据、`cp_predict_task` 表、菜单与 role_menu 授权。

## 改动模块

后端仓库 `Chromatin_Predict_System`（分支 `feature/prediction-task`）：
- `ruoyi-admin/src/main/java/com/chromatin/**`：domain / mapper / service / impl / controller（新增；含任务、模型、服务器节点接口；不包含公告 Controller，公告复用现有接口）
- `ruoyi-admin/src/main/resources/mapper/chromatin/*.xml`（新增）
- `ruoyi-admin/src/main/resources/application.yml`：`typeAliasesPackage` 追加 `com.chromatin.**.domain`
- `ruoyi-framework/.../config/ApplicationConfig.java`：`@MapperScan` 追加包路径
- `sql/upgrade/20261231_prediction_task.sql`（新增）
- `sql/ry_20260417.sql`：同步新表、初始化模型、菜单与角色授权（追加/调整）
- `doc/Agent.md`：已补充方案与 SQL 约束

前端仓库 `Chromatin_Predict_UI`（分支 `feature/prediction-task-platform`）：
- `src/api/predict/{task,model}.js`
- `src/utils/predict.js`、`tests/unit/predict.spec.js`
- `src/views/index.vue`（重写 Dashboard；原交互式预测工作台不再保留）
- `src/views/predict/task/index.vue`（预测工作台/任务列表）、`src/views/predict/task/detail.vue`、`src/views/predict/task/components/TaskCreateDialog.vue`、`src/views/predict/task/components/TaskEditDialog.vue`
- `src/views/predict/node/index.vue`、`src/views/system/notice/index.vue`（只读复用改造）
- `src/router/index.js`、`src/permission.js`、`src/store/modules/permission.js`
- `AGENTS.md`（已补充约束）

## 预期效果

- 管理员登录后首页为 Dashboard，可按模型/细胞系筛选查看任务数与平均 ACC/MCC/F1/AUPRC，同时展示用户数、在线用户数。
- 管理员与普通用户均可使用「预测任务 > 预测工作台」：新建任务两步弹窗、任务列表筛选/分页、执行（10~20 秒后变已完成）、编辑、删除确认、终止进行中任务；普通用户仅见本人任务，登录后默认落在预测工作台（原任务列表）。
- 任务详情展示四项指标与浅色主题图表；服务器节点列表展示数据库中的节点与部署模型（初始为本机电脑/活跃），管理员可修改节点状态；系统公告复用通知公告页面，普通用户只读查看。
- 普通用户侧边栏仅显示预测任务、服务器节点、系统公告三个一级菜单；管理员可见系统工作台、日志中心及其他后台菜单。

## 潜在风险及应对

- **后端 jar 被占用导致 clean 失败**：已尝试 clean 时发现 `ruoyi-admin/target/ruoyi-admin.jar` 被占用（可能本地后端正在运行）；编译验证可先用 `compile`，完整打包前请确认是否停止本地后端。
- **MyBatis 包扫描/别名配置**：新增 `com.chromatin.**.mapper`、`com.chromatin.**.domain` 配置已加入，需编译与启动验证；若别名解析失败可在 XML 使用全限定类名。
- **普通用户首页隐藏**：涉及路由守卫与侧边栏路由过滤，需要验证普通角色登录后落地页与菜单；若过滤异常回滚 permission 相关两处改动即可。
- **mock 执行与轮询**：前端定时器与后端异步任务都需要在销毁/取消场景正确处理，轮询只保留进行中任务，组件销毁清理。
- **SQL 双重维护**：初始化脚本与增量脚本内容可能不一致；以增量脚本为主并同步初始脚本，执行后核对。
- **已有未提交后端草稿**：当前后端分支已有部分按本方案预写的代码（`com.chromatin`、配置、增量 SQL）尚未提交，确认本方案后将按方案核对/补齐并验证，不会改动本方案以外模块。

## 不重复造轮子核对

- 复用后端 `CommonController` `/common/upload` 文件上传、`AsyncManager` 异步执行、`BaseController`、`AjaxResult`/`TableDataInfo`、`SecurityUtils`、`ISysNoticeService`（只读公告复用）。
- 复用前端 `Pagination`、`RightToolbar`、`el-upload`、`el-dialog`、`el-table`、现有 `request.js` 与 `api/monitor/online.js`、`api/system/user.js`；复用旧首页 echarts 图表配置（调整配色）。
- 不新增后端或前端第三方依赖。

## 最小化改动说明

- 不改动受保护资产（SecurityConfig、security/**、PermissionService 等）与 `sys_*` 表结构；新增业务表使用 `cp_` 前缀。
- 不改变现有业务接口；原首页交互式预测工作台不再保留，首页改为 Dashboard，任务提交统一走预测工作台的「新建任务」两步弹窗。
- 不做 P2 的真实推理、节点绑定、失败状态与完整图表数据接口；代码中以 TODO 标注。
