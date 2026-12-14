# SkillDock — Universal AI Skill Manager & Deployment Hub

A desktop application with a cyber-styled UI, interactive React Three Fiber 3D Canvas, Anime.js staggered micro-animations, and Lottie vector radar telemetry to install, manage, and broadcast AI agent skills across all major coding agents — with real-time slash command synchronization.

---

## ✨ Key Features & Tech Stack

- **React Three Fiber (R3F)**: Interactive 3D wireframe orbital dock core with glowing crystal and floating particle field.
- **Anime.js v4**: Staggered matrix entrances and fluid micro-transitions across agent pills and skill cards.
- **Lottie Animations**: Procedural vector radar pulse and live agent target status indicators.
- **Universal Multi-Agent Docking**: 1-click broadcast across Google Antigravity, Claude Code, Cursor, Windsurf, Cline, OpenAI Codex, GitHub Copilot, and custom runtimes.
- **Slash Command Integration**: Live `/` menu reflection and instant clipboard copying for slash commands.
- **Workspace & Global Scopes**: Flexible deployment directly to user home directories or project workspaces.

---

## ✅ Supported AI Agents

| Agent | Detected Path | Workspace Path | Format |
|---|---|---|---|
| **Google Antigravity** | `~/.gemini/antigravity/skills` | `<project>/.gemini/skills` | Folder + `SKILL.md` |
| **Claude Code** | `~/.claude/skills` | `<project>/.claude/skills` | Folder + `SKILL.md` |
| **Cursor AI** | `~/.cursor/rules` | `<project>/.cursor/rules` | `.mdc` Rules |
| **Windsurf / Cascade** | `~/.codeium/windsurf/skills` | `<project>/.windsurf/skills` | Folder + `SKILL.md` |
| **Cline / Roo Code** | `~/.cline/skills` | `<project>/.clinerules` | Folder + `SKILL.md` |
| **OpenAI Codex** | `~/.codex/skills` | `<project>/.codex/skills` | Folder + `SKILL.md` |
| **GitHub Copilot** | `~/.github/copilot/skills` | `<project>/.github/copilot/skills` | Folder + `SKILL.md` |
| **Custom Destination** | Any user-specified path | Any directory | Standard skill package |

---

## 🚀 Download & Run (Windows)

### Option 1: Installer (Recommended)
Double-click to install with Start Menu shortcut & uninstaller:
```
dist-electron\SkillDock Setup 1.3.0.exe
```

### Option 2: Portable (No install)
Run directly, no installation required:
```
dist-electron\SkillDock-Portable-1.3.0.exe
```

---

## 🔨 Build from Source

```bash
# Install all dependencies
npm run install:all

# Build the React client
npm run build:client

# Build Windows .exe installer + portable
npm run dist

# Or build to unpacked directory (faster, for testing)
npm run dist:dir
```

Output is in `dist-electron/`.

---

## 🛠 Development

```bash
# Start just the backend server
npm run dev:server   # → http://localhost:3456

# Start Vite dev frontend (hot reload)
npm run dev:client   # → http://localhost:5173

# Run Electron in dev mode (server + window)
npm run dev:electron
```

---

## 📦 Key Features

1. **Agent Detection**: Live detection of all supported agents installed on your machine
2. **Multi-Agent Broadcast**: Install a skill to Antigravity + Claude + Codex all at once
3. **All Skill Formats**: Directories, ZIP archives, single `.md` files, or type-to-create
4. **Skills Browser**: Scan local directories and batch-install with one click
5. **Installed Manager**: View, preview, export, and uninstall existing skills
6. **Windows Explorer**: Open any agent's skill folder directly from the UI

---

## 🗂 REST API

| Endpoint | Description |
|---|---|
| `GET /api/agents` | Lists all agents and detection status |
| `GET /api/skills/discovered?dir=<path>` | Scans local disk for skill packages |
| `GET /api/skills/installed?agentId=<id>` | Lists installed skills for an agent |
| `GET /api/skills/preview?sourcePath=<path>` | Parses & previews SKILL.md |
| `POST /api/skills/install` | Installs single or batch skills |
| `POST /api/skills/upload` | Uploads .zip or file and installs |
| `POST /api/skills/create` | Creates a new skill from markdown |
| `DELETE /api/skills/uninstall` | Uninstalls a skill |
| `GET /api/skills/export?skillPath=<path>` | Exports skill as .zip |
| `POST /api/open-folder` | Opens folder in Windows Explorer |
