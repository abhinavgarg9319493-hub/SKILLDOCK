# Privacy Policy for SkillDock

**Effective Date:** November 30, 2026  
**Last Updated:** November 30, 2026  
**Application Name:** SkillDock  
**Application Package ID:** com.skilldock.app  
**Product Version:** 1.3.0  
**Developer / Publisher:** DeadLight007  
**Category:** Developer Tools / Utilities  
**Website / Repository:** https://github.com/skilldock/skilldock  
**Contact Email:** privacy@skilldock.app  

---

## 1. Introduction & Overview

This Privacy Policy applies to the **SkillDock** desktop application ("SkillDock", "we", "us", or "our"), designed for the Windows operating system. 

SkillDock is an open-source, local-first developer utility and skill manager designed to organize, install, inspect, and deploy reusable AI agent skills, prompts, and slash commands across local coding environments—including Google Antigravity, Claude Code, Cursor AI, Windsurf/Cascade, Cline, OpenAI Codex, and GitHub Copilot.

We believe that privacy is a fundamental developer right. **SkillDock does not collect, track, store, transmit, or monetize any personal data, source code, prompt history, or telemetry from its users.**

---

## 2. Information We Do NOT Collect

SkillDock operates on a strict **zero-telemetry and zero-data-collection** principle:

- **No Personal Identifiable Information (PII):** We do not collect names, email addresses, phone numbers, usernames, IP addresses, or hardware MAC addresses.
- **No Source Code or Repository Data:** SkillDock never inspects, captures, parses, or uploads your proprietary source code, git commits, repositories, or workspace files.
- **No LLM Prompts or Chat Conversations:** We do not read, log, or forward any chat conversations, prompts, completions, API keys, or model interactions you conduct with your AI coding assistants.
- **No Telemetry or Usage Analytics:** There are no embedded third-party analytics SDKs (such as Google Analytics, Mixpanel, Sentry, or Microsoft Telemetry). We do not count clicks, sessions, active times, or crash reports.
- **No Tracking Cookies or Fingerprinting:** The application does not use cookies, advertising identifiers, tracking pixels, or canvas/browser fingerprinting.

---

## 3. How the Application Operates Locally

SkillDock operates exclusively on your local workstation through local-first system components:

1. **Local Loopback Communication:**
   The user interface (UI) communicates with an internal helper service over standard loopback (`http://127.0.0.1:3456`). This traffic never leaves your local computer and is never routed over the public Internet.
2. **Local File System Access:**
   SkillDock requests access to standard user-level skill folders (such as `~/.gemini/antigravity/skills`, `~/.claude/skills`, `~/.cursor/rules`, etc.) and project folders explicitly designated by the user. Its sole operation on these files is reading metadata from `SKILL.md` markdown files and copying/uninstalling skill directories as instructed directly by the user.
3. **No Cloud Synchronization:**
   All settings, skill directories, and installed catalogs remain stored strictly on your local disk.

---

## 4. Internet Access & Network Connectivity

SkillDock is fully functional offline without an active Internet connection. The application does not establish outbound connections to any external servers, third-party APIs, or remote databases.

When opening local skill directories in Windows File Explorer, SkillDock uses the native Windows Shell API (`shell.openExternal`) strictly for local paths on your machine.

---

## 5. Third-Party Services & Dependencies

SkillDock does not incorporate third-party advertising networks, marketing platforms, or tracking libraries. It relies only on open-source runtime frameworks:
- **Electron & Node.js:** Local application shell and file system bridge.
- **React, Three.js, Anime.js, and Lottie-Web:** Local client-side UI rendering, procedural vector animations, and 3D visual graphics executed entirely on your GPU and CPU.

None of these open-source packages transmit information to external servers.

---

## 6. Permissions & Windows Capabilities

SkillDock declares only the necessary Windows execution capabilities required for a desktop developer tool:
- `runFullTrust`: Required by standard Electron and Win32 applications to read and write to user-selected development folders and launch the local background helper process.
- `localLoopback`: Required to allow the Electron renderer window to talk to the local loopback server (`127.0.0.1:3456`).
- **No Camera, Microphone, Location, or Contacts permissions** are requested or used.

---

## 7. Compliance with Microsoft Store Policies

This Privacy Policy complies with:
- **Microsoft Store App Developer Agreement Section 10.5** (Personal Information and Privacy).
- **General Data Protection Regulation (GDPR)** (EU): Since no personal data is collected or processed, user data is never transferred or processed outside the user's device.
- **California Consumer Privacy Act (CCPA)**: We do not sell or share any personal consumer data.
- **Children's Online Privacy Protection Act (COPPA)**: SkillDock does not collect information from anyone, including children under the age of 13.

---

## 8. Data Security

Because all application data and skills remain strictly on your local workstation, security of your skills and projects is governed by your own operating system file permissions, user account access controls, and disk encryption (e.g., Windows BitLocker).

---

## 9. Changes to This Privacy Policy

If we update this Privacy Policy in future versions of SkillDock, updates will be reflected in the application release notes, repository documentation, and updated store listing with a revised "Last Updated" date.

---

## 10. Contact Us

If you have questions, feedback, or concerns regarding this Privacy Policy or the security of SkillDock, you may contact:

- **Entity:** SkillDock Developer Support
- **Email:** support@skilldock.app
- **Project Repository:** https://github.com/skilldock/skilldock
- **Issue Tracker:** https://github.com/skilldock/skilldock/issues
