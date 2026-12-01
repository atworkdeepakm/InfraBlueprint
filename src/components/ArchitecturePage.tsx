import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Download,
  GitBranch,
  Info,
  Maximize2,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  InfraBlockSpec,
  InfraSwimlaneSpec,
  ObjectModelEdge,
  ObjectModelNode,
  ResolvedBlueprintView,
  SelectionState,
} from '../types/blueprint';
import { exportArrowsAppJson, parseArrowsAppJson } from '../utils/exporters';

interface ArchitecturePageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  onJumpToReportSheet: (sheetName: string) => void;
}

type ArchSubView = 'infra_2d' | 'object_model';
type ObjectWorkspaceMode = 'device' | 'custom';
type NodeRole = 'entity' | 'hub' | 'bridge' | 'external';

interface StoredObjectModel {
  nodes: ObjectModelNode[];
  edges: ObjectModelEdge[];
  positions: Record<string, { x: number; y: number }>;
}

interface InfraBlockMeta {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
}

const PURE_INFRA_BLOCKS: InfraBlockMeta[] = [
  { id: 'collector', title: 'Collector Machine', subtitle: 'Python / PowerShell / Bash', detail: 'Executes read-only GET requests (HTTPS 443) or pure* --csv commands (SSH 22) using File 1 + File 2 scripts.' },
  { id: 'vir0', title: 'Management VIP (vir0)', subtitle: 'Floating Control Endpoint', detail: 'Floating virtual IP across CT0/CT1. Always target vir0 rather than ct0.eth0/ct1.eth0 so controller failovers never break collection.' },
  { id: 'purity', title: 'Purity//FA OS', subtitle: 'REST API v2 & RBAC (readonly)', detail: 'Enforces built-in readonly RBAC role, pagination envelopes (continuation_token), inline dedup/compression, and N+2 RAID-HA.' },
  { id: 'ct0', title: 'Controller CT0 (Primary)', subtitle: 'Stateless Active/Active Node', detail: 'Handles front-end SAN I/O and hosts vir0 management interface when primary.' },
  { id: 'ct1', title: 'Controller CT1 (Secondary)', subtitle: 'Stateless Active/Active Peer', detail: 'Serves active-active front-end target ports simultaneously and assumes vir0 seamlessly on failover.' },
  { id: 'pool', title: 'Global Software Pool + RAID-HA', subtitle: 'Inline Dedup & Dual-Parity', detail: 'Unifies all DirectFlash drives into a single global pool; tracks space.unique, space.snapshots, shared, and data_reduction.' },
  { id: 'dfm', title: 'DirectFlash NVMe / QLC Modules', subtitle: 'drives.json (SSD + NVRAM)', detail: 'Raw NVMe TLC (//XL, //X) or QLC (//C, //E) flash bays plus DirectFlash NVRAM write cache modules.' },
  { id: 'tports', title: 'Front-End Target Ports', subtitle: 'CT0.FC* / CT1.FC* (Target WWPN)', detail: 'Exposed via ports.json (wwn/iqn/nqn/portal) and hardware.json fc_port (raw speed bps; divide by 10^9 for Gbps).' },
  { id: 'fabric', title: 'SAN Switch Fabric', subtitle: 'FLOGI + Single-Initiator Zoning', detail: 'Brocade / Cisco MDS fabric connecting array Target WWPNs to server Initiator WWPNs (ports_initiators.json).' },
  { id: 'hbas', title: 'Server HBAs', subtitle: 'Initiator WWPN / IQN / NQN', detail: 'Normalize colonized WWNs from ports_initiators.json before joining un-colonized wwns[] in hosts.json.' },
  { id: 'hosts', title: 'Hosts & Host Groups', subtitle: 'LUN Masking via connections.json', detail: 'connections.json is the sole bridge mapping Volume Name <-> Host / Host Group + LUN ID.' },
];

const NODE_WIDTH = 204;
const NODE_HEIGHT = 62;

function getNodeRole(node: ObjectModelNode): NodeRole {
  if (node.isHub) return 'hub';
  if (node.isBridge) return 'bridge';
  if (node.isExternal) return 'external';
  return 'entity';
}

function readStoredModel(storageKey: string): StoredObjectModel | null {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return null;
    }
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredObjectModel;
    if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges) && parsed.positions) {
      return parsed;
    }
  } catch {
    // ignore corrupt or restricted localStorage
  }
  return null;
}

function writeStoredModel(storageKey: string, model: StoredObjectModel): void {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
    window.localStorage.setItem(storageKey, JSON.stringify(model));
  } catch {
    // ignore quota or storage access errors
  }
}

