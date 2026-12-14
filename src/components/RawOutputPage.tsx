import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ResolvedBlueprintView, SelectionState, SyntheticFile } from '../types/blueprint';
import { downloadTextFile, exportSyntheticPackZip } from '../utils/exporters';
import { buildSyntheticManifestFile } from '../utils/manifestBuilder';
import { CopyButton } from './CopyButton';

interface RawOutputPageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  activeScopeLabel?: string;
  initialFileName?: string | null;
  initialHighlightTerm?: string | null;
  onConsumeInitialFile?: () => void;
}

function renderJsonLine(line: string) {
  const keyValMatch = line.match(/^(\s*)"([^"]+)"(\s*:\s*)(.*)$/);
  if (keyValMatch) {
    const [, indent, key, colon, rest] = keyValMatch;
    return (
      <>
        <span>{indent}</span>
        <span className="text-sky-600 dark:text-sky-400">"{key}"</span>
        <span className="text-slate-400">{colon}</span>
        {renderJsonValue(rest)}
      </>
    );
  }
  return renderJsonValue(line);
}

function renderJsonValue(val: string) {
  const trimmed = val.trim();
  if (trimmed.startsWith('"')) {
    return <span className="text-emerald-700 dark:text-emerald-400">{val}</span>;
  }
  if (/^(true|false|null),?$/.test(trimmed)) {
    return <span className="text-purple-600 dark:text-purple-400 font-semibold">{val}</span>;
  }
  if (/^-?\d+(\.\d+)?,?$/.test(trimmed)) {
    return <span className="text-amber-600 dark:text-amber-300">{val}</span>;
  }
  return <span className="text-slate-700 dark:text-slate-300">{val}</span>;
}

