import React, { useState, useEffect, useMemo, useRef } from 'react';
import { flushSync } from 'react-dom';
import { createTimeline } from 'animejs';
import SideRail, { WORKSPACE_ITEMS, GUEST_ALLOWED_VIEWS } from './components/SideRail';
import Navbar from './components/Navbar';
import AuthPage from './components/AuthPage';
import ThreeBackground from './components/ThreeBackground';
import CommandPaletteModal from './components/CommandPaletteModal';
import AgentSelector from './components/AgentSelector';
import LocalSkillsList from './components/LocalSkillsList';
import UploadZone from './components/UploadZone';
import PathInputTab from './components/PathInputTab';
import QuickCreator from './components/QuickCreator';
import InstalledSkillsView from './components/InstalledSkillsView';
import SkillPreviewModal from './components/SkillPreviewModal';
import GitRepoTab from './components/GitRepoTab';
import SkillApprovalModal from './components/SkillApprovalModal';
import Toast from './components/Toast';
import { EASE, animateEnter, prefersReducedMotion } from './utils/motion';

import {
  getAgents,
  getSystemPaths,
  getStartupReport,
  getDiscoveredSkills,
  getInstalledSkills,
  getSkillPreview,
  installSkills,
  uploadAndInstallSkills,
  createSkill,
  uninstallSkill,
  installGitSkills,
  installApprovedZipSkills,
  getActivityLog,
  getSecurityAudit,
  openFolder
} from './services/api';

