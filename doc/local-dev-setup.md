# 本地启动清单（前后端）

> 适用仓库：前端 `Chromatin_Predict_UI` + 后端 `Chromatin_Predict_System`（RuoYi-Vue 3.9.2，Spring Boot 4.0.3 / Vue 2 + Vue CLI 4）。
> 以下内容基于 2026-12-30 在本机（Windows 11）实际跑通的结果整理。**给 AI 的执行顺序：按「0 → 5」逐项检查，已满足的跳过，未满足的按命令执行。**

---

## 0. 路径与版本速查

| 项 | 值 |
|---|---|
| 前端目录 | `C:\projects\graduation\Chromatin_Predict_UI` |
| 后端目录 | `C:\projects\graduation\Chromatin_Predict_System` |
| 后端入口 | `ruoyi-admin\target\ruoyi-admin.jar`（8080） |
| 前端 dev server | `http://localhost:80/`（`/dev-api` 代理到 8080） |
| 登录账号 | `admin / admin123` |
| JDK | `C:\env\OpenJDK21\jdk-21.0.13+9`（JDK 21，满足 pom 的 17+） |
| Maven | 无全局 `mvn`，用 IDEA 内置：`C:\software\IDEA\plugins\maven-plugin\lib\maven3\bin\mvn.cmd` |
| MySQL | `C:\software\mysql-8.4.11-winx64`，端口 3306，root 密码 `root` |
| Redis | `C:\software\Redis-5.0.14.1`，端口 6379，无密码 |
| 日志目录 | `C:\Users\wuyuan5\AppData\Local\Temp\chromatin-logs\` |

---

## 1. 前置准备检查

### 1.1 Node.js（前端必须 Node 16）

- 本机有 **fnm 1.39.0**（`fnm.exe` 在 WinGet Links），默认版本是 Node 26，**不能直接跑本项目**（Vue CLI 4 / webpack 4 会报 OpenSSL 错误）。
- 已手动安装 Node **v16.20.2** 到 fnm 目录：
  `C:\Users\wuyuan5\AppData\Roaming\fnm\node-versions\v16.20.2\installation`
- ⚠️ `fnm install 16.20.2` 在本机会报 `拒绝访问 (os error 5)`；如丢失该版本，手动恢复：
  ```powershell
  curl.exe -L -o "$env:TEMP\node16.zip" https://npmmirror.com/mirrors/node/v16.20.2/node-v16.20.2-win-x64.zip
  # 解压到 %APPDATA%\fnm\node-versions\v16.20.2\installation（Zip 内目录改名为 installation）
  ```
- Git Bash 里 fnm 未初始化，需先执行：
  ```bash
  eval "$(fnm env --use-on-cd --shell bash)"
  fnm use 16.20.2
  ```
  或直接用 PowerShell（其 profile 已自动加载 fnm）。
- 检查：`node -v` 应输出 `v16.20.2`，`npm -v` 为 `8.19.4`。
- 建议在前端根目录放 `.node-version`（内容 `16.20.2`），配合 `--use-on-cd` 自动切换。

### 1.2 前端依赖

```bash
cd /c/projects/graduation/Chromatin_Predict_UI
# 确认 node 为 16 后：
npm install --registry=https://registry.npmmirror.com --no-audit --no-fund
```
- 判断是否已装：`ls node_modules`（已装约 1479 个包）。
- 仓库无 `package-lock.json`（被 .gitignore 忽略），属正常现象。

### 1.3 后端工具链

- 检查 `java -version`（`JAVA_HOME` 已指向 OpenJDK21）。
- 无全局 `mvn` 时直接调用 IDEA 内置的 `mvn.cmd`。

---

## 2. 启动中间件（MySQL / Redis）

两者都不是 Windows 服务，默认**未运行**，需手动启动。检查端口：
```bash
netstat -ano | grep LISTENING | grep -E ":3306|:6379"
```

### 2.1 启动 MySQL
```powershell
Start-Process -FilePath 'C:\software\mysql-8.4.11-winx64\bin\mysqld.exe' `
  -ArgumentList '--defaults-file=C:\software\mysql-8.4.11-winx64\my.ini' `
  -WindowStyle Hidden `
  -RedirectStandardOutput 'C:\Users\wuyuan5\AppData\Local\Temp\chromatin-logs\mysql.out.log' `
  -RedirectStandardError  'C:\Users\wuyuan5\AppData\Local\Temp\chromatin-logs\mysql.err.log'
```
（如日志目录不存在先 `mkdir`。）

> 注意：`start-mysql.bat` 里的注释写 root/root，实际 root 密码就是 `root`。`application-druid.yml` 里写的 `password` 是错的，见第 3 步覆盖方式。

### 2.2 首次启动的数据库初始化（新 clone 必做）

```bash
cd /c/software/mysql-8.4.11-winx64
# 检查 ry-vue 是否存在
./bin/mysql.exe -uroot -proot -e "show databases like 'ry-vue'"
# 不存在则创建并导入（两个 SQL 都要）
./bin/mysql.exe -uroot -proot -e "CREATE DATABASE IF NOT EXISTS \`ry-vue\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;"
./bin/mysql.exe -uroot -proot --default-character-set=utf8mb4 ry-vue -e "source C:/projects/graduation/Chromatin_Predict_System/sql/ry_20260417.sql"
./bin/mysql.exe -uroot -proot --default-character-set=utf8mb4 ry-vue -e "source C:/projects/graduation/Chromatin_Predict_System/sql/quartz.sql"
```
- 校验：`mysql.exe -uroot -proot -e "select user_name from \`ry-vue\`.sys_user limit 3"` 应返回 `admin`、`ry`。

### 2.3 启动 Redis
```powershell
Start-Process -FilePath 'C:\software\Redis-5.0.14.1\redis-server.exe' `
  -ArgumentList 'C:\software\Redis-5.0.14.1\redis.windows.conf' `
  -WorkingDirectory 'C:\software\Redis-5.0.14.1' -WindowStyle Hidden `
  -RedirectStandardOutput 'C:\Users\wuyuan5\AppData\Local\Temp\chromatin-logs\redis.out.log' `
  -RedirectStandardError  'C:\Users\wuyuan5\AppData\Local\Temp\chromatin-logs\redis.err.log'
