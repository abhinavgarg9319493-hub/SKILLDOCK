# Microsoft Store Submission & App Policy Guide for SkillDock

All details below are fully pre-filled for your **SkillDock** package. You can copy and paste these directly into the **Microsoft Partner Center** dashboard when creating your application listing.

---

## 📋 1. Core Application Information

| Field | Submission Value |
|---|---|
| **Product Name** | `SkillDock` |
| **Package Name / Identity** | `DeadLight007.SkillDock` |
| **Publisher Display Name** | `DeadLight007` |
| **Publisher CN** | `CN=02B20289-EED5-41D6-B2AE-9F00191A88BA` |
| **Package Family Name** | `DeadLight007.SkillDock_cqzqv23d32bz8` |
| **Version** | `1.3.0.0` |
| **Architecture** | `x64` |
| **Package Format** | `.msix` *(or `.appx`)* |
| **Primary Category** | `Developer Tools` |
| **Secondary Category** | `Productivity` |
| **Pricing** | `Free` *(or your preferred price tier)* |
| **Distribution / Markets** | All worldwide markets |
| **Target Device Family** | Windows 10 (version 1809 / build 17763 or higher) & Windows 11 |

---

## 🔒 2. Privacy Policy & Compliance (Pre-Filled)

### Privacy Policy URL (for Store Listing):
- **Raw Markdown URL:**  
  `https://raw.githubusercontent.com/skilldock/skilldock/main/docs/PRIVACY_POLICY.md`
- **Hosted HTML Version:**  
  Located locally at `docs/PRIVACY_POLICY.html` (deployable to GitHub Pages, Netlify, or Vercel).

### Summary for Microsoft App Compliance Review:
> **SkillDock** is a local-first developer productivity application with **zero telemetry, zero tracking, and zero data collection**.
> - It does not collect or transmit any personally identifiable information (PII).
> - It does not read, upload, or process repository source code, git logs, or proprietary user files.
> - It runs an internal loopback server on `127.0.0.1:3456` exclusively for communication between the local desktop interface and the local file system.
> - File system access is restricted to user-designated AI agent skill folders (e.g. `~/.gemini/antigravity/skills`, `~/.claude/skills`, `~/.cursor/rules`, etc.) and project folders explicitly chosen by the user.
> - Fully compliant with Section 10.5 of the Microsoft Store App Developer Agreement, GDPR, and CCPA.

---

## 📝 3. Store Listing Descriptions & Keywords

### Short Description (Search / Preview):
> Universal AI Skill Manager & Deployment Hub with an interactive 3D Dock, staggered matrix animations, and real-time slash command integration across all coding agents.

### Full Store Description:
```
SkillDock is a modern, high-performance desktop hub built for developers working with autonomous and coding AI agents.

Manage, inspect, and broadcast reusable AI agent skills across Google Antigravity, Claude Code, Cursor AI, Windsurf/Cascade, Cline, OpenAI Codex, and GitHub Copilot with zero terminal hassle.

Key Features:
• Universal Multi-Agent Docking: Deploy skills to one agent or broadcast simultaneously across all detected environments.
• Real-time Slash Command Integration: Installed skills immediately surface in your chat interface when typing '/'.
• Interactive 3D Dock Engine: Powered by React Three Fiber with ambient particle telemetry and visual status monitoring.
• Anime.js Micro-Interactions: Fluid staggered list transitions and responsive feedback on every interaction.
• Lottie Vector Telemetry: Procedural pulse indicators keeping you informed of your runtime status.
• 100% Offline & Private: Zero telemetry, zero analytics, zero data collection. Your skills and source code stay strictly on your workstation.
• Flexible Scopes: Manage skills globally for your user profile or locally within workspace repositories.
• Built-in Skill Creator: Turn prompts into compliant SKILL.md packages with one click.
```

### Search Keywords (Tags):
`ai skills`, `slash commands`, `antigravity`, `claude code`, `cursor`, `developer tools`, `coding agent`, `windsurf`, `cline`, `copilot`, `threejs`

---

## 🛠 4. App Capabilities Declared & Approval Justification

### `runFullTrust` Justification (Copy & paste into Partner Center):
When prompted for: *"Provide a description of why your app requires the runFullTrust capability"*, enter:

> "SkillDock is an open-source developer desktop management utility (packaged via Desktop Bridge / Electron) that enables developers to configure, inspect, and deploy AI agent skills, prompts, and slash commands across local software development environments (such as ~/.gemini/antigravity/skills, ~/.claude/skills, and ~/.cursor/rules) on the local workstation. The runFullTrust capability is required to launch the local desktop application runtime, communicate with the local loopback helper service on 127.0.0.1:3456, and read/write skill markdown files to user-designated development directories. The application operates 100% locally with zero remote telemetry or external data transmission."

---

## 🎯 5. Fixing Partner Center Device Families & Warnings

1. **Publisher Display Name:**
   - Manifest `<PublisherDisplayName>` is now configured to **`DeadLight007`** (matches your Partner Center account).

2. **Device Families (Xbox Warning):**
   - In Partner Center, go to **Pricing and availability** (or **Package properties**) -> **Device families**.
   - Ensure **Windows.Desktop (PC)** is **CHECKED**.
   - Ensure **Xbox**, **HoloLens**, and **Mobile** are **UNCHECKED**. *(SkillDock is a PC developer tool that interfaces with desktop coding tools).*

---

## 📦 6. Package Artifacts Generated

Your signed production packages are located at:

1. **MSIX Package (Recommended for Windows 10/11 & Store):**  
   `D:\my-personal\project\skill-installer\dist-electron\SkillDock_1.3.0_x64.msix` (114.46 MB)

2. **APPX Package (Compatible Duplicate):**  
   `D:\my-personal\project\skill-installer\dist-electron\SkillDock_1.3.0_x64.appx` (114.46 MB)

3. **Digital Signing Certificate (PFX & Public CER):**  
   `D:\my-personal\project\skill-installer\build\SkillDock.pfx`  
   `D:\my-personal\project\skill-installer\build\SkillDock.cer`  
   *Password: `SkillDock2026!`*

---

## 🚀 6. How to Install Locally (Testing on Any Windows Machine)

To install and run `SkillDock_1.3.0_x64.msix` locally without opening the Microsoft Store:

1. Double-click `build\SkillDock.cer` -> Click **Install Certificate...**
2. Choose **Current User** (or Local Machine) -> Click **Next**.
3. Select **Place all certificates in the following store** -> Click **Browse**.
4. Select **Trusted People** -> Click **OK** -> Click **Finish**.
5. Double-click `dist-electron\SkillDock_1.3.0_x64.msix` and click **Install**!