export default function App() {
  // Navigation, Auth & Theme
  const [authSession, setAuthSession] = useState(() => {
    try {
      const saved = localStorage.getItem('skilldock-auth');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const isGuest = authSession?.mode === 'guest';
  const [activeView, setActiveView] = useState('overview');
  const [importSubTab, setImportSubTab] = useState('upload');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('skilldock-theme-v2') || 'noir';
    } catch {
      return 'noir';
    }
  });

  // Agent State
  const [agents, setAgents] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState('antigravity');
  const [selectedAgentIds, setSelectedAgentIds] = useState(['antigravity']);
  const [multiTargetMode, setMultiTargetMode] = useState(false);
  const [scope, setScope] = useState('global');
  const [workspaceDir, setWorkspaceDir] = useState('');
  const [customPath, setCustomPath] = useState('');

  // Source & Skills State
  const [sourceDir, setSourceDir] = useState('');
  const [discoveredSkills, setDiscoveredSkills] = useState([]);
  const [installedSkills, setInstalledSkills] = useState([]);
  const [installedCategories, setInstalledCategories] = useState([]);
  const [activityItems, setActivityItems] = useState([]);
  const [securityItems, setSecurityItems] = useState([]);

  // Loading & Modals
  const [loading, setLoading] = useState(true);
  const [skillsLoading, setSkillsLoading] = useState(false);
  const [previewSkill, setPreviewSkill] = useState(null);
  const [approvalPayload, setApprovalPayload] = useState(null);
  const [toast, setToast] = useState(null);
  const [startupCreated, setStartupCreated] = useState([]);
  const [showStartupBanner, setShowStartupBanner] = useState(false);

  const railRef = useRef(null);
  const headerRef = useRef(null);
  const viewportRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('skilldock-theme-v2', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const handleThemeChange = (nextTheme, origin) => {
    if (
      typeof document === 'undefined' ||
      typeof document.startViewTransition !== 'function' ||
      prefersReducedMotion()
    ) {
      setTheme(nextTheme);
      return;
    }

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 0;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      document.documentElement.setAttribute('data-theme', nextTheme);
      flushSync(() => {
        setTheme(nextTheme);
      });
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 550,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });
  };

  const handleAuthenticate = (session) => {
    setAuthSession(session);
    try {
      localStorage.setItem('skilldock-auth', JSON.stringify(session));
    } catch {
      // ignore
    }
    if (session?.mode === 'guest' && !GUEST_ALLOWED_VIEWS.has(activeView)) {
      setActiveView('overview');
    } else {
      setActiveView('overview');
    }
  };

  const handleSignOut = () => {
    setAuthSession(null);
    setActiveView('overview');
    try {
      localStorage.removeItem('skilldock-auth');
    } catch {
      // ignore
    }
  };

  const handleSelectView = (viewId) => {
    if (isGuest && !GUEST_ALLOWED_VIEWS.has(viewId)) {
      showToast('Guest access is limited to Home and Explore. Sign in to unlock all sections.', 'error');
      return;
    }
    setActiveView(viewId);
  };

  // Global Cmd+K / Ctrl+K & Escape shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Initial entrance choreography
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const tl = createTimeline({ defaults: { ease: EASE.enter } });
    if (railRef.current) {
      tl.add(railRef.current, { opacity: [0, 1], translateX: [-8, 0], duration: 180 });
    }
    if (headerRef.current) {
      tl.add(headerRef.current, { opacity: [0, 1], translateY: [-6, 0], duration: 180 }, '-=120');
    }
    if (viewportRef.current) {
      tl.add(viewportRef.current, { opacity: [0, 1], translateY: [8, 0], duration: 220 }, '-=120');
    }
    return () => {
      if (tl && typeof tl.pause === 'function') tl.pause();
    };
  }, []);

  // Subtle view switch fade
  useEffect(() => {
    return animateEnter(viewportRef.current, {
      opacity: [0.85, 1],
      translateY: [0, 0],
      duration: 120,
    });
  }, [activeView]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const activeAgent = useMemo(() => {
    return agents.find((a) => a.id === selectedAgentId) || agents[0];
  }, [agents, selectedAgentId]);

  const connectedAgents = useMemo(() => {
    return agents.filter((a) => (scope === 'global' ? a.globalExists : a.workspaceExists) && a.id !== 'custom');
  }, [agents, scope]);

  const targetDirectory = useMemo(() => {
    if (!activeAgent) return '';
    if (activeAgent.id === 'custom') return customPath;
    if (scope === 'workspace') return activeAgent.workspacePath || '';
    return activeAgent.globalPath || '';
  }, [activeAgent, scope, customPath]);

  const workspaceTitle = useMemo(() => {
    return WORKSPACE_ITEMS.find((w) => w.id === activeView)?.label || 'Overview';
  }, [activeView]);

  // Initial load
  useEffect(() => {
    async function init() {
      try {
        setLoading(true);
        const paths = await getSystemPaths();
        if (paths.defaultSourceDir) setSourceDir(paths.defaultSourceDir);
        if (paths.cwd) setWorkspaceDir(paths.cwd);

        try {
          const report = await getStartupReport();
          if (report.ready && report.totalCreated > 0) {
            const created = [];
            for (const agent of report.agents) {
              for (const folder of agent.foldersChecked) {
                if (folder.created) created.push({ agentName: agent.agentName, path: folder.path });
              }
            }
            if (created.length > 0) {
              setStartupCreated(created);
              setShowStartupBanner(true);
            }
          }
        } catch {
          // non-fatal
        }

        const agentData = await getAgents(paths.cwd, '');
        if (agentData.agents) {
          setAgents(agentData.agents);
          const detected = agentData.agents.find((a) => a.isDetected && a.id !== 'custom');
          if (detected) {
            setSelectedAgentId(detected.id);
            setSelectedAgentIds([detected.id]);
          }
        }
      } catch (err) {
        showToast(`Initialization error: ${err.message}`, 'error');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (sourceDir || targetDirectory) {
      loadDiscoveredAndInstalled();
    }
  }, [sourceDir, targetDirectory, selectedAgentId, scope]);

  const loadDiscoveredAndInstalled = async () => {
    setSkillsLoading(true);
    try {
      if (sourceDir) {
        const disc = await getDiscoveredSkills(sourceDir, targetDirectory);
        setDiscoveredSkills(disc.items || []);
      }

      if (targetDirectory || selectedAgentId) {
        const inst = await getInstalledSkills(selectedAgentId, scope, customPath, workspaceDir);
        setInstalledSkills(inst.skills || []);
        setInstalledCategories(inst.categories || []);
      }

      const [actRes, secRes] = await Promise.all([
        getActivityLog().catch(() => ({ items: [] })),
        getSecurityAudit(selectedAgentId, scope, customPath, workspaceDir).catch(() => ({ items: [] })),
      ]);
      setActivityItems(actRes.items || []);
      setSecurityItems(secRes.items || []);
    } catch {
      // quiet error
    } finally {
      setSkillsLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setLoading(true);
      const agentData = await getAgents(workspaceDir, customPath);
      if (agentData.agents) setAgents(agentData.agents);
      await loadDiscoveredAndInstalled();
      showToast('All connected agents synchronized');
    } catch (err) {
      showToast(`Sync error: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMultiTargetMode = () => {
    setMultiTargetMode((prev) => {
      const next = !prev;
      if (next && selectedAgentIds.length === 0) setSelectedAgentIds([selectedAgentId]);
      return next;
    });
  };

  const handleToggleAgentInMulti = (agentId) => {
    setSelectedAgentIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
  };

  const getTargetAgentsPayload = () => {
    if (multiTargetMode) {
      return selectedAgentIds.map((id) => ({
        agentId: id,
        scope,
        customPath: id === 'custom' ? customPath : '',
        workspaceDir,
      }));
    }
    return [{ agentId: selectedAgentId, scope, customPath, workspaceDir }];
  };

  const handleInstallSingle = async (skillItem, overwrite = true) => {
    try {
      const res = await installSkills({
        skills: [{
          sourcePath: skillItem.sourcePath,
          sourceType: skillItem.sourceType,
          skillName: skillItem.name,
        }],
        targetAgents: getTargetAgentsPayload(),
        overwrite,
      });
      if (res.success) {
        showToast(`Docked "${skillItem.name}" to ${res.installedCount} location(s)`);
        await handleRefresh();
      } else {
        showToast(`Installed with warnings: ${res.errors[0]?.error}`, 'error');
      }
    } catch (err) {
      showToast(`Installation failed: ${err.message}`, 'error');
    }
  };

  const handleInstallBatch = async (skillsList, overwrite = true) => {
    try {
      const res = await installSkills({
        skills: skillsList.map((s) => ({
          sourcePath: s.sourcePath,
          sourceType: s.sourceType,
          skillName: s.name,
        })),
        targetAgents: getTargetAgentsPayload(),
        overwrite,
      });
      if (res.success) {
        showToast(`Batch docked ${res.installedCount} skill(s)`);
        await handleRefresh();
      } else {
        showToast(`Docked ${res.installedCount} skills with ${res.errorsCount} error(s)`, 'error');
      }
    } catch (err) {
      showToast(`Batch installation failed: ${err.message}`, 'error');
    }
  };

  const handleUploadAndInstall = async (formData) => {
    try {
      const res = await uploadAndInstallSkills(formData);
      if (res.requiresApproval) {
        setApprovalPayload(res);
        return;
      }
      if (res.success) {
        showToast(`Uploaded and docked ${res.installedCount} skill(s)`);
        await handleRefresh();
      } else {
        showToast(`Upload completed with errors: ${res.errors[0]?.error}`, 'error');
      }
    } catch (err) {
      showToast(`Upload failed: ${err.message}`, 'error');
    }
  };

  const handleApproveInstall = async (approvedSkills, overwrite = true) => {
    if (!approvalPayload) return;
    const targetAgents = getTargetAgentsPayload();
    try {
      const res =
        approvalPayload.sourceKind === 'git'
          ? await installGitSkills({ tempDir: approvalPayload.tempDir, skills: approvedSkills, targetAgents, overwrite })
          : await installApprovedZipSkills({ zipPath: approvalPayload.zipPath, skills: approvedSkills, targetAgents, overwrite });

      if (res.success) {
        showToast(`Approved and docked ${res.installedCount} skill(s)`);
        setApprovalPayload(null);
        await handleRefresh();
      } else {
        showToast(`Install completed with errors: ${res.errors?.[0]?.error || 'Unknown error'}`, 'error');
      }
    } catch (err) {
      showToast(`Approval install failed: ${err.message}`, 'error');
    }
  };

  const handleInspectPath = async (diskPath) => {
    const res = await getSkillPreview(diskPath);
    return res.skill;
  };

  const handleCreateAndInstall = async (payload) => {
    try {
      const res = await createSkill({ ...payload, agentId: selectedAgentId, scope, customPath, workspaceDir });
      if (res.success) {
        showToast(`Created & docked "${payload.name}"`);
        await handleRefresh();
        setActiveView('my-skills');
      }
    } catch (err) {
      showToast(`Creation failed: ${err.message}`, 'error');
    }
  };

  const handleUninstall = async (skillName) => {
    try {
      const res = await uninstallSkill({
        skillName,
        targetDirectory,
        agentId: selectedAgentId,
        scope,
        customPath,
        workspaceDir,
      });
      if (res.success) {
        showToast(`Removed "${skillName}" from ${activeAgent?.name}`);
        await handleRefresh();
      }
    } catch (err) {
      showToast(`Uninstall failed: ${err.message}`, 'error');
    }
  };

  const handlePreview = async (sourcePath) => {
    try {
      const res = await getSkillPreview(sourcePath);
      setPreviewSkill(res.skill);
    } catch (err) {
      showToast(`Failed to load preview: ${err.message}`, 'error');
    }
  };

  const handleOpenFolder = async (folderPath) => {
    try {
      await openFolder(folderPath);
      showToast(`Opened in Explorer: ${folderPath}`);
    } catch (err) {
      showToast(`Failed to open folder: ${err.message}`, 'error');
    }
  };

  return (
    <>
      <ThreeBackground theme={theme} />
      {!authSession ? (
        <AuthPage
          theme={theme}
          onChangeTheme={handleThemeChange}
          onAuthenticate={handleAuthenticate}
        />
      ) : (
        <div className="relative z-10 min-h-screen w-full bg-porcelain/70 text-graphite flex">
      {/* 1. SLIM VERTICAL NAVIGATION RAIL (56px) */}
      <div ref={railRef} className="flex">
        <SideRail
          activeView={activeView}
          onSelectView={handleSelectView}
          onOpenPalette={() => setPaletteOpen(true)}
          isGuest={isGuest}
        />
      </div>

      {/* MAIN APPLICATION COLUMN */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* 2. CONTEXT-AWARE TOP WORKSPACE BAR (52px) */}
        <div ref={headerRef}>
          <Navbar
            workspaceTitle={workspaceTitle}
            connectedAgentsCount={connectedAgents.length}
            loading={loading}
            onSyncAll={handleRefresh}
            onOpenPalette={() => setPaletteOpen(true)}
            theme={theme}
            onChangeTheme={handleThemeChange}
            authSession={authSession}
            onSignOut={handleSignOut}
          />
        </div>

        {/* Startup banner */}
        {showStartupBanner && startupCreated.length > 0 && (
          <div className="bg-emerald-container border-b border-emerald-muted/30 px-6 py-2 flex items-center justify-between text-body-sm">
            <span className="text-on-emerald-container">
              Initialized {startupCreated.length} missing agent skill folder(s) on this device.
            </span>
            <button
              type="button"
              onClick={() => setShowStartupBanner(false)}
              className="text-on-emerald-container hover:underline font-label text-label-sm"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* WORKSPACE VIEWPORT */}
        <main ref={viewportRef} className="flex-1 overflow-y-auto porcelain-scroll px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {/* VIEW 1: OVERVIEW */}
          {activeView === 'overview' && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
                <div>
                  <h1 className="font-display text-display-md text-graphite">Workspace Overview</h1>
                  <p className="font-body text-body-md text-stone-grey mt-1">
                    {installedSkills.length} skills docked in {activeAgent?.name || 'Active Agent'} across {connectedAgents.length} connected agents.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectView('creator')}
                    className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-md transition-colors duration-quiet-snap"
                  >
                    New Skill in Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectView('explore')}
                    className="px-4 py-2 rounded bg-surface border border-hairline hover:bg-surface-subtle text-graphite font-label text-label-md transition-colors duration-quiet-snap"
                  >
                    Browse Library
                  </button>
                </div>
              </div>

              {/* Asymmetrical 8/4 Editorial Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Primary Column (8 cols) */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-headline text-headline-lg text-graphite">Docked Skills</h2>
                      <button
                        type="button"
                        onClick={() => handleSelectView('my-skills')}
                        className="font-label text-label-md text-primary hover:underline"
                      >
                        View all {installedSkills.length}
                      </button>
                    </div>
                    <div className="bg-surface border border-hairline rounded-md editorial-shadow divide-y divide-hairline">
                      {installedSkills.slice(0, 5).map((skill) => (
                        <div
                          key={skill.installedPath || skill.name}
                          onClick={() => handlePreview(skill.installedPath)}
                          className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-surface-subtle cursor-pointer transition-colors duration-quiet-snap"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-label text-label-lg text-graphite">{skill.name}</span>
                              <code className="font-mono text-mono-sm text-primary">
                                {skill.slashCommand || `/${skill.name}`}
                              </code>
                            </div>
                            <p className="font-body text-body-sm text-stone-grey mt-0.5 truncate max-w-xl">
                              {skill.description || 'Docked skill definition'}
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-subtle border border-hairline font-label text-label-sm text-stone-grey shrink-0">
                            {activeAgent?.name}
                          </span>
                        </div>
                      ))}
                      {installedSkills.length === 0 && (
                        <div className="px-4 py-6 text-center font-body text-body-sm text-stone-grey">
                          No skills docked yet. Explore the library or import a ZIP/Git repo.
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-headline text-headline-lg text-graphite">Library Highlights</h2>
                      <button
                        type="button"
                        onClick={() => setActiveView('explore')}
                        className="font-label text-label-md text-primary hover:underline"
                      >
                        Explore {discoveredSkills.length} skills
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {discoveredSkills.slice(0, 4).map((item) => (
                        <article
                          key={item.sourcePath}
                          className="card-elevate bg-surface border border-hairline rounded-md p-4 editorial-shadow flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <code className="font-mono text-mono-sm text-primary truncate">/{item.name}</code>
                              <span className="px-2 py-0.5 rounded-full bg-emerald-container text-on-emerald-container font-label text-label-sm shrink-0">
                                {item.isInstalled ? 'Docked' : 'Available'}
                              </span>
                            </div>
                            <h3 className="font-label text-label-lg text-graphite truncate">{item.name}</h3>
                            <p className="font-body text-body-sm text-stone-grey mt-1 line-clamp-2">
                              {item.description || 'Local skill module ready to dock.'}
                            </p>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-hairline">
                            <span className="font-body text-body-sm text-stone-grey">{activeAgent?.name}</span>
                            <button
                              type="button"
                              onClick={() => handleInstallSingle(item, true)}
                              className="px-3 py-1 rounded bg-surface-subtle hover:bg-primary hover:text-on-primary text-graphite font-label text-label-md transition-colors duration-quiet-snap"
                            >
                              Install
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Secondary Column (4 cols) */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-headline text-headline-lg text-graphite">Connected Agents</h2>
                      <button
                        type="button"
                        onClick={() => setActiveView('agents')}
                        className="font-label text-label-md text-primary hover:underline"
                      >
                        Manage
                      </button>
                    </div>
                    <div className="bg-surface border border-hairline rounded-md editorial-shadow divide-y divide-hairline">
                      {agents.filter((a) => a.id !== 'custom').slice(0, 6).map((agent) => {
                        const count = scope === 'global' ? agent.globalCount : agent.workspaceCount;
                        const active = selectedAgentId === agent.id;
                        return (
                          <button
                            key={agent.id}
                            type="button"
                            onClick={() => setSelectedAgentId(agent.id)}
                            className={`w-full px-4 py-3 flex items-center justify-between text-left transition-colors duration-quiet-snap ${
                              active ? 'bg-primary-container/40' : 'hover:bg-surface-subtle'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  agent.isDetected ? 'bg-emerald-muted' : 'bg-hairline-strong'
                                }`}
                              />
                              <span className="font-label text-label-lg text-graphite">{agent.name}</span>
                            </div>
                            <span className="font-mono text-mono-sm text-stone-grey tabular-nums">
                              {count} skills
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-headline text-headline-lg text-graphite">Recent Activity</h2>
                      <button
                        type="button"
                        onClick={() => setActiveView('activity')}
                        className="font-label text-label-md text-primary hover:underline"
                      >
                        Full log
                      </button>
                    </div>
                    <div className="bg-surface border border-hairline rounded-md editorial-shadow divide-y divide-hairline">
                      {activityItems.slice(0, 4).map((act) => (
                        <div key={act.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                          <span className="font-body text-body-sm text-graphite truncate">{act.message}</span>
                          <span className="font-mono text-mono-sm text-stone-grey shrink-0">
                            {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* VIEW 2: EXPLORE LIBRARY */}
          {activeView === 'explore' && (
            <LocalSkillsList
              skills={discoveredSkills}
              loading={skillsLoading}
              targetAgentName={activeAgent?.name || 'Selected Agent'}
              onInstallSingle={handleInstallSingle}
              onInstallBatch={handleInstallBatch}
              onPreview={handlePreview}
              sourceDir={sourceDir}
              onChangeSourceDir={setSourceDir}
              onReloadSourceDir={loadDiscoveredAndInstalled}
            />
          )}

          {/* VIEW 3: MY SKILLS */}
          {activeView === 'my-skills' && (
            <InstalledSkillsView
              targetAgentName={activeAgent?.name || 'Selected Agent'}
              targetDirectory={targetDirectory}
              skills={installedSkills}
              categories={installedCategories}
              loading={skillsLoading}
              agents={agents}
              selectedAgentId={selectedAgentId}
              selectedAgentIds={selectedAgentIds}
              multiTargetMode={multiTargetMode}
              scope={scope}
              customPath={customPath}
              workspaceDir={workspaceDir}
              onPreview={handlePreview}
              onUninstall={handleUninstall}
              onOpenFolder={handleOpenFolder}
              onTargetsChanged={handleRefresh}
              onNotify={showToast}
            />
          )}

          {/* VIEW 4: AGENTS */}
          {activeView === 'agents' && (
            <AgentSelector
              agents={agents}
              selectedAgentId={selectedAgentId}
              onSelectAgent={setSelectedAgentId}
              scope={scope}
              onChangeScope={setScope}
              workspaceDir={workspaceDir}
              onChangeWorkspaceDir={setWorkspaceDir}
              customPath={customPath}
              onChangeCustomPath={setCustomPath}
              multiTargetMode={multiTargetMode}
              onToggleMultiTargetMode={handleToggleMultiTargetMode}
              selectedAgentIds={selectedAgentIds}
              onToggleAgentInMulti={handleToggleAgentInMulti}
              onOpenFolder={handleOpenFolder}
              targetDirectory={targetDirectory}
            />
          )}

          {/* VIEW 5: CREATOR STUDIO */}
          {activeView === 'creator' && (
            <QuickCreator
              targetAgentName={activeAgent?.name || 'Selected Agent'}
              targetDirectory={targetDirectory}
              onCreateAndInstall={handleCreateAndInstall}
            />
          )}

          {/* VIEW 6: IMPORT & GIT */}
          {activeView === 'import' && (
            <section className="flex flex-col gap-5">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
                <div>
                  <h1 className="font-display text-display-md text-graphite">Import &amp; Git Sources</h1>
                  <p className="font-body text-body-md text-stone-grey mt-1">
                    Upload ZIP archives, scan Git repositories, or inspect a local disk path.
                  </p>
                </div>
                <div className="inline-flex p-1 rounded bg-surface border border-hairline editorial-shadow">
                  {[
                    { id: 'upload', label: 'ZIP / File Upload' },
                    { id: 'git', label: 'Git Repository' },
                    { id: 'path', label: 'Browse by Path' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setImportSubTab(t.id)}
                      className={`px-3 py-1 rounded-sm font-label text-label-sm transition-colors duration-quiet-snap ${
                        importSubTab === t.id
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-stone-grey hover:text-graphite'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {importSubTab === 'upload' && (
                <UploadZone
                  targetAgentName={activeAgent?.name || 'Selected Agent'}
                  targetDirectory={targetDirectory}
                  onUploadAndInstall={handleUploadAndInstall}
                />
              )}
              {importSubTab === 'git' && <GitRepoTab onSkillsScanned={setApprovalPayload} />}
              {importSubTab === 'path' && (
                <PathInputTab
                  targetAgentName={activeAgent?.name || 'Selected Agent'}
                  targetDirectory={targetDirectory}
                  onInspectPath={handleInspectPath}
                  onInstallPath={handleInstallSingle}
                  onPreview={handlePreview}
                />
              )}
            </section>
          )}

          {/* VIEW 7: SYNC CENTER */}
          {activeView === 'sync' && (
            <section className="flex flex-col gap-6">
              <div className="border-b border-hairline pb-4">
                <h1 className="font-display text-display-md text-graphite">Sync Center</h1>
                <p className="font-body text-body-md text-stone-grey mt-1">
                  Keep slash commands and skill folders synchronized across all connected local agents.
                </p>
              </div>
              <div className="bg-surface border border-hairline rounded-md p-6 editorial-shadow flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-label text-label-lg text-graphite">
                    {connectedAgents.length} Connected Agents Ready
                  </div>
                  <div className="font-body text-body-sm text-stone-grey mt-1">
                    Active scope: <span className="font-mono text-primary">{scope}</span> · Target: <span className="font-mono">{targetDirectory}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-md transition-colors duration-quiet-snap"
                >
                  Run Full Sync
                </button>
              </div>
            </section>
          )}

          {/* VIEW 8: SECURITY CENTER */}
          {activeView === 'security' && (
            <section className="flex flex-col gap-6">
              <div className="border-b border-hairline pb-4">
                <h1 className="font-display text-display-md text-graphite">Security Center</h1>
                <p className="font-body text-body-md text-stone-grey mt-1">
                  Permission &amp; execution scope audit for skills docked in {activeAgent?.name}.
                </p>
              </div>
              <div className="bg-surface border border-hairline rounded-md editorial-shadow divide-y divide-hairline">
                {securityItems.map((item) => (
                  <div key={item.name} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-label text-label-lg text-graphite">{item.slashCommand}</div>
                      <div className="font-body text-body-sm text-stone-grey truncate">{item.note}</div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0 ${
                        item.risk === 'Review Shell'
                          ? 'bg-amber-container text-on-amber-container'
                          : 'bg-emerald-container text-on-emerald-container'
                      }`}
                    >
                      {item.risk}
                    </span>
                  </div>
                ))}
                {securityItems.length === 0 && (
                  <div className="p-8 text-center font-body text-body-sm text-stone-grey">
                    No installed skills to audit.
                  </div>
                )}
              </div>
            </section>
          )}

          {/* VIEW 9: ACTIVITY LOG */}
          {activeView === 'activity' && (
            <section className="flex flex-col gap-6">
              <div className="border-b border-hairline pb-4">
                <h1 className="font-display text-display-md text-graphite">Activity Log</h1>
                <p className="font-body text-body-md text-stone-grey mt-1">
                  Chronological record of skill installations, removals, and agent syncs.
                </p>
              </div>
              <div className="bg-surface border border-hairline rounded-md editorial-shadow divide-y divide-hairline">
                {activityItems.map((act) => (
                  <div key={act.id} className="px-5 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-surface-subtle border border-hairline font-mono text-mono-sm text-primary shrink-0">
                        {act.action}
                      </span>
                      <span className="font-body text-body-md text-graphite truncate">{act.message}</span>
                    </div>
                    <span className="font-mono text-mono-sm text-stone-grey shrink-0">
                      {new Date(act.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Command Palette Modal (⌘K) */}
      <CommandPaletteModal
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={handleSelectView}
        skills={installedSkills}
        onSelectSkill={(s) => handlePreview(s.installedPath)}
        isGuest={isGuest}
      />

      {/* Preview Modal */}
      {previewSkill && (
        <SkillPreviewModal
          skill={previewSkill}
          isOpen={Boolean(previewSkill)}
          onClose={() => setPreviewSkill(null)}
          targetAgentName={activeAgent?.name}
          onInstall={handleInstallSingle}
        />
      )}

      {/* Multi-Skill Approval Modal */}
      {approvalPayload && (
        <SkillApprovalModal
          payload={approvalPayload}
          targetAgents={
            multiTargetMode
              ? agents.filter((a) => selectedAgentIds.includes(a.id))
              : agents.filter((a) => a.id === selectedAgentId)
          }
          onClose={() => setApprovalPayload(null)}
          onApproveInstall={handleApproveInstall}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
        </div>
      )}
    </>
  );
}
