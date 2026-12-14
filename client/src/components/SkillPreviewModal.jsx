import React, { useState, useEffect, useRef } from 'react';
import { X, FileText, Code, List, Download, CheckCircle2, Copy, Check } from 'lucide-react';
import { animateModalEnter } from '../utils/motion';

export default function SkillPreviewModal({
  skill,
  isOpen,
  onClose,
  targetAgentName,
  onInstall
}) {
  const [activeTab, setActiveTab] = useState('preview'); // 'preview' | 'raw' | 'files'
  const [copied, setCopied] = useState(false);
  const [installing, setInstalling] = useState(false);
  const backdropRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !skill) return;
    return animateModalEnter(backdropRef.current, panelRef.current);
  }, [isOpen, skill]);

  if (!isOpen || !skill) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(skill.contentPreview || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInstallClick = async () => {
    if (!onInstall) return;
    setInstalling(true);
    try {
      await onInstall(skill, true);
      onClose();
    } finally {
      setInstalling(false);
    }
  };

  // Simple Markdown renderer for preview
  const renderSimpleMarkdown = (md) => {
    if (!md) return <p className="text-slate-500 italic">No content preview available.</p>;

    // Split frontmatter and body
    const parts = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    const body = parts ? parts[2] : md;

    const lines = body.split('\n');
    const elements = [];
    let inCodeBlock = false;
    let codeContent = [];
    let codeLang = '';

    lines.forEach((line, idx) => {
      if (line.trim().startsWith('```')) {
        if (inCodeBlock) {
          elements.push(
            <div key={`code-${idx}`} className="my-3 rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
              {codeLang && (
                <div className="px-3 py-1 bg-slate-900 border-b border-slate-800 text-[10px] font-mono text-cyan-400">
                  {codeLang}
                </div>
              )}
              <pre className="p-3 text-xs font-mono text-slate-200 overflow-x-auto">
                {codeContent.join('\n')}
              </pre>
            </div>
          );
          codeContent = [];
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
          codeLang = line.trim().slice(3);
        }
        return;
      }

      if (inCodeBlock) {
        codeContent.push(line);
        return;
      }

      const trimmed = line.trim();
      if (trimmed.startsWith('# ')) {
        elements.push(<h1 key={idx} className="text-lg font-bold text-white mt-4 mb-2 pb-1 border-b border-slate-800">{trimmed.slice(2)}</h1>);
      } else if (trimmed.startsWith('## ')) {
        elements.push(<h2 key={idx} className="text-base font-bold text-cyan-300 mt-3 mb-1.5">{trimmed.slice(3)}</h2>);
      } else if (trimmed.startsWith('### ')) {
        elements.push(<h3 key={idx} className="text-sm font-semibold text-slate-200 mt-2 mb-1">{trimmed.slice(4)}</h3>);
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        elements.push(<li key={idx} className="text-xs text-slate-300 ml-4 list-disc mb-0.5">{trimmed.slice(2)}</li>);
      } else if (/^\d+\.\s/.test(trimmed)) {
        elements.push(<li key={idx} className="text-xs text-slate-300 ml-4 list-decimal mb-0.5">{trimmed.replace(/^\d+\.\s/, '')}</li>);
      } else if (trimmed.startsWith('>')) {
        elements.push(<blockquote key={idx} className="pl-3 py-1 my-2 border-l-2 border-cyan-500 bg-cyan-950/20 text-xs text-slate-300 italic">{trimmed.slice(1).trim()}</blockquote>);
      } else if (trimmed === '') {
        elements.push(<div key={idx} className="h-2" />);
      } else {
        elements.push(<p key={idx} className="text-xs text-slate-300 leading-relaxed mb-1">{trimmed}</p>);
      }
    });

    return <div className="space-y-1">{elements}</div>;
  };

  return (
    <div ref={backdropRef} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div ref={panelRef} className="bg-warm-slate border border-border-bevel rounded-md w-full max-w-4xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden hardware-bevel">
        
        {/* Modal Header */}
        <div className="p-4 border-b border-border-bevel flex items-center justify-between bg-recessed-well">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-8 h-8 rounded-sm bg-amber-container border border-border-amber flex items-center justify-center text-phosphor-amber shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h3 className="font-display text-headline-lg text-text-cream truncate">{skill.name}</h3>
                <span className="font-display text-dot-label px-2 py-0.5 rounded-sm bg-warm-slate text-phosphor-amber border border-border-bevel">
                  {skill.sourceType}
                </span>
              </div>
              <p className="text-body-sm text-text-sand truncate max-w-lg mt-0.5">{skill.description}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-sm text-text-sand hover:text-text-cream hover:bg-warm-hover transition-colors duration-detent"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-header / Tabs */}
        <div className="px-4 py-2 border-b border-border-bevel bg-recessed-well/70 flex items-center justify-between text-xs">
          <div className="flex space-x-2">
            <button
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-1 rounded-sm font-display text-dot-label transition-colors duration-detent flex items-center gap-1.5 border ${
                activeTab === 'preview'
                  ? 'bg-amber-container text-on-amber-container border-border-amber'
                  : 'text-text-sand hover:text-text-cream border-transparent'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              MARKDOWN
            </button>
            <button
              onClick={() => setActiveTab('raw')}
              className={`px-3 py-1 rounded-sm font-display text-dot-label transition-colors duration-detent flex items-center gap-1.5 border ${
                activeTab === 'raw'
                  ? 'bg-amber-container text-on-amber-container border-border-amber'
                  : 'text-text-sand hover:text-text-cream border-transparent'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              RAW_SOURCE
            </button>
            {skill.files && (
              <button
                onClick={() => setActiveTab('files')}
                className={`px-3 py-1 rounded-sm font-display text-dot-label transition-colors duration-detent flex items-center gap-1.5 border ${
                  activeTab === 'files'
                    ? 'bg-amber-container text-on-amber-container border-border-amber'
                    : 'text-text-sand hover:text-text-cream border-transparent'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                FILES ({skill.files.length})
              </button>
            )}
          </div>

          <button
            onClick={handleCopy}
            className="font-display text-dot-label px-2.5 py-1 rounded-sm bg-warm-slate hover:bg-warm-hover text-text-cream border border-border-bevel flex items-center gap-1.5 transition-colors duration-detent"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-signal-green" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'COPIED' : 'COPY_TEXT'}</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 text-slate-200">
          {activeTab === 'preview' && (
            <div className="max-w-none">
              {/* Frontmatter Pill Box */}
              {skill.frontmatter && Object.keys(skill.frontmatter).length > 0 && (
                <div className="mb-4 p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs font-mono space-y-1">
                  <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider">Skill Metadata</span>
                  <div className="text-slate-400 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 mt-1">
                    <div><span className="text-slate-500">name:</span> {skill.frontmatter.name}</div>
                    {skill.frontmatter.version && <div><span className="text-slate-500">version:</span> {skill.frontmatter.version}</div>}
                    {skill.frontmatter.author && <div><span className="text-slate-500">author:</span> {skill.frontmatter.author}</div>}
                  </div>
                </div>
              )}

              {renderSimpleMarkdown(skill.contentPreview)}
            </div>
          )}

          {activeTab === 'raw' && (
            <pre className="font-mono text-xs text-slate-300 bg-slate-950 p-4 rounded-xl border border-slate-800 overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {skill.contentPreview || 'No content found.'}
            </pre>
          )}

          {activeTab === 'files' && (
            <div className="space-y-1 font-mono text-xs">
              {skill.files && skill.files.length > 0 ? (
                skill.files.map((file, idx) => (
                  <div key={idx} className="p-2 rounded bg-slate-950 border border-slate-800 text-slate-300 flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{file}</span>
                  </div>
                ))
              ) : (
                <p className="text-slate-500">No extra files.</p>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-border-bevel bg-recessed-well flex items-center justify-between gap-3">
          <div className="text-mono-sm text-text-sand truncate max-w-sm font-mono">
            PATH: <span className="text-text-cream">{skill.sourcePath}</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-sm font-display text-dot-label text-text-sand hover:text-text-cream hover:bg-warm-hover transition-colors duration-detent"
            >
              CLOSE
            </button>

            {onInstall && (
              <button
                onClick={handleInstallClick}
                disabled={installing}
                className="px-4 py-2 rounded-sm bg-phosphor-amber hover:bg-amber-container text-on-phosphor-amber hover:text-on-amber-container border border-border-amber font-display text-dot-label transition-colors duration-detent flex items-center gap-1.5 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>DOCK_TO_{targetAgentName?.toUpperCase()}</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
