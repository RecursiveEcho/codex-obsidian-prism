# Codex Prism

在 macOS 官方 Codex 桌面端使用 Obsidian Prism 的壁纸、光效和像素伙伴。用单独的启动器打开，右侧点菱形按钮，或按 **⌥⇧P** 调整外观。原版应用的签名、文件和升级机制保持原样。

基于 [@RMvdesi](https://github.com/RMvdesi) 的 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)，采用 [GPL-3.0-only](LICENSE)。这是独立社区移植，与 OpenAI、Google 及上游作者没有官方关联。保留 [NOTICE](NOTICE) 和 [第三方声明](THIRD_PARTY_NOTICES.md)。

## 使用前请了解

独立窗口使用单独的 Electron 数据目录，仍可能共用原来的 Codex 账号、项目和会话。启动器会给这个进程启用随机端口的本机调试连接，用于加载外观。本机其他程序可能通过这个端口访问或控制窗口。请只在自己信任的电脑上运行。完全退出该实例才会关闭端口。

安装前可检查 [启动与连接代码](prism.mjs)、[渲染逻辑](render.js) 和 [启动器安装脚本](install.zsh)。日常启动不从网上下载或执行主题代码。没有安装系统自启动项，安装也不会创建个人自动化。

## 安装与打开

需要 macOS、Node.js 24 或更新版本、Git 和已登录的官方 Codex。代码在 26.1209.32027 版客户端验证过。将应用安装在 `/Applications` 中。固定 Dock 入口还需 Apple 命令行开发者工具提供的 Swift。

```zsh
git clone https://github.com/RecursiveEcho/codex-obsidian-prism.git
cd codex-obsidian-prism
./install.zsh
open "$HOME/Applications/Codex Prism.app"
```

启动器引用这个目录，请保留它。移动目录或更换 Node.js 安装位置后，重新运行安装命令。在 Mac 上同时安装反重力和 Obsidian Prism 时，首次使用会读取本机已启用的图片及部分动效偏好。其他情况下使用内置渐变。两种情况都可以在「壁纸」里选自己的文件。

可选运行 `swift dock.swift install`。它只替换已固定的官方应用入口，记录原项目以便恢复。如果原来没有固定它，则追加到 Dock 末尾。此操作会刷新 Dock 一次。运行时 macOS 可能另显示一个官方应用图标，下次从固定的 **Codex Prism** 进入。强制刷新页面或新开窗口后，可再点一次启动器。

## 面板

| 入口 | 可以做什么 |
| --- | --- |
| 伙伴 | 选择小蟹、紫猫、小龙、蓝鲸和迷你蟹。切换领队、冬装、输入响应、11 种场景摆件与自动模式。可在输入框上方拖动、抛出、叠放。长按抚摸，右键喂甜甜圈，Option 加单击喂咖啡。 |
| 外观 | 黑曜石、暖炭灰、日光水晶和雪花石膏。切换光谱、亮度、光晕、首页与会话涟漪、减少动态效果。 |
| 壁纸 | 选择图片或静音循环视频。调节取景、填充、不透明度、曝光、颗粒和阅读区柔焦。图片使用 WebGL 2，视频与 GIF 使用原生媒体层。 |
| 工作区 | 调整侧栏、输入框和设置页透明度、字体、连字、气泡和滚动。模型菜单可选列表、网格或立体键帽，保留 Codex 原生推理强度控件和实际可选模型。 |
| 图鉴 | 上游羁绊面板、等级与 18 个互动条目。部分条目依赖原宿主事件，当前不会全部解锁。 |

设置自动保存在独立窗口的本机存储。自选媒体保存在该实例的 IndexedDB，选择「还原默认壁纸」会移除这份媒体副本。若要重新读取反重力设置，运行 `node prism.mjs on`，并在面板中恢复默认。拖拽沿用原版舞台范围和落地动画，角色会继续走动。

## 还原

- 关闭当前美化可双击 `恢复外观.command` 或运行 `node prism.mjs off`。配置保留，调试端口在该实例退出时关闭。
- 恢复 Dock 原位置可运行 `swift dock.swift restore`。脚本读取 `~/Library/Application Support/Codex Prism/original-dock-tile.plist`，只处理本启动器的条目。
- 查看状态用 `node prism.mjs status` 与 `swift dock.swift status`。启动日志位于 `~/Library/Logs/Codex-Prism.log`。启动失败时仍可从「应用程序」打开官方客户端。

## 核验与跟进上游

```zsh
node test.mjs
node verify.mjs --verify
node sync.mjs
```

第一条校验模块摘要、32 种伙伴组合、源码加载和版本比较。第二条仅供本机验证，会在专用 `Verification` 目录启动一个真实的后台 Codex 实例，检查拖拽、输入框命中、面板、保存、设置页透明度和卸载。只在该测试实例执行交互，不发送消息，最后退出该进程。测试使用中英文桌面界面。第三条比较 [上游标签](https://github.com/RMvdesi/obsidian-prism/tags) 和 [本地锁定版本](upstream.json)，包括测试版。

运行 `node sync.mjs --stage` 可把候选代码、校验清单、许可文件和变更日志提取到临时目录。它不会执行候选代码或改写当前安装。检查上游变更及新增权限，逐文件比对后，在干净的候选目录更新 `upstream/`、`upstream.json` 和许可文件。重新适配有变化的宿主接口，在候选目录运行以上测试，确认通过后再合入。若标签被改写、哈希校验失败或测试不通过，保留上一个已验证版本。

### 移植范围 · 2026-12-13

`upstream/` 保留原始发布标签中的十个前端模块，文件未经修改。移植层新增了 Codex 启动与实例识别、设置面板、原生页面样式、独立偏好与媒体存储、互动事件映射、Dock 管理和验证脚本。当前实现按 Codex 的原生界面适配，未接入反重力专属的配额和上下文遥测、思考翻译服务、完整 3D 选模控制台、Steam 场景引擎或其工作台扩展。不会模拟这些数据或替用户选择模型。
