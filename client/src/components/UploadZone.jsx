import React, { useState, useRef } from 'react';
import { UploadCloud, FileArchive, FileText, CheckCircle2, AlertCircle, X, Download, ShieldCheck } from 'lucide-react';

export default function UploadZone({
  targetAgentName,
  targetDirectory,
  onUploadAndInstall
}) {
  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [overwrite, setOverwrite] = useState(true);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(Array.from(e.target.files));
    }
  };

  const addFiles = (newFiles) => {
    setFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearFiles = () => {
    setFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('files', file);
      });
      formData.append('targetDirectory', targetDirectory);
      formData.append('overwrite', overwrite ? 'true' : 'false');

      await onUploadAndInstall(formData);
      clearFiles();
    } finally {
      setUploading(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="space-y-4">
      {/* Drag & Drop Box */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-colors duration-detent ${
          isDragging
            ? 'border-cyan-400 bg-cyan-950/30 ring-4 ring-cyan-500/20'
            : 'border-slate-800 bg-slate-900/40 hover:bg-slate-900/70 hover:border-slate-700'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".zip,.md,.txt,.py,.js"
          onChange={handleFileSelect}
          className="hidden"
        />

        <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto mb-4">
          <UploadCloud className="w-8 h-8" />
        </div>

        <h3 className="text-base font-bold text-white">Drag & drop any skill file or ZIP archive</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
          Supports <span className="text-cyan-300 font-mono">.zip</span> archives (extracted automatically), single <span className="text-cyan-300 font-mono">SKILL.md</span> files, or prompt documents.
        </p>

        <div className="mt-4 inline-flex items-center space-x-2 text-xs font-semibold px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors duration-detent">
          <span>Browse Files from Computer</span>
        </div>
      </div>

      {/* Selected Files Staging List */}
      {files.length > 0 && (
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider">Ready to Install:</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold">
                {files.length} {files.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            <button
              onClick={clearFiles}
              className="text-xs text-slate-400 hover:text-slate-200 transition-colors duration-detent"
            >
              Clear All
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
            {files.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs"
              >
                <div className="flex items-center space-x-2 min-w-0">
                  {file.name.toLowerCase().endsWith('.zip') ? (
                    <FileArchive className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-200 truncate">{file.name}</div>
                    <div className="text-[10px] text-slate-500">{formatSize(file.size)}</div>
                  </div>
                </div>

                <button
                  onClick={() => removeFile(idx)}
                  className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition-colors duration-detent"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Action Row */}
          <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <label className="flex items-center space-x-2 text-xs text-slate-400 select-none cursor-pointer">
              <input
                type="checkbox"
                checked={overwrite}
                onChange={(e) => setOverwrite(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 text-cyan-500 focus:ring-0"
              />
              <span>Overwrite if already exists</span>
            </label>

            <button
              onClick={handleUpload}
              disabled={uploading}
              className="w-full sm:w-auto px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs shadow-lg shadow-cyan-500/25 transition-colors duration-detent flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Installing...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Install {files.length} {files.length === 1 ? 'Skill' : 'Skills'} to {targetAgentName}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