export function ArchitecturePage({
  view,
  selection,
  onJumpToReportSheet,
}: ArchitecturePageProps) {
  const [subView, setSubView] = useState<ArchSubView>('infra_2d');
  const [omWorkspace, setOmWorkspace] = useState<ObjectWorkspaceMode>('device');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const genericBlocks: InfraBlockSpec[] = useMemo(() => {
    if (!view.blueprint.infraSwimlanes) return [];
    return view.blueprint.infraSwimlanes.flatMap((lane) => lane.blocks);
  }, [view.blueprint.infraSwimlanes]);

  const [hoveredBlockId, setHoveredBlockId] = useState<string>(() =>
    view.blueprint.infraSwimlanes?.[0]?.blocks[0]?.id ?? 'vir0',
  );

  useEffect(() => {
    if (view.blueprint.infraSwimlanes?.[0]?.blocks[0]?.id) {
      setHoveredBlockId(view.blueprint.infraSwimlanes[0].blocks[0].id);
    } else {
      setHoveredBlockId('vir0');
    }
  }, [view.blueprint.id, view.blueprint.infraSwimlanes]);

  const deviceStorageKey = `infrablueprint_om_device_${view.blueprint.id}`;
  const customStorageKey = 'infrablueprint_om_custom';

  const buildDefaultDeviceModel = (): StoredObjectModel => {
    const pos: Record<string, { x: number; y: number }> = {};
    for (const n of view.objectModelNodes) {
      pos[n.id] = { x: n.defaultX, y: n.defaultY };
    }
    return {
      nodes: view.objectModelNodes,
      edges: view.objectModelEdges,
      positions: pos,
    };
  };

  const [modelState, setModelState] = useState<StoredObjectModel>(() => {
    return readStoredModel(deviceStorageKey) ?? buildDefaultDeviceModel();
  });

  // Reload stored model when switching device or toggling Device <-> Custom Scratch workspace
  useEffect(() => {
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setImportError(null);
    if (omWorkspace === 'custom') {
      const saved = readStoredModel(customStorageKey);
      setModelState(
        saved ?? {
          nodes: [
            {
              id: 'scratch-hub-1',
              reportName: 'Summary',
              label: 'Primary Asset Hub',
              sourceFile: 'asset_summary.json',
              isHub: true,
              primaryKey: 'asset_id',
              minUseCase: 'infra',
              defaultX: 280,
              defaultY: 260,
            },
          ],
          edges: [],
          positions: { 'scratch-hub-1': { x: 280, y: 260 } },
        },
      );
    } else {
      const saved = readStoredModel(deviceStorageKey);
      if (saved) {
        // Ensure positions exist for every node
        const pos = { ...saved.positions };
        for (const n of saved.nodes) {
          if (!pos[n.id]) pos[n.id] = { x: n.defaultX, y: n.defaultY };
        }
        setModelState({ ...saved, positions: pos });
      } else {
        setModelState(buildDefaultDeviceModel());
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [omWorkspace, deviceStorageKey, view.blueprint.id, view.objectModelNodes, view.objectModelEdges]);

  const updateModel = (updater: (prev: StoredObjectModel) => StoredObjectModel) => {
    setModelState((prev) => {
      const next = updater(prev);
      writeStoredModel(omWorkspace === 'custom' ? customStorageKey : deviceStorageKey, next);
      return next;
    });
  };

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showCardinality, setShowCardinality] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const dragStateRef = useRef<{
    nodeId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const activeDetailBlock = useMemo(() => {
    if (view.blueprint.infraSwimlanes) {
      return (
        genericBlocks.find((b) => b.id === hoveredBlockId) ??
        genericBlocks[0] ?? { title: view.blueprint.deviceFamily, subtitle: '', detail: '' }
      );
    }
    return (
      PURE_INFRA_BLOCKS.find((b) => b.id === hoveredBlockId) ??
      PURE_INFRA_BLOCKS[1]
    );
  }, [view.blueprint.infraSwimlanes, view.blueprint.deviceFamily, genericBlocks, hoveredBlockId]);

  const handleResetLayout = () => {
    setImportError(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setZoom(1);
    if (omWorkspace === 'custom') {
      const emptyModel: StoredObjectModel = { nodes: [], edges: [], positions: {} };
      setModelState(emptyModel);
      writeStoredModel(customStorageKey, emptyModel);
    } else {
      try {
        if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
          window.localStorage.removeItem(deviceStorageKey);
        }
      } catch {
        // ignore storage access errors
      }
      setModelState(buildDefaultDeviceModel());
    }
  };

  const handleAddNode = () => {
    setImportError(null);
    const id = `node-${Date.now().toString(36)}`;
    const count = modelState.nodes.length;
    const x = 200 + ((count * 170) % 760);
    const y = 140 + ((Math.floor(count / 4) * 140) % 420);
    const newNode: ObjectModelNode = {
      id,
      reportName: `Entity ${count + 1}`,
      label: `New Entity ${count + 1}`,
      sourceFile: 'endpoint.json',
      primaryKey: 'id',
      minUseCase: 'infra',
      defaultX: x,
      defaultY: y,
    };
    updateModel((prev) => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
      positions: { ...prev.positions, [id]: { x, y } },
    }));
    setSelectedEdgeId(null);
    setSelectedNodeId(id);
  };

  const handleAddEdge = () => {
    if (modelState.nodes.length < 2) return;
    setImportError(null);
    const source =
      selectedNodeId && modelState.nodes.some((n) => n.id === selectedNodeId)
        ? selectedNodeId
        : modelState.nodes[0].id;
    const targetNode = modelState.nodes.find((n) => n.id !== source) ?? modelState.nodes[1];
    const id = `edge-${Date.now().toString(36)}`;
    const newEdge: ObjectModelEdge = {
      id,
      source,
      target: targetNode.id,
      joinKey: 'id',
      cardinality: '1:N',
      minUseCase: 'infra',
    };
    updateModel((prev) => ({
      ...prev,
      edges: [...prev.edges, newEdge],
    }));
    setSelectedNodeId(null);
    setSelectedEdgeId(id);
  };

  const handleDeleteNode = (nodeId: string) => {
    updateModel((prev) => {
      const nextPos = { ...prev.positions };
      delete nextPos[nodeId];
      return {
        nodes: prev.nodes.filter((n) => n.id !== nodeId),
        edges: prev.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
        positions: nextPos,
      };
    });
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  const handleDeleteEdge = (edgeId: string) => {
    updateModel((prev) => ({
      ...prev,
      edges: prev.edges.filter((e) => e.id !== edgeId),
    }));
    if (selectedEdgeId === edgeId) setSelectedEdgeId(null);
  };

  const handleUpdateSelectedNode = (patch: Partial<ObjectModelNode> & { role?: NodeRole }) => {
    if (!selectedNodeId) return;
    updateModel((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => {
        if (n.id !== selectedNodeId) return n;
        const { role, ...rest } = patch;
        let roleFlags: Partial<ObjectModelNode> = {};
        if (role) {
          roleFlags = {
            isHub: role === 'hub',
            isBridge: role === 'bridge',
            isExternal: role === 'external',
          };
        }
        return { ...n, ...rest, ...roleFlags };
      }),
    }));
  };

  const handleUpdateSelectedEdge = (patch: Partial<ObjectModelEdge>) => {
    if (!selectedEdgeId) return;
    updateModel((prev) => ({
      ...prev,
      edges: prev.edges.map((e) => (e.id === selectedEdgeId ? { ...e, ...patch } : e)),
    }));
  };

  const handleImportArrowsJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseArrowsAppJson(text);
      setImportError(null);
      setSelectedNodeId(imported.nodes[0]?.id ?? null);
      setSelectedEdgeId(null);
      updateModel(() => imported);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse Arrows.app JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  const toSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const vbWidth = 1240 / zoom;
    const vbHeight = 720 / zoom;
    const vbX = (1240 - vbWidth) / 2;
    const vbY = (720 - vbHeight) / 2;
    return {
      x: vbX + ((clientX - rect.left) / rect.width) * vbWidth,
      y: vbY + ((clientY - rect.top) / rect.height) * vbHeight,
    };
  };

  const handlePointerDown = (
    e: React.PointerEvent<SVGGElement>,
    node: ObjectModelNode,
  ) => {
    e.stopPropagation();
    (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId);
    const pt = toSvgCoords(e.clientX, e.clientY);
    const pos = modelState.positions[node.id] ?? { x: node.defaultX, y: node.defaultY };
    dragStateRef.current = {
      nodeId: node.id,
      offsetX: pt.x - pos.x,
      offsetY: pt.y - pos.y,
    };
    setSelectedEdgeId(null);
    setSelectedNodeId(node.id);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    const clampedX = Math.max(120, Math.min(1120, pt.x - drag.offsetX));
    const clampedY = Math.max(50, Math.min(670, pt.y - drag.offsetY));
    updateModel((prev) => ({
      ...prev,
      positions: {
        ...prev.positions,
        [drag.nodeId]: { x: clampedX, y: clampedY },
      },
    }));
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const selectedNode = useMemo(
    () => modelState.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [modelState.nodes, selectedNodeId],
  );

  const selectedEdge = useMemo(
    () => modelState.edges.find((e) => e.id === selectedEdgeId) ?? null,
    [modelState.edges, selectedEdgeId],
  );

  const vbWidth = 1240 / zoom;
  const vbHeight = 720 / zoom;
  const vbX = (1240 - vbWidth) / 2;
  const vbY = (720 - vbHeight) / 2;

  const blockStyle = (id: string, accent: 'indigo' | 'emerald' | 'cyan' | 'slate') => {
    const active = hoveredBlockId === id;
    if (accent === 'indigo') {
      return active
        ? 'fill-indigo-100 stroke-indigo-600 dark:fill-indigo-950 dark:stroke-indigo-400'
        : 'fill-indigo-50 stroke-indigo-400 dark:fill-indigo-950/60 dark:stroke-indigo-600';
    }
    if (accent === 'emerald') {
      return active
        ? 'fill-emerald-100 stroke-emerald-600 dark:fill-emerald-950 dark:stroke-emerald-400'
        : 'fill-emerald-50 stroke-emerald-400 dark:fill-emerald-950/60 dark:stroke-emerald-600';
    }
    if (accent === 'cyan') {
      return active
        ? 'fill-cyan-100 stroke-cyan-600 dark:fill-cyan-950 dark:stroke-cyan-400'
        : 'fill-cyan-50 stroke-cyan-400 dark:fill-cyan-950/60 dark:stroke-cyan-600';
    }
    return active
      ? 'fill-slate-100 stroke-indigo-500 dark:fill-slate-800 dark:stroke-indigo-400'
      : 'fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700';
  };

  const renderGenericSwimlanesSvg = (lanes: InfraSwimlaneSpec[]) => (
    <svg
      viewBox="0 0 1240 600"
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-auto max-h-[68vh] block select-none"
      role="img"
      aria-label={`${view.blueprint.brand} ${view.blueprint.deviceFamily} 2D Collection Architecture Diagram`}
    >
      <defs>
        <marker
          id="generic-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" className="fill-indigo-500 dark:fill-indigo-400" />
        </marker>
      </defs>

      {lanes.slice(0, 3).map((lane, laneIdx) => {
        const laneY = 18 + laneIdx * 194;
        const laneH = 176;
        const titleColor =
          lane.accent === 'indigo'
            ? 'fill-indigo-600 dark:fill-indigo-400'
            : lane.accent === 'cyan'
              ? 'fill-cyan-700 dark:fill-cyan-400'
              : 'fill-slate-700 dark:fill-slate-300';

        const blocks = lane.blocks.slice(0, 3);
        const boxW = 326;
        const startX = 48;
        const gap = 82;

        return (
          <g key={lane.title}>
            <rect
              x="24"
              y={laneY}
              width="1192"
              height={laneH}
              rx="10"
              className="fill-white/80 stroke-slate-200 dark:fill-slate-900/60 dark:stroke-slate-800"
              strokeWidth="1.2"
            />
            <text x="42" y={laneY + 26} className={`${titleColor} text-[12px] font-bold uppercase tracking-wider`}>
              {lane.title}
            </text>

            {blocks.map((blk, bIdx) => {
              const bx = startX + bIdx * (boxW + gap);
              const by = laneY + 46;
              return (
                <g key={blk.id}>
                  {bIdx > 0 && (
                    <line
                      x1={bx - gap + 6}
                      y1={by + 52}
                      x2={bx - 8}
                      y2={by + 52}
                      strokeWidth="2"
                      markerEnd="url(#generic-arrow)"
                      className="stroke-indigo-400 dark:stroke-indigo-500"
                    />
                  )}
                  <g
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredBlockId(blk.id)}
                    onClick={() => setHoveredBlockId(blk.id)}
                  >
                    <rect
                      x={bx}
                      y={by}
                      width={boxW}
                      height={104}
                      rx="8"
                      strokeWidth="1.8"
                      className={blockStyle(blk.id, blk.accent)}
                    />
                    <text
                      x={bx + boxW / 2}
                      y={by + 34}
                      textAnchor="middle"
                      className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold"
                    >
                      {blk.title}
                    </text>
                    <text
                      x={bx + boxW / 2}
                      y={by + 57}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]"
                    >
                      {blk.subtitle}
                    </text>
                    {blk.tag && (
                      <text
                        x={bx + boxW / 2}
                        y={by + 80}
                        textAnchor="middle"
                        className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px] font-semibold"
                      >
                        {blk.tag}
                      </text>
                    )}
                  </g>
                </g>
              );
            })}

            {laneIdx < 2 && (
              <line
                x1="620"
                y1={laneY + laneH}
                x2="620"
                y2={laneY + 194}
                strokeWidth="2"
                strokeDasharray="4 4"
                markerEnd="url(#generic-arrow)"
                className="stroke-indigo-400"
              />
            )}
          </g>
        );
      })}
    </svg>
  );

  return (
    <div className="space-y-3" data-page="architecture">
      {/* Compact Top Toggle & Object Model Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSubView('infra_2d')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                subView === 'infra_2d'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>2D Infrastructure Architecture</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('object_model')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                subView === 'object_model'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>Object Model Editor</span>
            </button>
          </div>

          {subView === 'object_model' && (
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800/70">
              <button
                type="button"
                onClick={() => setOmWorkspace('device')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  omWorkspace === 'device'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Device Model ({view.blueprint.deviceFamily})
              </button>
              <button
                type="button"
                onClick={() => setOmWorkspace('custom')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  omWorkspace === 'custom'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Custom Model (From Scratch)
              </button>
            </div>
          )}
        </div>

        {subView === 'object_model' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleAddNode}
              className="inline-flex items-center gap-1 rounded border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Node</span>
            </button>

            <button
              type="button"
              disabled={modelState.nodes.length < 2}
              onClick={handleAddEdge}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>Add Arrow</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportArrowsJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import JSON</span>
            </button>

            <label className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={showCardinality}
                onChange={(e) => setShowCardinality(e.target.checked)}
                className="h-3.5 w-3.5 rounded text-indigo-600"
              />
              <span>Cardinality</span>
            </label>

            <div className="flex items-center rounded border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(2))))}
                className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-300 cursor-pointer"
                title="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
                className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-300 cursor-pointer"
                title="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="border-l border-slate-200 p-1 text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                title="Reset zoom"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetLayout}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{omWorkspace === 'custom' ? 'Clear' : 'Reset'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportArrowsAppJson({
                  nodes: modelState.nodes,
                  edges: modelState.edges,
                  positions: modelState.positions,
                  blueprint: view.blueprint,
                  useCase: selection.useCase,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Arrows.app JSON</span>
            </button>
          </div>
        )}
      </div>

      {importError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {importError}
        </div>
      )}

      {/* Main SVG Canvas — Edge-to-Edge Fit */}
      <div className="rounded-lg border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        {subView === 'infra_2d' ? (
          <div className="rounded-lg bg-slate-50/70 dark:bg-slate-950 overflow-hidden">
            {view.blueprint.infraSwimlanes ? (
              renderGenericSwimlanesSvg(view.blueprint.infraSwimlanes)
            ) : (
              <svg
                viewBox="0 0 1240 600"
                preserveAspectRatio="xMidYMid meet"
                className="w-full h-auto max-h-[68vh] block select-none"
                role="img"
                aria-label="Pure Storage FlashArray 2D Collection Architecture Diagram"
              >
                <defs>
                  <marker
                    id="infra-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" className="fill-indigo-500 dark:fill-indigo-400" />
                  </marker>
                  <marker
                    id="san-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" className="fill-cyan-600 dark:fill-cyan-400" />
                  </marker>
                </defs>

                {/* SWIMLANE 1 */}
                <rect x="24" y="18" width="1192" height="142" rx="10" className="fill-white/75 stroke-slate-200 dark:fill-slate-900/50 dark:stroke-slate-800" strokeWidth="1.2" />
                <text x="42" y="42" className="fill-indigo-600 dark:fill-indigo-400 text-[12px] font-bold uppercase tracking-wider">
                  1. Control &amp; Management Plane (Read-Only Collection Flow)
                </text>

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('collector')} onClick={() => setHoveredBlockId('collector')}>
                  <rect x="48" y="60" width="276" height="78" rx="8" strokeWidth="1.8" className={blockStyle('collector', 'indigo')} />
                  <text x="186" y="92" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[14px] font-bold">Collector Machine</text>
                  <text x="186" y="114" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">Python / PowerShell / Bash</text>
                </g>

                <line x1="324" y1="99" x2="472" y2="99" strokeWidth="2.2" markerEnd="url(#infra-arrow)" className="stroke-indigo-500 dark:stroke-indigo-400" />
                <rect x="334" y="76" width="130" height="20" rx="4" className="fill-indigo-50 stroke-indigo-200 dark:fill-indigo-950 dark:stroke-indigo-800" />
                <text x="399" y="89.5" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 font-mono text-[10px] font-semibold">
                  {selection.method === 'ssh_cli' ? 'SSH 22 · readonly' : 'HTTPS 443 · readonly'}
                </text>

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('vir0')} onClick={() => setHoveredBlockId('vir0')}>
                  <rect x="478" y="60" width="284" height="78" rx="8" strokeWidth="1.8" className={blockStyle('vir0', 'emerald')} />
                  <text x="620" y="92" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[14px] font-bold">Management VIP (vir0)</text>
                  <text x="620" y="114" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">192.0.2.10 (HA Failover Safe)</text>
                </g>

                <line x1="762" y1="99" x2="900" y2="99" strokeWidth="2.2" markerEnd="url(#infra-arrow)" className="stroke-indigo-500 dark:stroke-indigo-400" />
                <rect x="776" y="76" width="110" height="20" rx="4" className="fill-slate-100 stroke-slate-200 dark:fill-slate-800 dark:stroke-slate-700" />
                <text x="831" y="89.5" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[10px]">Auth + GET Only</text>

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('purity')} onClick={() => setHoveredBlockId('purity')}>
                  <rect x="906" y="60" width="286" height="78" rx="8" strokeWidth="1.8" className={blockStyle('purity', 'indigo')} />
                  <text x="1049" y="92" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[14px] font-bold">Purity//FA OS ({view.version.shortLabel})</text>
                  <text x="1049" y="114" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">REST API v2 · CLI --csv · RBAC</text>
                </g>

                <line x1="620" y1="138" x2="620" y2="176" strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#infra-arrow)" className="stroke-indigo-400" />

                {/* SWIMLANE 2 */}
                <rect x="24" y="182" width="1192" height="204" rx="10" className="fill-white/80 stroke-slate-300 dark:fill-slate-900/70 dark:stroke-slate-700" strokeWidth="1.5" />
                <text x="42" y="206" className="fill-slate-700 dark:fill-slate-300 text-[12px] font-bold uppercase tracking-wider">
                  2. FlashArray Hardware Chassis ({view.tier.name} · Stateless Active/Active HA Pair)
                </text>

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ct0')} onClick={() => setHoveredBlockId('ct0')}>
                  <rect x="48" y="224" width="290" height="64" rx="8" strokeWidth="1.6" className={blockStyle('ct0', 'slate')} />
                  <text x="193" y="252" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">Controller CT0 (Primary)</text>
                  <text x="193" y="272" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">controllers.json · Active I/O</text>
                </g>

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ct1')} onClick={() => setHoveredBlockId('ct1')}>
                  <rect x="48" y="302" width="290" height="64" rx="8" strokeWidth="1.6" className={blockStyle('ct1', 'slate')} />
                  <text x="193" y="330" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">Controller CT1 (Secondary)</text>
                  <text x="193" y="350" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">controllers.json · Active Peer</text>
                </g>

                <line x1="338" y1="256" x2="452" y2="288" strokeWidth="1.8" markerEnd="url(#infra-arrow)" className="stroke-slate-400 dark:stroke-slate-500" />
                <line x1="338" y1="334" x2="452" y2="302" strokeWidth="1.8" markerEnd="url(#infra-arrow)" className="stroke-slate-400 dark:stroke-slate-500" />

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('pool')} onClick={() => setHoveredBlockId('pool')}>
                  <rect x="458" y="242" width="332" height="106" rx="8" strokeWidth="1.8" className={blockStyle('pool', 'indigo')} />
                  <text x="624" y="276" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[14px] font-bold">Global Software Pool + Purity RAID-HA</text>
                  <text x="624" y="299" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[11px]">Inline Dedup · Compression · Encryption</text>
                  <text x="624" y="322" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[11px]">arrays_space.json · volumes_space.json</text>
                </g>

                <line x1="790" y1="295" x2="886" y2="295" strokeWidth="2.2" markerEnd="url(#infra-arrow)" className="stroke-indigo-500 dark:stroke-indigo-400" />

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('dfm')} onClick={() => setHoveredBlockId('dfm')}>
                  <rect x="892" y="242" width="300" height="106" rx="8" strokeWidth="1.8" className={blockStyle('dfm', 'emerald')} />
                  <text x="1042" y="276" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[14px] font-bold">DirectFlash NVMe / QLC Modules</text>
                  <text x="1042" y="299" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[11px]">{view.tier.mediaType.slice(0, 38)}</text>
                  <text x="1042" y="322" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 font-mono text-[11px]">drives.json · CH0.BAY0..BAY3 (SSD + NVRAM)</text>
                </g>

                <line x1="193" y1="386" x2="193" y2="430" strokeWidth="2" markerEnd="url(#san-arrow)" className="stroke-cyan-600 dark:stroke-cyan-400" />

                {/* SWIMLANE 3 */}
                <rect x="24" y="418" width="1192" height="164" rx="10" className="fill-white/75 stroke-slate-200 dark:fill-slate-900/50 dark:stroke-slate-800" strokeWidth="1.2" />
                <text x="42" y="442" className="fill-cyan-700 dark:fill-cyan-400 text-[12px] font-bold uppercase tracking-wider">
                  3. Data &amp; SAN Fabric Plane (Target Ports -&gt; Fabric Zoning -&gt; Initiator LUN Masking)
                </text>

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('tports')} onClick={() => setHoveredBlockId('tports')}>
                  <rect x="48" y="464" width="236" height="92" rx="8" strokeWidth="1.6" className={blockStyle('tports', 'cyan')} />
                  <text x="166" y="495" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">Front-End Target Ports</text>
                  <text x="166" y="517" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">CT0.FC0..1 / CT1.FC0..1</text>
                  <text x="166" y="537" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 font-mono text-[10px]">ports.json + hardware.json</text>
                </g>

                <line x1="284" y1="510" x2="368" y2="510" strokeWidth="2" markerEnd="url(#san-arrow)" className="stroke-cyan-600 dark:stroke-cyan-400" />
                <text x="326" y="498" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 font-mono text-[10px] font-semibold">Target WWPN</text>

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('fabric')} onClick={() => setHoveredBlockId('fabric')}>
                  <rect x="374" y="464" width="224" height="92" rx="8" strokeWidth="1.6" className={blockStyle('fabric', 'slate')} />
                  <text x="486" y="495" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">SAN Switch Fabric</text>
                  <text x="486" y="517" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">FLOGI + Single-Initiator Zoning</text>
                  <text x="486" y="537" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[10px]">ports_initiators.json</text>
                </g>

                <line x1="598" y1="510" x2="690" y2="510" strokeWidth="2" markerEnd="url(#san-arrow)" className="stroke-cyan-600 dark:stroke-cyan-400" />
                <text x="644" y="498" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 font-mono text-[10px] font-semibold">Initiator WWPN</text>

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('hbas')} onClick={() => setHoveredBlockId('hbas')}>
                  <rect x="696" y="464" width="198" height="92" rx="8" strokeWidth="1.6" className={blockStyle('hbas', 'slate')} />
                  <text x="795" y="495" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">Server HBAs</text>
                  <text x="795" y="517" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">Normalize WWN Colons</text>
                  <text x="795" y="537" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[10px]">hosts.json (wwns[])</text>
                </g>

                <line x1="894" y1="510" x2="950" y2="510" strokeWidth="2" markerEnd="url(#san-arrow)" className="stroke-cyan-600 dark:stroke-cyan-400" />

                <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('hosts')} onClick={() => setHoveredBlockId('hosts')}>
                  <rect x="956" y="464" width="236" height="92" rx="8" strokeWidth="1.6" className={blockStyle('hosts', 'cyan')} />
                  <text x="1074" y="495" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">Hosts &amp; Host Groups</text>
                  <text x="1074" y="517" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">LUN Masking (LUN ID)</text>
                  <text x="1074" y="537" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 font-mono text-[10px]">connections.json</text>
                </g>
              </svg>
            )}
          </div>
        ) : (
          <div className="rounded-lg bg-white dark:bg-slate-950 overflow-hidden">
            <svg
              ref={svgRef}
              viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
              preserveAspectRatio="xMidYMid meet"
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onClick={() => {
                setSelectedNodeId(null);
                setSelectedEdgeId(null);
              }}
              className="w-full h-auto max-h-[60vh] block select-none bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)]"
            >
              <defs>
                <marker
                  id="om-arrow"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" className="fill-slate-400 dark:fill-slate-500" />
                </marker>
                <marker
                  id="om-arrow-active"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" className="fill-indigo-600 dark:fill-indigo-400" />
                </marker>
              </defs>

              {modelState.edges.map((edge) => {
                const srcPos = modelState.positions[edge.source];
                const tgtPos = modelState.positions[edge.target];
                if (!srcPos || !tgtPos) return null;

                const dx = tgtPos.x - srcPos.x;
                const dy = tgtPos.y - srcPos.y;
                const dist = Math.hypot(dx, dy) || 1;
                const padSrc = Math.min(dist * 0.35, 76);
                const padTgt = Math.min(dist * 0.35, 84);
                const x1 = srcPos.x + (dx / dist) * padSrc;
                const y1 = srcPos.y + (dy / dist) * (padSrc * 0.65);
                const x2 = tgtPos.x - (dx / dist) * padTgt;
                const y2 = tgtPos.y - (dy / dist) * (padTgt * 0.65);

                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2;
                const isHighlighted =
                  selectedEdgeId === edge.id ||
                  selectedNodeId === edge.source ||
                  selectedNodeId === edge.target;
                const labelText = showCardinality
                  ? `${edge.joinKey} (${edge.cardinality})`
                  : edge.joinKey;

                return (
                  <g
                    key={edge.id}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedNodeId(null);
                      setSelectedEdgeId(edge.id);
                    }}
                  >
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      strokeWidth={isHighlighted ? 2.5 : 1.5}
                      markerEnd={isHighlighted ? 'url(#om-arrow-active)' : 'url(#om-arrow)'}
                      className={
                        isHighlighted
                          ? 'stroke-indigo-600 dark:stroke-indigo-400'
                          : 'stroke-slate-400 dark:stroke-slate-600'
                      }
                    />
                    <rect
                      x={midX - Math.max(48, labelText.length * 3.1)}
                      y={midY - 10}
                      width={Math.max(96, labelText.length * 6.2)}
                      height={20}
                      rx={4}
                      className={
                        selectedEdgeId === edge.id
                          ? 'fill-indigo-600 stroke-indigo-700'
                          : isHighlighted
                            ? 'fill-indigo-50 stroke-indigo-300 dark:fill-indigo-950 dark:stroke-indigo-600'
                            : 'fill-white/95 stroke-slate-200 dark:fill-slate-900/95 dark:stroke-slate-700'
                      }
                      strokeWidth={1}
                    />
                    <text
                      x={midX}
                      y={midY + 3.5}
                      textAnchor="middle"
                      className={`text-[10px] font-medium ${
                        selectedEdgeId === edge.id
                          ? 'fill-white'
                          : isHighlighted
                            ? 'fill-indigo-800 dark:fill-indigo-200'
                            : 'fill-slate-600 dark:fill-slate-300'
                      }`}
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}

              {modelState.nodes.map((node) => {
                const pos = modelState.positions[node.id] ?? { x: node.defaultX, y: node.defaultY };
                const isSelected = selectedNodeId === node.id;
                const x = pos.x - NODE_WIDTH / 2;
                const y = pos.y - NODE_HEIGHT / 2;

                const cardClasses = node.isHub
                  ? 'fill-indigo-50 stroke-indigo-600 dark:fill-indigo-950/90 dark:stroke-indigo-400'
                  : node.isBridge
                    ? 'fill-cyan-50 stroke-cyan-600 dark:fill-cyan-950/90 dark:stroke-cyan-400'
                    : node.isExternal
                      ? 'fill-amber-50 stroke-amber-600 dark:fill-amber-950/90 dark:stroke-amber-400'
                      : 'fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700';

                return (
                  <g
                    key={node.id}
                    onPointerDown={(e) => handlePointerDown(e, node)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEdgeId(null);
                      setSelectedNodeId(node.id);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={NODE_WIDTH}
                      height={NODE_HEIGHT}
                      rx={8}
                      strokeWidth={isSelected ? 2.5 : node.isHub ? 2 : 1.5}
                      className={cardClasses}
                    />
                    <text
                      x={pos.x}
                      y={y + 23}
                      textAnchor="middle"
                      className="fill-slate-900 text-[12px] font-bold dark:fill-slate-100"
                    >
                      {node.label.length > 26 ? node.label.slice(0, 25) + '…' : node.label}
                    </text>
                    <rect
                      x={x + 10}
                      y={y + 33}
                      width={NODE_WIDTH - 20}
                      height={20}
                      rx={4}
                      className="fill-slate-100 dark:fill-slate-800"
                    />
                    <text
                      x={pos.x}
                      y={y + 46.5}
                      textAnchor="middle"
                      className="fill-slate-600 font-mono text-[9.5px] dark:fill-slate-300"
                    >
                      {node.sourceFile.length > 29
                        ? node.sourceFile.slice(0, 28) + '…'
                        : node.sourceFile}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Inline Inspector & Editor Bar Underneath */}
      <div className="rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
        {subView === 'infra_2d' ? (
          <div className="flex items-center gap-2 min-w-0">
            <Info className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div className="truncate">
              <strong className="text-slate-900 dark:text-slate-100">{activeDetailBlock.title}</strong>
              {activeDetailBlock.subtitle && (
                <span className="mx-1.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                  ({activeDetailBlock.subtitle})
                </span>
              )}
              <span className="text-slate-600 dark:text-slate-300">— {activeDetailBlock.detail}</span>
            </div>
          </div>
        ) : selectedNode ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500">Label</span>
                <input
                  type="text"
                  value={selectedNode.label}
                  onChange={(e) => handleUpdateSelectedNode({ label: e.target.value })}
                  className="w-36 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500">Source File</span>
                <input
                  type="text"
                  value={selectedNode.sourceFile}
                  onChange={(e) => handleUpdateSelectedNode({ sourceFile: e.target.value })}
                  className="w-40 rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500">Key</span>
                <input
                  type="text"
                  value={selectedNode.primaryKey}
                  onChange={(e) => handleUpdateSelectedNode({ primaryKey: e.target.value })}
                  className="w-32 rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500">Role</span>
                <select
                  value={getNodeRole(selectedNode)}
                  onChange={(e) => handleUpdateSelectedNode({ role: e.target.value as NodeRole })}
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="entity">Entity</option>
                  <option value="hub">Hub</option>
                  <option value="bridge">Bridge</option>
                  <option value="external">External DB</option>
                </select>
              </label>
            </div>

            <div className="flex items-center gap-2">
              {view.blueprint.reportTabs.some((t) => t.reportName === selectedNode.reportName) && (
                <button
                  type="button"
                  onClick={() => onJumpToReportSheet(selectedNode.reportName)}
                  className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <span>Open {selectedNode.reportName}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDeleteNode(selectedNode.id)}
                className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Node</span>
              </button>
            </div>
          </div>
        ) : selectedEdge ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500">From</span>
                <select
                  value={selectedEdge.source}
                  onChange={(e) => handleUpdateSelectedEdge({ source: e.target.value })}
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {modelState.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500">To</span>
                <select
                  value={selectedEdge.target}
                  onChange={(e) => handleUpdateSelectedEdge({ target: e.target.value })}
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {modelState.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500">Join Key</span>
                <input
                  type="text"
                  value={selectedEdge.joinKey}
                  onChange={(e) => handleUpdateSelectedEdge({ joinKey: e.target.value })}
                  className="w-36 rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500">Cardinality</span>
                <select
                  value={selectedEdge.cardinality}
                  onChange={(e) =>
                    handleUpdateSelectedEdge({
                      cardinality: e.target.value as '1:1' | '1:N' | 'M:N',
                    })
                  }
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="1:1">1:1</option>
                  <option value="1:N">1:N</option>
                  <option value="M:N">M:N</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              onClick={() => handleDeleteEdge(selectedEdge.id)}
              className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Arrow</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Info className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span>
              Drag any entity node, click a node or arrow pill to edit its properties inline, or switch to{' '}
              <strong>Custom Model (From Scratch)</strong> / import an <strong>Arrows.app JSON</strong> file. Changes auto-save locally.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
