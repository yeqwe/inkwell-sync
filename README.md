# Inkwell Sync for Obsidian

把 Obsidian Vault 与自建 Inkwell（[inkwell.ydxu.workers.dev](https://inkwell.ydxu.workers.dev)）双向同步的社区插件。
插件 ID：`inkwell-sync`，版本 `0.3.0`，最低 Obsidian `1.5.0`。

## 功能

- **Obsidian 原生极简界面**：同步面板、任务面板、弹窗与设置页统一使用 Obsidian 主题变量和细边框样式，移除渐变/高光/阴影；默认亮暗色与第三方主题下保持一致
- **本地新笔记自动上传**：无需手动操作，同步时自动检测未关联的本地 Markdown 笔记并上传为 Inkwell 新笔记（同名远端笔记先按路径关联，避免重复）；新建保存后自动触发同步
- **自适应同步**：默认按基础间隔轮询（最小 15 秒）；连续无变更自动退避到 2 分钟、最多 5 分钟；应用进入后台或断网时暂停轮询，回到前台或恢复网络后立即补同步；连续失败自动指数退避
- **能力协商，尽量减少插件更新**：同步前读取服务端 `/api/v1/sync/capabilities`（缓存 12 小时）并按协议范围/功能开关自动适配；服务端新增兼容功能无需升级插件，只有协议不兼容或低于服务端最低版本时才暂停同步并提示更新
- **增量同步**：按远程变更游标拉取 + 本地保存 1.5 秒防抖推送；支持离线改名/移动恢复（`inkwell_id` frontmatter 标识 + 内容指纹基线）
- **三路冲突合并**：基于 Inkwell 版本历史做 3-way merge，无法自动合并时生成带设备名的冲突副本
- **版本历史**：查看当前笔记的远程版本时间线，另存命名版本；侧栏时间线按当前笔记版本缓存，仅版本变化或手动刷新时重新读取
- **附件自动上传**：推送前扫描笔记引用的本地附件，按 Inkwell 图床设置上传（GitHub / Telegram / 本地 R2），远程媒体以完整 `https://` URL 保留在笔记中；默认远程完整链接模式不再每轮读取附件目录
- **任务面板**：远程 Inkwell 任务（CRUD / 完成 / 艾宾浩斯复习 / 回收站）；同步面板右上角提供紧凑的「任务」入口
- **同步面板**：紧凑状态头部、最近变更、版本历史、同步记录
- **可靠的待办队列**：待推送笔记、待删除队列持久化到插件数据，重载后继续；远端单条变更处理失败不会推进同步游标
- 删除走回收站，服务端墓碑删除本地文件前有防误删保护

## 安装

### BRAT（推荐，自动更新）

1. 安装社区插件 [BRAT](https://github.com/TfTHacker/obsidian42-brat)
2. 打开 BRAT：`Add Beta plugin` → 输入 `yeqwe/inkwell-sync`
3. 在社区插件列表启用 **Inkwell Sync**

> 从旧版本升级：在 BRAT 中更新到 `0.3.0`（或手动覆盖文件）并重启 Obsidian 一次。

### 手动安装

从 [Releases](../../releases/latest) 下载 `main.js`、`manifest.json`、`versions.json`，放入：

```
<vault>/.obsidian/plugins/inkwell-sync/
```

然后在 Obsidian 设置 → 第三方插件 启用。

> 请勿与 Remotely Save 同时对同一 Vault 开启自动同步。

## 首次配置

在 Inkwell 网页端 **设置 → Obsidian 同步** 生成访问令牌（`ink_pat_` 开头，需 `notes:read/write/delete` + `media:write` 权限），然后到 Obsidian **设置 → Inkwell Sync**：

| 设置项 | 说明 |
| --- | --- |
| 服务器地址 | Inkwell 站点地址，如 `https://inkwell.ydxu.workers.dev` |
| 访问令牌 | 上面生成的 `ink_pat_` 令牌 |
| 设备名称 | 用于命名冲突副本（如 Desktop / iPhone） |
| 自动同步 | 打开期间自动同步；本地保存后 1.5 秒防抖推送；新建的本地笔记会自动检测并上传 |
| 基础同步间隔（秒） | 最小 15 秒；开启自适应同步时会按空闲/失败/前后台自动延长或暂停 |
| 自适应同步 | 默认开启；关闭后始终按基础间隔轮询 |
| 同步本地附件 | 推送前自动上传本地图片/附件 |
| 附件上传范围 | 全部 / 仅图片 |
| 附件大小上限 | 超过则跳过并提示 |
| 附件保留远程完整链接 | 远程媒体不下载到 `assets/`，保留完整 `https://` URL |

设置页显示 **版本与兼容性**（当前插件版本、服务端协议/能力、可选更新或必须更新提示），可手动点击「检查兼容性」。

首次接入已有 Vault 时按路径 adopt 本地文件为基线（不覆盖远端内容），元数据先拉、正文按需获取；未关联的本地笔记会在同步时自动检测并上传。

## 命令

- 打开 Inkwell 同步面板 (`open-panel`)
- 打开 Inkwell 任务面板 (`open-tasks`)
- 立即同步 (`sync-now`)
- 查看当前笔记的 Inkwell 版本历史 (`version-history`)
- 保存当前笔记为命名版本 (`save-named-version`)

## 从源码构建

```bash
npm install
npm run build   # 校验版本元数据并输出 obsidian-plugin/main.js
```

目录结构：

```
obsidian-plugin/
  src/          # 插件源码（esbuild 打包入口 src/main.ts；sync-policy.ts 为自适应调度策略）
  main.js       # 构建产物（已提交，便于直接安装/发布）
  manifest.json
  versions.json
shared/         # 与 Inkwell 共享的纯函数/类型（frontmatter、files、task-types、types、sync-protocol）
scripts/
  build-plugin.mjs
```

修改源码后运行 `npm run build`，把 `obsidian-plugin/main.js` 同步到 Vault 的 `.obsidian/plugins/inkwell-sync/` 并**完全重启 Obsidian**。

## 说明

- 本插件依赖自建 Inkwell 服务端，不是通用同步工具；默认服务器地址只是示例。
- 发布包为无外部运行依赖的单个 `main.js`；第三方编译期依赖仅 `yaml`、`diff`。
- 服务端需提供 `/api/v1/sync/capabilities` 以启用能力协商；旧版服务端（404）自动按兼容模式同步。