```
校验：`C:\software\Redis-5.0.14.1\redis-cli.exe ping` 返回 `PONG`。

---

## 3. 构建并启动后端（8080）

```bash
cd /c/projects/graduation/Chromatin_Predict_System
export JAVA_HOME="C:\\env\\OpenJDK21\\jdk-21.0.13+9"
"/c/software/IDEA/plugins/maven-plugin/lib/maven3/bin/mvn.cmd" -B -DskipTests package
```
> 产物：`ruoyi-admin\target\ruoyi-admin.jar`。Maven 走阿里云镜像，首次会下载依赖。

启动（**必须带两个覆盖参数**，否则数据源密码错误 / 上传目录不存在）：
```powershell
Start-Process -FilePath 'C:\env\OpenJDK21\jdk-21.0.13+9\bin\java.exe' `
  -ArgumentList '-jar','C:\projects\graduation\Chromatin_Predict_System\ruoyi-admin\target\ruoyi-admin.jar',`
    '--spring.datasource.druid.master.password=root',`
    '--ruoyi.profile=C:/Users/wuyuan5/AppData/Local/Temp/ruoyi-uploadPath' `
  -WorkingDirectory 'C:\projects\graduation\Chromatin_Predict_System' -WindowStyle Hidden `
  -RedirectStandardOutput 'C:\Users\wuyuan5\AppData\Local\Temp\chromatin-logs\backend.out.log' `
  -RedirectStandardError  'C:\Users\wuyuan5\AppData\Local\Temp\chromatin-logs\backend.err.log'
```
- 覆盖说明：
  - `application-druid.yml` → `spring.datasource.druid.master.password: password`，本机实际为 `root`。
  - `application.yml` → `ruoyi.profile: D:/ruoyi/uploadPath`，本机无 D 盘；需先 `mkdir` 上述临时目录。
- 校验：日志出现 `若依启动成功` / `Started RuoYiApplication`，且 `netstat -ano | grep LISTENING | grep ":8080"` 有监听。
- 接口自检：`curl -s http://localhost:8080/captchaImage | head -c 100` 返回 `{"msg":"操作成功",...}`。

---

## 4. 启动前端（80）

```powershell
$env:Path = 'C:\Users\wuyuan5\AppData\Roaming\fnm\node-versions\v16.20.2\installation;' + $env:Path
Start-Process -FilePath 'cmd.exe' `
  -ArgumentList '/c','npm run dev > C:\Users\wuyuan5\AppData\Local\Temp\chromatin-logs\frontend.log 2>&1' `
  -WorkingDirectory 'C:\projects\graduation\Chromatin_Predict_UI' -WindowStyle Hidden
```
- 端口 80 来自 `vue.config.js`（`process.env.port || npm_config_port || 80`）；被占用时可 `set port=8081`（cmd）或 `port=8081 npm run dev`（bash）。
- 编译约 20s，日志出现 `Compiled successfully` / `App running at: http://localhost:80/`。
- `devServer.open: true` 会自动打开浏览器。
- 代理：`/dev-api` → `http://localhost:8080`（`vue.config.js` 中 `baseUrl`）。

---

## 5. 整体验收

```bash
curl -s -o /dev/null -w "frontend: %{http_code}\n" http://localhost/
curl -s -o /dev/null -w "backend : %{http_code}\n" http://localhost:8080/captchaImage
curl -s http://localhost/dev-api/captchaImage | head -c 80
```
- 期望：frontend `200`、backend `200`、代理返回 `{"msg":"操作成功",...}`。
- 浏览器访问 `http://localhost:80/`，用 `admin / admin123` 登录（登录页有数学验证码）。

---

## 常见问题速查

| 现象 | 原因 / 处理 |
|---|---|
| webpack 报 `ERR_OSSL_EVP_UNSUPPORTED` | 用了 Node 17+；切到 Node 16.20.2 |
| 后端启动报数据库连接失败 / Access denied | 没带 `--spring.datasource.druid.master.password=root`，或 MySQL 没启动 |
| 后端启动报 Redis 连接失败 | Redis 没启动（6379） |
| 后端报 `Table 'ry-vue.xxx' doesn't exist` | 未导入 `ry_20260417.sql` / `quartz.sql` |
| 登录页验证码接口 500 / 无法连接 | 后端 8080 未启动 |
| 文件上传失败 | `ruoyi.profile` 指向的目录不存在（默认 D 盘）；用覆盖参数或改配置为实际路径 |
| 前端 80 端口被占用 | 换端口启动（见第 4 步） |
| Git Bash 里 `node` 不存在 | 执行 `eval "$(fnm env --use-on-cd --shell bash)"`，或用 PowerShell |
| `fnm install` 报 os error 5 | 手动下载 zip 解压到 `%APPDATA%\fnm\node-versions\v16.20.2\installation` |