function escapeRegExpRaw(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMatchingLineIndex(
  lines: string[],
  format: SyntheticFile['format'],
  term: string | null,
): number {
  if (!term || !term.trim()) return -1;
  const clean = term.trim();
  // Normalize leaf key if a full dot-path was passed
  const leaf = clean.includes('.') || clean.includes('[]')
    ? clean.replace(/\[\]/g, '').split('.').filter(Boolean).pop() ?? clean
    : clean;

  if (format === 'json') {
    const keyRegex = new RegExp(`^\\s*"${escapeRegExpRaw(leaf)}"\\s*:`, 'i');
    const exactIdx = lines.findIndex((l) => keyRegex.test(l));
    if (exactIdx !== -1) return exactIdx;
  }

  const lowerClean = clean.toLowerCase();
  const lowerLeaf = leaf.toLowerCase();
  const directIdx = lines.findIndex((l) => l.toLowerCase().includes(lowerClean));
  if (directIdx !== -1) return directIdx;
  if (lowerLeaf !== lowerClean) {
    return lines.findIndex((l) => l.toLowerCase().includes(lowerLeaf));
  }
  return -1;
}

function SyntaxViewer({
  file,
  highlightTerm,
  flashActive,
}: {
  file: SyntheticFile;
  highlightTerm?: string | null;
  flashActive?: boolean;
}) {
  const lines = useMemo(() => file.content.split('\n'), [file.content]);
  const matchedLineIdx = useMemo(
    () => findMatchingLineIndex(lines, file.format, highlightTerm ?? null),
    [lines, file.format, highlightTerm],
  );
  const matchedRowRef = useRef<HTMLTableRowElement | null>(null);

  useEffect(() => {
    if (matchedLineIdx < 0) return;
    const frame = window.requestAnimationFrame(() => {
      matchedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [matchedLineIdx, file.fileName, highlightTerm]);

  return (
    <table className="w-full border-collapse font-mono text-xs leading-relaxed">
      <tbody>
        {lines.map((line, idx) => {
          const isMatch = idx === matchedLineIdx;
          return (
            <tr
              key={idx}
              ref={isMatch ? matchedRowRef : undefined}
              className={`transition-colors duration-300 ${
                isMatch && flashActive
                  ? 'bg-amber-200/85 ring-1 ring-inset ring-amber-400 dark:bg-amber-500/30 dark:ring-amber-400/80'
                  : isMatch
                    ? 'bg-amber-50/90 dark:bg-amber-950/40'
                    : 'hover:bg-slate-200/40 dark:hover:bg-slate-800/40'
              }`}
            >
              <td className="w-11 select-none border-r border-slate-200 px-2.5 py-0.5 text-right text-[10px] text-slate-400 dark:border-slate-800 dark:text-slate-600">
                {idx + 1}
              </td>
              <td className="whitespace-pre px-3.5 py-0.5">
                {file.format === 'json' ? (
                  renderJsonLine(line)
                ) : file.format === 'csv' && idx === 0 ? (
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">{line}</span>
                ) : (
                  <span className="text-slate-800 dark:text-slate-200">{line}</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function getFileKey(file: SyntheticFile): string {
  return file.id ? `${file.id}::${file.fileName}` : `${file.method}::${file.fileName}`;
}

export function RawOutputPage({
  view,
  selection,
  activeScopeLabel,
  initialFileName,
  initialHighlightTerm,
  onConsumeInitialFile,
}: RawOutputPageProps) {
  const manifestFile = useMemo(
    () => buildSyntheticManifestFile(view, selection, activeScopeLabel),
    [view, selection, activeScopeLabel],
  );

  const allFiles = useMemo(
    () => [manifestFile, ...view.syntheticFiles],
    [manifestFile, view.syntheticFiles],
  );

  const [fileSearch, setFileSearch] = useState('');
  const [activeFileId, setActiveFileId] = useState<string>(() => {
    if (initialFileName) {
      const found = allFiles.find((f) => f.fileName === initialFileName);
      if (found) return getFileKey(found);
    }
    return allFiles[0] ? getFileKey(allFiles[0]) : '';
  });
  const [zipBusy, setZipBusy] = useState(false);
  const [activeHighlightTerm, setActiveHighlightTerm] = useState<string | null>(
    () => initialHighlightTerm ?? null,
  );
  const [highlightFlash, setHighlightFlash] = useState<boolean>(
    () => Boolean(initialHighlightTerm),
  );

  useEffect(() => {
    if (!initialFileName) return;
    setFileSearch('');
    const found = allFiles.find((f) => f.fileName === initialFileName);
    if (found) {
      setActiveFileId(getFileKey(found));
    }
    if (initialHighlightTerm) {
      setActiveHighlightTerm(initialHighlightTerm);
      setHighlightFlash(true);
      const timer = window.setTimeout(() => setHighlightFlash(false), 2200);
      onConsumeInitialFile?.();
      return () => window.clearTimeout(timer);
    }
    setActiveHighlightTerm(null);
    setHighlightFlash(false);
    onConsumeInitialFile?.();
  }, [initialFileName, initialHighlightTerm, allFiles, onConsumeInitialFile]);

  const filteredFiles = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    if (!q) return allFiles;
    return allFiles.filter(
      (f) =>
        f.fileName.toLowerCase().includes(q) ||
        f.sourceCommandOrPath.toLowerCase().includes(q),
    );
  }, [allFiles, fileSearch]);

  useEffect(() => {
    if (!allFiles.some((f) => getFileKey(f) === activeFileId)) {
      setActiveFileId(allFiles[0] ? getFileKey(allFiles[0]) : '');
    }
  }, [allFiles, activeFileId]);

  const activeFile =
    allFiles.find((f) => getFileKey(f) === activeFileId) ??
    filteredFiles[0] ??
    allFiles[0];

  const handleDownloadZip = async () => {
    setZipBusy(true);
    try {
      await exportSyntheticPackZip({ view, selection, activeScopeLabel });
    } finally {
      setZipBusy(false);
    }
  };

  return (
    <div className="space-y-3" data-page="raw">
      {/* Compact Top Toolbar with Inline Synthetic Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>SYNTHETIC — Official {view.blueprint.brand} Schema</span>
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {allFiles.length} synced files (incl. collection_manifest.json)
          </span>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={zipBusy || allFiles.length === 0}
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Archive className="h-3.5 w-3.5" />
          <span>{zipBusy ? 'Bundling ZIP...' : 'Download All (.zip)'}</span>
        </button>
      </div>

      {/* Full-Height Split Pane */}
      <div className="flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-210px)] min-h-[520px]">
        {/* Left Pane (280px, independently scrollable) */}
        <div className="w-full lg:w-[280px] shrink-0 flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
          <div className="border-b border-slate-200 p-2.5 dark:border-slate-800">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={fileSearch}
                onChange={(e) => setFileSearch(e.target.value)}
                placeholder="Filter files..."
                className="w-full rounded-md border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {filteredFiles.map((file) => {
              const fileKey = getFileKey(file);
              const selected = activeFile ? getFileKey(activeFile) === fileKey : false;
              const Icon =
                file.format === 'json'
                  ? FileCode2
                  : file.format === 'csv'
                    ? FileSpreadsheet
                    : FileText;
              return (
                <button
                  key={fileKey}
                  type="button"
                  onClick={() => setActiveFileId(fileKey)}
                  className={`flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-indigo-50 border-l-2 border-l-indigo-600 dark:bg-indigo-950/50 dark:border-l-indigo-400'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                      <span className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {file.fileName}
                      </span>
                      {file.id === '__collection_manifest__' && (
                        <span className="shrink-0 rounded bg-indigo-100 px-1.5 py-0.2 text-[9px] font-bold text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300">
                          Manifest Contract
                        </span>
                      )}
                      {file.schemaStatus === 'endpoint_verified' && (
                        <span className="shrink-0 rounded bg-amber-100 px-1 py-0.2 text-[9px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                          URI
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {file.sourceCommandOrPath}
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {file.format}
                  </span>
                </button>
              );
            })}
            {filteredFiles.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500">No files match.</div>
            )}
          </div>
        </div>

        {/* Right Pane (flex-1, independently scrollable) */}
        <div className="min-w-0 flex-1 flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
          {activeFile ? (
            <>
              <div className="border-b border-slate-200 px-4 py-3 space-y-2 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <h2 className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                      {activeFile.fileName}
                    </h2>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {activeFile.sourceCommandOrPath}
                    </span>
                    {activeHighlightTerm && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-900 ring-1 ring-amber-300/80 dark:bg-amber-950/70 dark:text-amber-200 dark:ring-amber-700/70">
                        Matched: &ldquo;{activeHighlightTerm}&rdquo;
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <CopyButton
                      text={activeFile.content || activeFile.sourceCommandOrPath}
                      label={activeFile.isPlaceholder ? 'Copy URI' : 'Copy'}
                      size="sm"
                    />
                    <button
                      type="button"
                      disabled={Boolean(activeFile.isPlaceholder || !activeFile.content)}
                      onClick={() =>
                        downloadTextFile(
                          activeFile.fileName,
                          activeFile.content + '\n',
                          activeFile.format === 'json'
                            ? 'application/json;charset=utf-8'
                            : 'text/plain;charset=utf-8',
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>

                {activeFile.schemaHighlights.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    {activeFile.schemaHighlights.map((note, idx) => (
                      <span
                        key={idx}
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
                      >
                        {note}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-auto bg-slate-50 dark:bg-slate-950">
                {activeFile.isPlaceholder || (activeFile.schemaStatus === 'endpoint_verified' && !activeFile.content) ? (
                  <div className="p-6">
                    <div className="max-w-2xl rounded-xl border border-amber-200/90 bg-white p-5 shadow-xs dark:border-amber-900/70 dark:bg-slate-900">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-300/80 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70">
                          URI Verified • Schema Pending
                        </span>
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          Target output: {activeFile.fileName}
                        </span>
                      </div>

                      <div className="mt-4 rounded-lg bg-slate-50 p-3 font-mono text-xs text-indigo-700 dark:bg-slate-950 dark:text-indigo-300">
                        {activeFile.sourceCommandOrPath}
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {activeFile.description}
                      </p>

                      <div className="mt-4 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                        <strong>Zero Fabricated Fields Policy:</strong> This endpoint/command URI is confirmed in the official{' '}
                        {view.blueprint.brand} vendor PDF / Developer Portal reference, and no synthetic JSON fields have been invented. Capture a live response sample to populate the exact schema.
                      </div>
                    </div>
                  </div>
                ) : (
                  <SyntaxViewer
                    file={activeFile}
                    highlightTerm={activeHighlightTerm}
                    flashActive={highlightFlash}
                  />
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-12 text-xs text-slate-500">
              No synthetic files available for current filter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
