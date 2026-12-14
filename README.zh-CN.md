# agent-config

[English](README.md) | **简体中文**

我的 Agent 配置与工作流集合，包含本地维护的 skills、MCP 配置、hooks 和
部分 Codex 偏好，并记录第三方上游来源。主要使用环境是 Windows 上的 Codex。
仓库还提供 Antigravity 适配，Linux 版使用 Serena MCP，Windows 版通过原生插件
接入 Serena MCP、hooks 和 Context Mode。其他客户端尚未验证。

## 包含内容

| 组件 | 用途 | 收录方式 |
| --- | --- | --- |
| [回答风格](instructions/response-style.md) | 直接回答，指出具体错误，说明不确定之处 | 将四条英文规则复制到自定义指令或现有的 Agent 指令文件中 |
| [Commit Message](docs/commit-message.md) | 只读检查 Git 修改并生成提交消息 | 收录本地维护的 skill |
| [Project Hygiene](skills/project-hygiene/SKILL.md) | 优先遵守项目约定，整理文件、清理临时产物，并返回文件变更与保留清单 | 收录本地维护的英文 skill |
| [Serena MCP（Codex）](adapters/codex/serena.example.toml) | 在 Codex 中使用上游 Serena 提供语义代码工具 | 收录配置片段，上游单独安装 |
| [Serena MCP（Linux 上的 Antigravity）](adapters/antigravity/mcp_config.example.json) | 使用 Serena 的 `antigravity` 上下文提供语义代码工具 | 收录 JSON 配置片段，需单独安装 Serena |
| [Serena hooks](hooks/serena/README.md) | UTF-8 包装与 Codex 生命周期、提醒事件接线 | 收录包装脚本，策略仍由上游实现 |
| [Context Mode](docs/setup.md#context-mode-on-windows) | 在本地处理和检索大量命令输出，可与 Serena 搭配使用 | 可选 Codex 插件，从上游插件市场单独安装；收录 [Antigravity 适配层](adapters/antigravity/context-mode/README.md) |
| [Antigravity 适配](adapters/antigravity/README.md) | 在 Linux 上配置 Serena MCP，或在 Windows 上通过原生插件接入 Serena MCP、hooks 和 Context Mode | 收录本地适配文件，上游组件单独安装 |
| [Codex 偏好](adapters/codex/preferences.example.toml) | 部分模型、记忆和工作流偏好 | 可选配置片段 |
| [第三方组件目录](docs/catalog.md) | 本地使用的 skills 和客户端管理的插件 | 登记来源与状态，不打包第三方内容 |

## 开源范围与来源

仓库自行维护的代码、配置和文档采用 [MIT 许可证](LICENSE)。这不改变第三方
skills、服务器、插件和素材的许可；各组件仍遵循自己的条款，详见
[第三方声明](THIRD_PARTY_NOTICES.md)。

[`manifest.json`](manifest.json) 记录上游仓库、子目录、已确认的版本、个人修改和
验证范围。无法确定的版本明确保留为未知。单个 `SKILL.md` 与上游匹配，不代表
所有配套素材均一致。本地 `docx` 的许可证包含再分发限制，因此未收录其内容；
桌面客户端内部可执行文件同样不收录。

认证信息、对话、记忆、日志、项目信任列表、个人路径和桌面运行状态均留在本地。
本机权限设置不会作为公开默认配置应用。

## 仓库结构

```text
agent-config/
├── manifest.json           # 组件来源及已观察到的版本
├── instructions/           # 可跨 Agent 复用的指令
├── skills/                 # 本地维护的技能内容
├── hooks/                  # 包装脚本与集成说明
├── adapters/               # 可选的客户端专属配置与 hook 适配
│   ├── codex/              # Codex TOML 片段
│   └── antigravity/        # Antigravity Linux MCP 片段与 Windows 插件适配层
├── scripts/                # 离线配置准备
├── docs/                   # 目录、配置、兼容性和验证记录
├── THIRD_PARTY_NOTICES.md
└── LICENSE
```

Skills 描述工作流，MCP 配置连接外部服务，hooks 响应客户端事件。
客户端专属配置放在 `adapters/`；上游实现通过依赖引用，只有明确声明的内容才收录。

## 开始使用

先阅读[安装与配置说明](docs/setup.md)，按需选择组件。仓库辅助脚本需要 Python 3.11+；
Serena 有独立的运行环境要求。离线准备脚本生成可审阅的文件，不安装依赖，也不合并当前配置：

```powershell
python scripts/prepare_codex.py --codex-home "$HOME/.codex" --serena-python "<Serena environment>/Scripts/python.exe" --output dist/codex
```

请将占位符替换为实际解释器路径。审阅生成内容后，再按文档复制文件和合并配置；
hooks 为可选项。第三方 skills 的上游链接及可用的固定版本见
[组件目录](docs/catalog.md)，需另行安装。

## 当前状态与开发

[验证记录](docs/verification.md) 包含辅助脚本测试、Windows 上同一 Codex 会话中
Serena 与 Context Mode 的共存测试，以及 Windows Antigravity 新会话中的插件发现、
MCP 实测调用和 hook 拦截验证。全新环境安装、Linux 上 Antigravity 的 MCP 实际调用
以及技能的自动选择尚未验证。
[兼容性表](docs/compatibility.md) 区分内容可复用性和客户端实测状态。

验证工具和测试数据在本地维护，不随配置集合发布；修改组件后仍需重新验证。

常规改动直接提交到当前分支，大改动再单开分支。每次提交前都要检查敏感信息，
包括个人信息和密钥。代码审查与合并由维护者操作。具体见[贡献说明](CONTRIBUTING.md)。

## 参考

目录组织参考了 [ECC](https://github.com/affaan-m/ECC)、
[Superpowers](https://github.com/obra/superpowers) 和
[Claude Code Hooks Mastery](https://github.com/disler/claude-code-hooks-mastery)。
它们是结构参考，不是打包依赖。技能编写参考
[OpenAI Build skills](https://developers.openai.com/plugins/build/skills)。
