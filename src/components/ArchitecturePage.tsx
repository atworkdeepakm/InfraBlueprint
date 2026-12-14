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

  const renderBrocadeSanSvg = () => {
    const methodBadge =
      selection.method === 'ssh_cli'
        ? 'SSH 22 · user role'
        : selection.method === 'web_ui'
          ? 'HTTPS 443 · Web Tools'
          : 'HTTPS 443 · user role';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto max-h-[68vh] block select-none"
        role="img"
        aria-label="Broadcom / Brocade Direct Single-Switch 2D SAN Architecture Diagram"
      >
        <defs>
          <marker
            id="br-arrow"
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
            id="br-san-arrow"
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

        {/* SWIMLANE 1: CONTROL PLANE */}
        <rect
          x="24"
          y="16"
          width="1192"
          height="148"
          rx="10"
          className="fill-white/80 stroke-slate-200 dark:fill-slate-900/55 dark:stroke-slate-800"
          strokeWidth="1.2"
        />
        <text x="42" y="40" className="fill-indigo-600 dark:fill-indigo-400 text-[12px] font-bold uppercase tracking-wider">
          1. Control &amp; Session Plane (Direct Single-Switch Collection — No SANnav)
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('collector')} onClick={() => setHoveredBlockId('collector')}>
          <rect x="44" y="58" width="286" height="84" rx="8" strokeWidth="1.8" className={blockStyle('collector', 'indigo')} />
          <text x="187" y="90" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Collector Script</text>
          <text x="187" y="112" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">Python REST (.py) | Bash SSH (.sh)</text>
          <text x="187" y="130" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px]">brocade_endpoints.txt · POST /rest/logout</text>
        </g>

        <line x1="330" y1="100" x2="472" y2="100" strokeWidth="2.2" markerEnd="url(#br-arrow)" className="stroke-indigo-500 dark:stroke-indigo-400" />
        <rect x="336" y="76" width="130" height="20" rx="4" className="fill-indigo-50 stroke-indigo-200 dark:fill-indigo-950 dark:stroke-indigo-800" />
        <text x="401" y="89.5" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 font-mono text-[10px] font-semibold">
          {methodBadge}
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('mgmt_vip')} onClick={() => setHoveredBlockId('mgmt_vip')}>
          <rect x="478" y="58" width="286" height="84" rx="8" strokeWidth="1.8" className={blockStyle('mgmt_vip', 'emerald')} />
          <text x="621" y="90" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Switch Mgmt IP / Active CP VIP</text>
          <text x="621" y="112" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">192.0.2.80 (SAN-SW-A-01)</text>
          <text x="621" y="130" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 font-mono text-[10px]">Custom_Basic Token · TLS 1.2/1.3</text>
        </g>

        <line x1="764" y1="100" x2="900" y2="100" strokeWidth="2.2" markerEnd="url(#br-arrow)" className="stroke-indigo-500 dark:stroke-indigo-400" />
        <rect x="774" y="76" width="118" height="20" rx="4" className="fill-slate-100 stroke-slate-200 dark:fill-slate-800 dark:stroke-slate-700" />
        <text x="833" y="89.5" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[10px]">Auth + GET / Show</text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('fos_vf')} onClick={() => setHoveredBlockId('fos_vf')}>
          <rect x="906" y="58" width="290" height="84" rx="8" strokeWidth="1.8" className={blockStyle('fos_vf', 'indigo')} />
          <text x="1051" y="90" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Fabric OS ({view.version.shortLabel}) + VF</text>
          <text x="1051" y="112" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">chassis.json · logical_switches.json</text>
          <text x="1051" y="130" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px]">?vf-id=&lt;FID&gt; Auto-Loop</text>
        </g>

        <line x1="621" y1="142" x2="621" y2="178" strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#br-arrow)" className="stroke-indigo-400" />

        {/* SWIMLANE 2: HARDWARE CHASSIS */}
        <rect
          x="24"
          y="184"
          width="1192"
          height="168"
          rx="10"
          className="fill-white/80 stroke-slate-300 dark:fill-slate-900/70 dark:stroke-slate-700"
          strokeWidth="1.4"
        />
        <text x="42" y="208" className="fill-slate-700 dark:fill-slate-300 text-[12px] font-bold uppercase tracking-wider">
          2. Switch Hardware Chassis ({view.tier.name} · FRUs &amp; Licensing)
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('cp_asic')} onClick={() => setHoveredBlockId('cp_asic')}>
          <rect x="44" y="226" width="330" height="104" rx="8" strokeWidth="1.7" className={blockStyle('cp_asic', 'slate')} />
          <text x="209" y="260" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Active / Standby CP &amp; ASICs</text>
          <text x="209" y="283" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">ha_status.json · maps_resources.json</text>
          <text x="209" y="305" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[10px]">CP0/CP1 Sync · 404-Safe on Fixed-Port</text>
        </g>

        <line x1="374" y1="278" x2="450" y2="278" strokeWidth="1.8" markerEnd="url(#br-arrow)" className="stroke-slate-400 dark:stroke-slate-500" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('frus')} onClick={() => setHoveredBlockId('frus')}>
          <rect x="456" y="226" width="330" height="104" rx="8" strokeWidth="1.7" className={blockStyle('frus', 'emerald')} />
          <text x="621" y="260" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">FRUs: Blades / PSUs / Fans / Sensors</text>
          <text x="621" y="283" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">fru_blades · psu · fans · sensors.json</text>
          <text x="621" y="305" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 font-mono text-[10px]">Chassis-Scope (No ?vf-id=)</text>
        </g>

        <line x1="786" y1="278" x2="862" y2="278" strokeWidth="1.8" markerEnd="url(#br-arrow)" className="stroke-slate-400 dark:stroke-slate-500" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('pod_lic')} onClick={() => setHoveredBlockId('pod_lic')}>
          <rect x="868" y="226" width="328" height="104" rx="8" strokeWidth="1.7" className={blockStyle('pod_lic', 'slate')} />
          <text x="1032" y="260" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">POD &amp; Feature Licenses</text>
          <text x="1032" y="283" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">licenses.json · pod_licenses.json</text>
          <text x="1032" y="305" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px]">48 Licensed / 16 Available POD</text>
        </g>

        <line x1="621" y1="352" x2="621" y2="380" strokeWidth="2" markerEnd="url(#br-san-arrow)" className="stroke-cyan-600 dark:stroke-cyan-400" />

        {/* SWIMLANE 3: DATA / SAN FABRIC PLANE */}
        <rect
          x="24"
          y="374"
          width="1192"
          height="226"
          rx="10"
          className="fill-white/80 stroke-slate-200 dark:fill-slate-900/55 dark:stroke-slate-800"
          strokeWidth="1.2"
        />
        <text x="42" y="398" className="fill-cyan-700 dark:fill-cyan-400 text-[12px] font-bold uppercase tracking-wider">
          3. Data &amp; SAN Fabric Plane (Initiators -&gt; FC Ports + Optics -&gt; Zoning &amp; Name Server -&gt; ISLs / Storage Targets)
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('server_hba')} onClick={() => setHoveredBlockId('server_hba')}>
          <rect x="44" y="438" width="246" height="122" rx="8" strokeWidth="1.7" className={blockStyle('server_hba', 'slate')} />
          <text x="167" y="476" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">Server HBAs (Initiators)</text>
          <text x="167" y="499" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[10.5px]">21:00:00:24:ff:31:d0:01</text>
          <text x="167" y="520" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[10px]">name_server + fdmi_hba/port</text>
        </g>

        <line x1="290" y1="499" x2="394" y2="499" strokeWidth="2.2" markerEnd="url(#br-san-arrow)" className="stroke-cyan-600 dark:stroke-cyan-400" />
        <rect x="296" y="474" width="94" height="19" rx="4" className="fill-cyan-50 stroke-cyan-200 dark:fill-cyan-950 dark:stroke-cyan-800" />
        <text x="343" y="487" textAnchor="middle" className="fill-cyan-800 dark:fill-cyan-200 font-mono text-[9.5px] font-semibold">F-Port FLOGI+FDMI</text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('fc_sfp')} onClick={() => setHoveredBlockId('fc_sfp')}>
          <rect x="400" y="438" width="276" height="122" rx="8" strokeWidth="1.8" className={blockStyle('fc_sfp', 'indigo')} />
          <text x="538" y="476" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">FC Ports + SFP Transceivers</text>
          <text x="538" y="499" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[10.5px]">fc_ports + fc_port_stats + media_sfp</text>
          <text x="538" y="520" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px]">64G bps · CRC/Sync · Tx/Rx uW DOM</text>
        </g>

        <line x1="676" y1="499" x2="854" y2="460" strokeWidth="2" markerEnd="url(#br-san-arrow)" markerStart="url(#br-san-arrow)" className="stroke-cyan-600 dark:stroke-cyan-400" />
        <line x1="676" y1="504" x2="854" y2="544" strokeWidth="2" markerEnd="url(#br-san-arrow)" markerStart="url(#br-san-arrow)" className="stroke-indigo-500 dark:stroke-indigo-400" />
        <rect x="692" y="489" width="144" height="22" rx="4" className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700" />
        <text x="764" y="503.5" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 font-mono text-[9.5px] font-semibold">Zoning + Name Server</text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('isl_trunk')} onClick={() => setHoveredBlockId('isl_trunk')}>
          <rect x="860" y="414" width="336" height="76" rx="8" strokeWidth="1.7" className={blockStyle('isl_trunk', 'cyan')} />
          <text x="1028" y="445" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">ISL / Trunks (E-Port) &lt;-&gt; Peer Switches</text>
          <text x="1028" y="467" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 font-mono text-[10.5px]">fabric_switches.json · trunks.json (SAN-SW-A-02)</text>
        </g>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('storage_target')} onClick={() => setHoveredBlockId('storage_target')}>
          <rect x="860" y="506" width="336" height="76" rx="8" strokeWidth="1.7" className={blockStyle('storage_target', 'emerald')} />
          <text x="1028" y="537" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">Storage Array Target Ports</text>
          <text x="1028" y="559" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 font-mono text-[10.5px]">52:4a:93:71:04:20:00:01 (Pure //X70 CT0.FC0)</text>
        </g>
      </svg>
    );
  };

  const renderWindowsServerSvg = () => (
    <svg
      viewBox="0 0 1240 620"
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-auto max-h-[68vh] block select-none"
      role="img"
      aria-label="Microsoft Windows Server 2D Collection Architecture Diagram"
    >
      <defs>
        <marker
          id="win-arrow"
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
          id="win-io-arrow"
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

      {/* SWIMLANE 1: CONTROL & REMOTING PLANE */}
      <rect
        x="24"
        y="16"
        width="1192"
        height="148"
        rx="10"
        className="fill-white/80 stroke-slate-200 dark:fill-slate-900/55 dark:stroke-slate-800"
        strokeWidth="1.2"
      />
      <text x="42" y="40" className="fill-indigo-600 dark:fill-indigo-400 text-[12px] font-bold uppercase tracking-wider">
        1. Control &amp; Remoting Plane (Local Admin or WinRM HTTPS 5986)
      </text>

      <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('collector')} onClick={() => setHoveredBlockId('collector')}>
        <rect x="44" y="58" width="300" height="84" rx="8" strokeWidth="1.8" className={blockStyle('collector', 'indigo')} />
        <text x="194" y="90" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Collector PowerShell Script</text>
        <text x="194" y="112" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">win_commands.txt + collect_windows.ps1</text>
        <text x="194" y="130" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px]">PowerShell 5.1 / 7+ · -TestOnly</text>
      </g>

      <line x1="344" y1="100" x2="472" y2="100" strokeWidth="2.2" markerEnd="url(#win-arrow)" className="stroke-indigo-500 dark:stroke-indigo-400" />
      <rect x="348" y="76" width="120" height="20" rx="4" className="fill-indigo-50 stroke-indigo-200 dark:fill-indigo-950 dark:stroke-indigo-800" />
      <text x="408" y="89.5" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 font-mono text-[9.5px] font-semibold">
        Local Admin | WinRM 5986
      </text>

      <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('cim_engine')} onClick={() => setHoveredBlockId('cim_engine')}>
        <rect x="478" y="58" width="322" height="84" rx="8" strokeWidth="1.8" className={blockStyle('cim_engine', 'emerald')} />
        <text x="639" y="90" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Windows PowerShell / CIM Engine</text>
        <text x="639" y="112" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">root\CIMV2 &amp; root\WMI ({view.version.shortLabel})</text>
        <text x="639" y="130" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 font-mono text-[10px]">Get-CimInstance (No wmic.exe)</text>
      </g>

      <line x1="800" y1="100" x2="886" y2="100" strokeWidth="2.2" markerEnd="url(#win-arrow)" className="stroke-indigo-500 dark:stroke-indigo-400" />

      <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('registry')} onClick={() => setHoveredBlockId('registry')}>
        <rect x="892" y="58" width="304" height="84" rx="8" strokeWidth="1.8" className={blockStyle('registry', 'indigo')} />
        <text x="1044" y="90" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">HKLM Registry Uninstall Hives</text>
        <text x="1044" y="112" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">64-bit &amp; Wow6432Node Uninstall\*</text>
        <text x="1044" y="130" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px]">NEVER Win32_Product</text>
      </g>

      <line x1="639" y1="142" x2="639" y2="178" strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#win-arrow)" className="stroke-indigo-400" />

      {/* SWIMLANE 2: OS & COMPUTE STACK */}
      <rect
        x="24"
        y="184"
        width="1192"
        height="170"
        rx="10"
        className="fill-white/80 stroke-slate-300 dark:fill-slate-900/70 dark:stroke-slate-700"
        strokeWidth="1.4"
      />
      <text x="42" y="208" className="fill-slate-700 dark:fill-slate-300 text-[12px] font-bold uppercase tracking-wider">
        2. OS &amp; Compute Stack ({view.tier.name} · WIN-APP-01.corp.local)
      </text>

      <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('hardware')} onClick={() => setHoveredBlockId('hardware')}>
        <rect x="44" y="228" width="330" height="104" rx="8" strokeWidth="1.7" className={blockStyle('hardware', 'slate')} />
        <text x="209" y="262" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Hardware / Hypervisor Layer</text>
        <text x="209" y="285" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">processors.json · physical_memory.json</text>
        <text x="209" y="307" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[10px]">CPU Sockets, Cores, DIMMs &amp; BIOS Serial</text>
      </g>

      <line x1="374" y1="280" x2="450" y2="280" strokeWidth="1.8" markerEnd="url(#win-arrow)" className="stroke-slate-400 dark:stroke-slate-500" />

      <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('os_kernel')} onClick={() => setHoveredBlockId('os_kernel')}>
        <rect x="456" y="228" width="344" height="104" rx="8" strokeWidth="1.7" className={blockStyle('os_kernel', 'emerald')} />
        <text x="628" y="262" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Windows Server OS Kernel</text>
        <text x="628" y="285" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">os_info · services · processes · local_users</text>
        <text x="628" y="307" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 font-mono text-[10px]">Services StartName, PIDs, Local Admins</text>
      </g>

      <line x1="800" y1="280" x2="870" y2="280" strokeWidth="1.8" markerEnd="url(#win-arrow)" className="stroke-slate-400 dark:stroke-slate-500" />

      <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('licensing_wsfc')} onClick={() => setHoveredBlockId('licensing_wsfc')}>
        <rect x="876" y="228" width="320" height="104" rx="8" strokeWidth="1.7" className={blockStyle('licensing_wsfc', 'slate')} />
        <text x="1036" y="262" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Licensing, HotFixes &amp; WSFC</text>
        <text x="1036" y="285" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]">os_licensing.json · hotfixes_and_cluster</text>
        <text x="1036" y="307" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px]">8/16 Core Rule · CLU-SQL-01 CSVs</text>
      </g>

      <line x1="628" y1="354" x2="628" y2="380" strokeWidth="2" markerEnd="url(#win-io-arrow)" className="stroke-cyan-600 dark:stroke-cyan-400" />

      {/* SWIMLANE 3: STORAGE & NETWORK I/O PLANE */}
      <rect
        x="24"
        y="376"
        width="1192"
        height="224"
        rx="10"
        className="fill-white/80 stroke-slate-200 dark:fill-slate-900/55 dark:stroke-slate-800"
        strokeWidth="1.2"
      />
      <text x="42" y="400" className="fill-cyan-700 dark:fill-cyan-400 text-[12px] font-bold uppercase tracking-wider">
        3. Storage &amp; Network I/O Plane (Block Disks vs Volumes · SAN HBAs/MPIO · NICs &amp; TCP/UDP Process Sockets)
      </text>

      <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('hba_mpio')} onClick={() => setHoveredBlockId('hba_mpio')}>
        <rect x="44" y="432" width="320" height="126" rx="8" strokeWidth="1.7" className={blockStyle('hba_mpio', 'indigo')} />
        <text x="204" y="470" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">FC HBAs -&gt; MPIO -&gt; SAN LUNs</text>
        <text x="204" y="494" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[10.5px]">hba_ports.json + mpio_disks.json</text>
        <text x="204" y="516" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 font-mono text-[10px]">PortWWN 21:00:00:24:FF:31:D0:01 (4 Paths)</text>
      </g>

      <line x1="364" y1="495" x2="438" y2="495" strokeWidth="2" markerEnd="url(#win-io-arrow)" className="stroke-cyan-600 dark:stroke-cyan-400" />
      <text x="401" y="483" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 font-mono text-[9.5px] font-semibold">SerialNumber</text>

      <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('disk_vol')} onClick={() => setHoveredBlockId('disk_vol')}>
        <rect x="444" y="432" width="352" height="126" rx="8" strokeWidth="1.8" className={blockStyle('disk_vol', 'cyan')} />
        <text x="620" y="470" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13.5px] font-bold">Physical Disks -&gt; Partitions -&gt; Volumes</text>
        <text x="620" y="494" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[10.5px]">physical_disks + partitions + volumes.json</text>
        <text x="620" y="516" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 font-mono text-[10px]">Get-Disk (Block) != Get-Volume (C:/D:)</text>
      </g>

      <line x1="796" y1="495" x2="862" y2="495" strokeWidth="1.6" strokeDasharray="4 4" className="stroke-slate-400 dark:stroke-slate-600" />

      <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('net_deps')} onClick={() => setHoveredBlockId('net_deps')}>
        <rect x="868" y="432" width="328" height="126" rx="8" strokeWidth="1.7" className={blockStyle('net_deps', 'cyan')} />
        <text x="1032" y="470" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">NICs (IP/MAC) -&gt; TCP/UDP Sockets</text>
        <text x="1032" y="494" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[10.5px]">net_ip_config + tcp_connections + udp</text>
        <text x="1032" y="516" textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 font-mono text-[10px]">192.0.2.30 · Bound OwningProcess PID</text>
      </g>
    </svg>
  );

  const renderVmwareVsphereSvg = () => {
    const isRest = selection.method === 'vcenter_rest';
    const isRvTools = selection.method === 'rvtools';
    const collectorLabel = isRvTools
      ? 'RVTools 4.8.2 (.xlsx Export)'
      : isRest
        ? 'collect_vsphere_rest.py (Python 3)'
        : 'collect_vsphere_powercli.ps1 (PowerCLI)';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="VMware vSphere / ESXi Pre-Parsing Data Collection Architecture"
      >
        <defs>
          <marker
            id="vs-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#4f46e5" />
          </marker>
          <marker
            id="vs-arrow-cyan"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0891b2" />
          </marker>
        </defs>

        {/* Top Header Banner */}
        <rect x="20" y="14" width="1200" height="36" rx="8" fill="#1e1b4b" />
        <text x="36" y="37" fill="#ffffff" fontSize="13" fontWeight="700">
          VMware vSphere / ESXi — Single vCenter / Standalone ESXi Collection Flow
        </text>
        <rect
          x="875"
          y="20"
          width="330"
          height="24"
          rx="12"
          fill={isRest ? '#fef2f2' : '#ecfdf5'}
        />
        <text
          x="1040"
          y="36"
          textAnchor="middle"
          fill={isRest ? '#991b1b' : '#065f46'}
          fontSize="11"
          fontWeight="700"
        >
          {isRvTools
            ? 'Method: RVTools 4.8.2 (20 Tabs · 0 Unmapped)'
            : isRest
              ? 'Method: vCenter REST /api/* (Partial · HBA/LUN Gaps)'
              : 'Method: VCF.PowerCLI (17 Cmdlets · 0 Unmapped)'}
        </text>

        {/* LAYER 1: CONTROL & GOVERNANCE PLANE */}
        <text x="24" y="68" fill="#4f46e5" fontSize="11" fontWeight="700">
          1. CONTROL & LIFECYCLE PLANE (HTTPS TCP 443 · READ-ONLY ROLE)
        </text>

        {/* Collector Jump Host */}
        <rect x="24" y="76" width="265" height="128" rx="10" fill="#eef2ff" stroke="#6366f1" strokeWidth="1.5" />
        <text x="38" y="98" fill="#1e1b4b" fontSize="12" fontWeight="700">
          Collector Jump Host
        </text>
        <text x="38" y="116" fill="#4338ca" fontSize="10.5" fontWeight="600">
          {collectorLabel}
        </text>
        <text x="38" y="136" fill="#334155" fontSize="10">
          • Outbound HTTPS TCP 443 only
        </text>
        <text x="38" y="152" fill="#334155" fontSize="10">
          • Auth: ReadOnly (+ Global.Licenses)
        </text>
        <text x="38" y="168" fill="#334155" fontSize="10">
          • Zero ESXi SSH (port 22) required
        </text>
        <text x="38" y="188" fill="#0f766e" fontSize="9.5" fontWeight="600">
          finally: Disconnect-VIServer / DELETE /api/session
        </text>

        {/* Arrow Collector -> vCenter */}
        <line x1="289" y1="140" x2="345" y2="140" stroke="#4f46e5" strokeWidth="2" markerEnd="url(#vs-arrow)" />
        <text x="317" y="130" textAnchor="middle" fill="#4338ca" fontSize="9" fontWeight="600">
          443
        </text>

        {/* vCenter Server Umbrella */}
        <rect x="350" y="76" width="355" height="128" rx="10" fill="#ffffff" stroke="#4f46e5" strokeWidth="1.8" />
        <text x="366" y="98" fill="#0f172a" fontSize="12" fontWeight="700">
          vCenter Server Umbrella (VC-PROD-01.corp.local)
        </text>
        <text x="366" y="116" fill="#475569" fontSize="10.5">
          192.0.2.40 · Version 8.0.3 (Build 24022515)
        </text>
        <text x="366" y="136" fill="#334155" fontSize="10">
          • Datacenter: DC-EAST -&gt; Cluster: CLU-PROD-01 (HA/DRS)
        </text>
        <text x="366" y="152" fill="#334155" fontSize="10">
          • vcenter_version.json · datacenters.json · clusters.json
        </text>
        <text x="366" y="168" fill="#334155" fontSize="10">
          • resource_pools.json · Content.LicenseManager
        </text>
        <text x="366" y="188" fill="#4338ca" fontSize="9.5" fontWeight="600">
          Note: Pre-7.0 U2 REST used /rest/com/vmware/cis/session
        </text>

        {/* Arrow vCenter -> License & Lifecycle */}
        <line x1="705" y1="140" x2="758" y2="140" stroke="#4f46e5" strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#vs-arrow)" />
        <text x="731" y="130" textAnchor="middle" fill="#475569" fontSize="9">
          Join
        </text>

        {/* Licenses & Broadcom EOL DB */}
        <rect
          x="763"
          y="76"
          width="453"
          height="128"
          rx="10"
          fill="#fffbeb"
          stroke={isRest ? '#dc2626' : '#d97706'}
          strokeWidth="1.6"
        />
        <text x="778" y="98" fill="#78350f" fontSize="12" fontWeight="700">
          Licenses (16-Core Socket Rule) &amp; External Broadcom EOL DB
        </text>
        <text x="778" y="117" fill="#92400e" fontSize="10">
          • licenses.json: CostUnit (cpuCores), Total=192, Used=128
        </text>
        <text x="778" y="134" fill="#92400e" fontSize="10">
          • Broadcom Subscription Rule: Sockets x max(CoresPerSocket, 16)
        </text>
        <text x="778" y="152" fill="#78350f" fontSize="10" fontWeight="600">
          • External EoGS Join (Build): 7.0 EoGS Oct 2, 2025 (KB 415405) | 8.0 Oct 11, 2027 (KB 459135)
        </text>
        <text
          x="778"
          y="186"
          fill={isRest ? '#dc2626' : '#065f46'}
          fontSize="9.5"
          fontWeight="700"
        >
          {isRest
            ? '⚠ UNMAPPED in vCenter REST /api/*: CIS LicenseManager requires PowerCLI / RVTools'
            : '✓ Full License + Physical Socket Core Coverage via PowerCLI / RVTools vLicense'}
        </text>

        {/* LAYER 2: TWO HUBS + ONE BRIDGE (ESXi -> Datastore <- VMs) */}
        <text x="24" y="232" fill="#0f766e" fontSize="11" fontWeight="700">
          2. TOPOLOGY BRIDGE (ESXi HUB #1 &lt;--&gt; SHARED DATASTORE BRIDGE &lt;--&gt; VM WORKLOAD HUB #2)
        </text>

        {/* ESXi Host Hub #1 */}
        <rect
          x="24"
          y="240"
          width="375"
          height="150"
          rx="10"
          fill="#ffffff"
          stroke={isRest ? '#dc2626' : '#4f46e5'}
          strokeWidth="1.6"
        />
        <text x="40" y="263" fill="#0f172a" fontSize="12" fontWeight="700">
          ESXi Hosts (Hub #1) — esxi_hosts.json
        </text>
        <text x="40" y="281" fill="#475569" fontSize="10">
          esxi-prod-01.corp.local &amp; esxi-prod-02.corp.local (CLU-PROD-01)
        </text>
        <text x="40" y="301" fill="#334155" fontSize="10">
          • Hardware: Dell PowerEdge R760 · BIOS SVCTAG-9X4B21
        </text>
        <text x="40" y="317" fill="#334155" fontSize="10">
          • Compute: 2 Sockets x 32 Cores (64) · 1024 GB RAM · 134,400 MHz
        </text>
        <text x="40" y="333" fill="#334155" fontSize="10">
          • Release: ESXi 8.0.3 (Build 24022510) -&gt; External KB Lookup
        </text>
        <text x="40" y="376" fill={isRest ? '#dc2626' : '#059669'} fontSize="9.5" fontWeight="700">
          {isRest
            ? '⚠ /api/vcenter/host returns Name/State ONLY (Hardware/CPU/Build UNMAPPED)'
            : '✓ Full Hardware, Sockets/Cores, Serial & Version captured'}
        </text>

        {/* Arrow vCenter -> ESXi */}
        <line x1="480" y1="204" x2="260" y2="240" stroke="#4f46e5" strokeWidth="1.6" markerEnd="url(#vs-arrow)" />

        {/* Datastore Shared Bridge */}
        <rect x="435" y="240" width="355" height="150" rx="10" fill="#ecfdf5" stroke="#059669" strokeWidth="1.8" />
        <text x="451" y="263" fill="#064e3b" fontSize="12" fontWeight="700">
          Datastores (Shared Bridge) — datastores.json
        </text>
        <text x="451" y="282" fill="#047857" fontSize="10" fontWeight="600">
          DS-PURE-VMFS-01 (VMFS 6.82 · 8191.75 GB / 4912.3 Free)
        </text>
        <text x="451" y="301" fill="#334155" fontSize="10">
          • Extent NAA: naa.624a9370a1b2c3d4e5f6000100010011
        </text>
        <text x="451" y="318" fill="#334155" fontSize="10">
          • DS-NFS-ISO-01 (NFS 4.1): 192.0.2.90:/exports/iso_repo
        </text>
        <text x="451" y="335" fill="#334155" fontSize="10">
          • MultipleHostAccess=true (Shared Cluster SAN Storage)
        </text>
        <text x="451" y="376" fill={isRest ? '#b45309' : '#065f46'} fontSize="9.5" fontWeight="700">
          {isRest
            ? '⚠ /api/vcenter/datastore omits VmfsExtentNAA & NFS export path'
            : '✓ Directly joins VMFS Extent NAA to ESXi SCSI LUN CanonicalName'}
        </text>

        {/* Arrows ESXi <-> Datastore <-> VMs */}
        <line x1="399" y1="315" x2="432" y2="315" stroke="#0891b2" strokeWidth="2" markerEnd="url(#vs-arrow-cyan)" />
        <line x1="826" y1="315" x2="793" y2="315" stroke="#0891b2" strokeWidth="2" markerEnd="url(#vs-arrow-cyan)" />

        {/* Virtual Machines Hub #2 */}
        <rect x="826" y="240" width="390" height="150" rx="10" fill="#ffffff" stroke="#0891b2" strokeWidth="1.8" />
        <text x="842" y="263" fill="#0f172a" fontSize="12" fontWeight="700">
          Virtual Machines (Hub #2) — vms.json
        </text>
        <text x="842" y="281" fill="#0e7490" fontSize="10">
          VM-SQL-01 (8 vCPU · 64 GB) &amp; VM-APP-02 (4 vCPU · 16 GB)
        </text>
        <text x="842" y="301" fill="#334155" fontSize="10">
          • GuestOSConfigured vs Running OS + VMware Tools (toolsOk)
        </text>
        <text x="842" y="317" fill="#334155" fontSize="10">
          • Primary IP (192.0.2.101 / .102) &amp; Hardware Version (vmx-21)
        </text>
        <text x="842" y="335" fill="#b45309" fontSize="10" fontWeight="600">
          • Trap: ProvisionedSpaceGB (2144.2) != UsedSpaceGB (1680.5)
        </text>
        <text x="842" y="376" fill="#0f766e" fontSize="9.5" fontWeight="600">
          Never sum ProvisionedSpaceGB + UsedSpaceGB or raw VMDK totals
        </text>

        {/* LAYER 3: SAN HBA/LUNS, VMDK/SNAPSHOTS & NETWORK */}
        <text x="24" y="422" fill="#0891b2" fontSize="11" fontWeight="700">
          3. STORAGE FABRIC (HEX WWNs + NAA LUNs), VMDK / SNAPSHOTS &amp; VIRTUAL NETWORKING
        </text>

        {/* FC HBAs & SCSI LUNs */}
        <rect
          x="24"
          y="432"
          width="375"
          height="164"
          rx="10"
          fill="#f0fdfa"
          stroke={isRest ? '#dc2626' : '#0891b2'}
          strokeWidth="1.6"
        />
        <text x="40" y="455" fill="#164e63" fontSize="12" fontWeight="700">
          FC HBAs (Hex WWN), SCSI LUNs &amp; Multipathing
        </text>
        <text x="40" y="474" fill="#0e7490" fontSize="10">
          esxi_hba.json · esxi_scsi_luns.json · esxi_scsi_paths.json
        </text>
        <text x="40" y="494" fill="#334155" fontSize="10">
          • vmhba64 -&gt; PortWWN 21:00:00:24:ff:31:d0:01 (UInt64 -&gt; Hex!)
        </text>
        <text x="40" y="511" fill="#334155" fontSize="10">
          • CanonicalName: naa.624a9370a1b2c3d4e5f6000100010011 (8192 GB)
        </text>
        <text x="40" y="528" fill="#334155" fontSize="10">
          • Multipath: RoundRobin (IOPS=1) · Array Target: 52:4A:93:...
        </text>
        <text x="40" y="578" fill={isRest ? '#dc2626' : '#065f46'} fontSize="9.5" fontWeight="700">
          {isRest
            ? '⚠ UNMAPPED in vCenter REST /api/*: Use PowerCLI or RVTools vHBA/vMultipath'
            : '✓ Joins directly to Pure FlashArray / Brocade SAN Initiator WWNs'}
        </text>

        {/* Arrow ESXi -> HBA/LUN & HBA/LUN -> Datastore */}
        <line x1="210" y1="390" x2="210" y2="429" stroke="#0891b2" strokeWidth="1.8" markerEnd="url(#vs-arrow-cyan)" />
        <line x1="399" y1="455" x2="465" y2="392" stroke="#059669" strokeWidth="1.8" strokeDasharray="4,3" markerEnd="url(#vs-arrow-cyan)" />

        {/* VMDKs & Snapshots */}
        <rect
          x="435"
          y="432"
          width="355"
          height="164"
          rx="10"
          fill="#ffffff"
          stroke={isRest ? '#dc2626' : '#6366f1'}
          strokeWidth="1.6"
        />
        <text x="451" y="455" fill="#0f172a" fontSize="12" fontWeight="700">
          vDisks (VMDK / RDM) &amp; VM Snapshots
        </text>
        <text x="451" y="474" fill="#4338ca" fontSize="10">
          vm_harddisks.json · vm_snapshots.json
        </text>
        <text x="451" y="494" fill="#334155" fontSize="10">
          • [DS-PURE-VMFS-01] VM-SQL-01.vmdk (Thin 120G / EZT 2000G)
        </text>
        <text x="451" y="511" fill="#334155" fontSize="10">
          • RDM Disks expose ScsiCanonicalName (naa.*) for raw SAN mapping
        </text>
        <text x="451" y="528" fill="#b45309" fontSize="10" fontWeight="600">
          • Snapshot: Pre-Patch-Nov2026 (142.8 GB delta · 13.5 Days old)
        </text>
        <text x="451" y="578" fill={isRest ? '#dc2626' : '#065f46'} fontSize="9.5" fontWeight="700">
          {isRest
            ? '⚠ Snapshots & RDM NAA are UNMAPPED in vCenter REST /api/*'
            : '✓ Flag snapshots &gt;3 days old prior to storage migration'}
        </text>

        {/* Arrow VM -> VMDK & VMDK -> Datastore */}
        <line x1="920" y1="390" x2="792" y2="455" stroke="#4f46e5" strokeWidth="1.8" markerEnd="url(#vs-arrow)" />
        <line x1="612" y1="432" x2="612" y2="393" stroke="#059669" strokeWidth="1.6" strokeDasharray="4,3" markerEnd="url(#vs-arrow-cyan)" />

        {/* vSwitches, PortGroups & vmknic/vNIC */}
        <rect x="826" y="432" width="390" height="164" rx="10" fill="#f8fafc" stroke="#475569" strokeWidth="1.6" />
        <text x="842" y="455" fill="#0f172a" fontSize="12" fontWeight="700">
          vSwitches, PortGroups, vmknics &amp; VM vNICs
        </text>
        <text x="842" y="474" fill="#475569" fontSize="10">
          virtual_switches.json · virtual_portgroups.json · esxi_vmknics.json · vm_nics.json
        </text>
        <text x="842" y="494" fill="#334155" fontSize="10">
          • vDS-Prod-01 (Distributed, MTU 9000) &amp; vSwitch0 (Standard, MTU 1500)
        </text>
        <text x="842" y="511" fill="#334155" fontSize="10">
          • PG-Prod-App-VLAN110 -&gt; VMXNET3 00:50:56:9b:10:01
        </text>
        <text x="842" y="528" fill="#334155" fontSize="10">
          • vmk0 (192.0.2.41 · Mgmt) | vmk1 (198.51.100.41 · vMotion · 9000)
        </text>
        <text x="842" y="578" fill={isRest ? '#b45309' : '#0f766e'} fontSize="9.5" fontWeight="700">
          {isRest
            ? '⚠ VLAN IDs, MTU & vmknic services omitted in /api/vcenter/network'
            : '✓ Full L2 VLAN, MTU 9000 Jumbo & vMotion/SAN vmknic visibility'}
        </text>

        {/* Arrow VM -> Network */}
        <line x1="1030" y1="390" x2="1030" y2="429" stroke="#4f46e5" strokeWidth="1.8" markerEnd="url(#vs-arrow)" />
      </svg>
    );
  };

  const renderEnterpriseLinuxSvg = () => {
    const isSos = selection.method === 'sos_bundle';
    const isGui = selection.method === 'web_ui';
    const collectorLabel = isSos
      ? 'sos report / supportconfig Archive'
      : isGui
        ? 'Cockpit (:9090) / SUSE YaST UI'
        : 'collect_linux.sh + linux_commands.txt';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Enterprise Linux Pre-Parsing Data Collection Architecture"
      >
        <defs>
          <marker
            id="lnx-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#4f46e5" />
          </marker>
          <marker
            id="lnx-arrow-cyan"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0891b2" />
          </marker>
        </defs>

        {/* Top Header Banner */}
        <rect x="20" y="14" width="1200" height="36" rx="8" fill="#1e1b4b" />
        <text x="36" y="37" fill="#ffffff" fontSize="13" fontWeight="700">
          Enterprise Linux (RHEL / Ubuntu LTS / SLES) — Single-Host Collection Flow (LNX-APP-01.corp.local · 192.0.2.35)
        </text>
        <rect x="860" y="20" width="345" height="24" rx="12" fill="#ecfdf5" />
        <text x="1032" y="36" textAnchor="middle" fill="#065f46" fontSize="11" fontWeight="700">
          {isSos
            ? 'Method: sos report / supportconfig (Runbook)'
            : isGui
              ? 'Method: Cockpit HTTPS 9090 / YaST (Manual)'
              : 'Method: Native Bash CLI (22 Targets · 0 Unmapped)'}
        </text>

        {/* LAYER 1: CONTROL PLANE & USER SPACE TOOLS */}
        <text x="24" y="68" fill="#4f46e5" fontSize="11" fontWeight="700">
          1. CONTROL PLANE &amp; USER-SPACE CLI ENGINE (/etc/os-release AUTO-DETECTION)
        </text>

        {/* Collector Bash Script */}
        <rect x="24" y="76" width="320" height="126" rx="10" fill="#eef2ff" stroke="#6366f1" strokeWidth="1.5" />
        <text x="40" y="98" fill="#1e1b4b" fontSize="12" fontWeight="700">
          Collector Bash Script (2 Files)
        </text>
        <text x="40" y="116" fill="#4338ca" fontSize="10.5" fontWeight="600">
          {collectorLabel}
        </text>
        <text x="40" y="135" fill="#334155" fontSize="10">
          • Local root/sudo OR Remote SSH TCP 22 (--ssh)
        </text>
        <text x="40" y="151" fill="#334155" fontSize="10">
          • --test dry-run verifies sudo &amp; core binaries
        </text>
        <text x="40" y="167" fill="#334155" fontSize="10">
          • RHEL 8 MOUNTPOINT &amp; RHEL 7 text auto-fallback
        </text>
        <text x="40" y="187" fill="#b91c1c" fontSize="9.5" fontWeight="700">
          Strictly NEVER reads /etc/shadow hashes
        </text>

        {/* Arrow Collector -> User Space */}
        <line x1="344" y1="139" x2="404" y2="139" stroke="#4f46e5" strokeWidth="2" markerEnd="url(#lnx-arrow)" />
        <text x="374" y="129" textAnchor="middle" fill="#4338ca" fontSize="9" fontWeight="600">
          sudo
        </text>

        {/* User Space Tools */}
        <rect x="408" y="76" width="490" height="126" rx="10" fill="#ffffff" stroke="#4f46e5" strokeWidth="1.8" />
        <text x="424" y="98" fill="#0f172a" fontSize="12" fontWeight="700">
          User-Space Inspection Tools (Zero Agents / Zero Python Needed)
        </text>
        <text x="424" y="118" fill="#334155" fontSize="10">
          • Hardware &amp; CPU: lscpu -J · dmidecode -t system -t bios -t memory
        </text>
        <text x="424" y="135" fill="#334155" fontSize="10">
          • Storage &amp; FS: lsblk -J -b · pvs/vgs/lvs --reportformat json · df -P -B1 -T
        </text>
        <text x="424" y="152" fill="#334155" fontSize="10">
          • Network &amp; Deps: ip -j addr/link/route · ss -tulnap · firewall-cmd / ufw
        </text>
        <text x="424" y="169" fill="#334155" fontSize="10">
          • OS Stack: rpm -qa (RHEL/SLES) | dpkg-query (Ubuntu) · systemctl · ps · podman
        </text>
        <text x="424" y="188" fill="#065f46" fontSize="9.5" fontWeight="600">
          ✓ Graceful skips when SAN multipath, LVM, or Podman/Docker are absent
        </text>

        {/* Arrow User Space -> External DB */}
        <line x1="898" y1="139" x2="942" y2="139" stroke="#4f46e5" strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#lnx-arrow)" />

        {/* External Lifecycle / CVE Box */}
        <rect x="946" y="76" width="270" height="126" rx="10" fill="#fffbeb" stroke="#d97706" strokeWidth="1.6" />
        <text x="962" y="98" fill="#78350f" fontSize="12" fontWeight="700">
          External EOL &amp; CVE DB
        </text>
        <text x="962" y="118" fill="#92400e" fontSize="10">
          Join: Distro + Kernel + RPM/DEB
        </text>
        <text x="962" y="136" fill="#92400e" fontSize="10">
          • Red Hat Errata (7/8/9/10)
        </text>
        <text x="962" y="152" fill="#92400e" fontSize="10">
          • Ubuntu Cycle (20.04–26.04)
        </text>
        <text x="962" y="168" fill="#92400e" fontSize="10">
          • SUSE Lifecycle (SP4–SLES 16)
        </text>
        <text x="962" y="187" fill="#065f46" fontSize="9.5" fontWeight="600">
          Offline Join (NOT unmapped)
        </text>

        {/* LAYER 2: LINUX KERNEL SPACE (/proc, /sys, /etc, SMBIOS) */}
        <text x="24" y="230" fill="#0f766e" fontSize="11" fontWeight="700">
          2. LINUX KERNEL VIRTUAL FILESYSTEMS &amp; HARDWARE INTERFACE (LNX-APP-01.corp.local)
        </text>

        {/* Kernel Frame */}
        <rect x="24" y="238" width="1192" height="154" rx="10" fill="#ffffff" stroke="#0f766e" strokeWidth="1.8" />
        <text x="40" y="260" fill="#0f172a" fontSize="12" fontWeight="700">
          Linux Kernel Space (5.14.0-503.14.1.el9_5.x86_64 · Bare Metal / VMware / KVM)
        </text>

        {/* /proc card */}
        <rect x="40" y="274" width="275" height="104" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="54" y="294" fill="#0f172a" fontSize="11.5" fontWeight="700">
          /proc Virtual Filesystem
        </text>
        <text x="54" y="313" fill="#334155" fontSize="10">
          • /proc/meminfo -&gt; meminfo.txt
        </text>
        <text x="54" y="329" fill="#334155" fontSize="10">
          • /proc/uptime -&gt; uptime_virt.txt
        </text>
        <text x="54" y="346" fill="#b45309" fontSize="9.5" fontWeight="700">
          ⚠ kB in meminfo = binary KiB (1024)
        </text>
        <text x="54" y="364" fill="#475569" fontSize="9.5">
          536,870,912 KiB = 512 GiB RAM
        </text>

        {/* /sys card */}
        <rect x="335" y="274" width="280" height="104" rx="8" fill="#f0fdfa" stroke="#5eead4" strokeWidth="1.2" />
        <text x="349" y="294" fill="#134e4a" fontSize="11.5" fontWeight="700">
          /sys Kernel sysfs Bus
        </text>
        <text x="349" y="313" fill="#334155" fontSize="10">
          • /sys/class/fc_host/host*/port_name
        </text>
        <text x="349" y="329" fill="#334155" fontSize="10">
          • /sys/block &amp; /sys/class/net
        </text>
        <text x="349" y="346" fill="#0f766e" fontSize="9.5" fontWeight="700">
          Zero optional systool needed
        </text>
        <text x="349" y="364" fill="#475569" fontSize="9.5">
          Strip 0x -&gt; 21:00:00:24:ff:31:d0:05
        </text>

        {/* /etc card */}
        <rect x="635" y="274" width="275" height="104" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="649" y="294" fill="#0f172a" fontSize="11.5" fontWeight="700">
          /etc Configuration Tree
        </text>
        <text x="649" y="313" fill="#334155" fontSize="10">
          • /etc/os-release + /etc/fstab
        </text>
        <text x="649" y="329" fill="#334155" fontSize="10">
          • /etc/passwd + /etc/group + /etc/resolv.conf
        </text>
        <text x="649" y="346" fill="#0f766e" fontSize="9.5" fontWeight="700">
          ✓ Safe read-only identity &amp; wheel/sudo
        </text>
        <text x="649" y="364" fill="#b91c1c" fontSize="9.5" fontWeight="700">
          ✕ /etc/shadow hashes strictly excluded
        </text>

        {/* SMBIOS / DMI card */}
        <rect x="930" y="274" width="270" height="104" rx="8" fill="#eef2ff" stroke="#a5b4fc" strokeWidth="1.2" />
        <text x="944" y="294" fill="#1e1b4b" fontSize="11.5" fontWeight="700">
          SMBIOS / DMI Firmware
        </text>
        <text x="944" y="313" fill="#334155" fontSize="10">
          • Dell Inc. PowerEdge R760
        </text>
        <text x="944" y="329" fill="#334155" fontSize="10">
          • Serial: SVCTAG-LNX01 · 2x32 Cores
        </text>
        <text x="944" y="346" fill="#4338ca" fontSize="9.5" fontWeight="600">
          dmi_hardware.txt + dmi_memory.txt
        </text>
        <text x="944" y="364" fill="#475569" fontSize="9.5">
          DIMM A1 (64G DDR5) / A2 (Empty)
        </text>

        {/* Arrows User Space -> Kernel */}
        <line x1="640" y1="202" x2="640" y2="236" stroke="#4f46e5" strokeWidth="1.8" markerEnd="url(#lnx-arrow)" />

        {/* LAYER 3: 4-LAYER STORAGE + FC HBA + NETWORK & SOCKET DEPS */}
        <text x="24" y="422" fill="#0891b2" fontSize="11" fontWeight="700">
          3. 4-LAYER STORAGE HIERARCHY (ISOLATED BY LAYER), FC SAN &amp; SOCKET DEPENDENCIES
        </text>

        {/* 4-Layer Storage Pipeline */}
        <rect x="24" y="432" width="520" height="164" rx="10" fill="#f0fdfa" stroke="#0891b2" strokeWidth="1.6" />
        <text x="40" y="454" fill="#164e63" fontSize="12" fontWeight="700">
          4-Layer Storage Pipeline (Disk -&gt; mpath -&gt; LVM -&gt; Filesystem)
        </text>
        <text x="40" y="473" fill="#0e7490" fontSize="10">
          lsblk.json · multipath.txt · lvm_pvs/vgs/lvs.json · filesystems.txt (df -P -B1 -T)
        </text>
        <text x="40" y="494" fill="#334155" fontSize="10">
          [1] Disk (sda · 2.0T)  -&gt;  [2] DM-Multipath (mpatha · 3624a9370a1b2c3d4e5f6000100010022)
        </text>
        <text x="40" y="512" fill="#334155" fontSize="10">
          -&gt; [3] LVM VG/LV (vg_data/lv_app · 2199014866944 B)  -&gt;  [4] XFS (/data/app · 64%)
        </text>
        <text x="40" y="532" fill="#334155" fontSize="10">
          + NFSv4 fstab Mount: 192.0.2.90:/exports/app_backup -&gt; /mnt/nfs_backup
        </text>
        <text x="40" y="576" fill="#b45309" fontSize="10" fontWeight="700">
          ⚠ TRAP: NEVER sum raw disks + LVM + df or storage doubles/triples!
        </text>

        {/* FC HBAs -> SAN Fabric */}
        <rect x="565" y="432" width="275" height="164" rx="10" fill="#ffffff" stroke="#059669" strokeWidth="1.6" />
        <text x="581" y="454" fill="#064e3b" fontSize="12" fontWeight="700">
          FC HBAs -&gt; SAN Fabric
        </text>
        <text x="581" y="473" fill="#047857" fontSize="10">
          fc_hba.txt (/sys/class/fc_host)
        </text>
        <text x="581" y="494" fill="#334155" fontSize="10">
          • host1: 0x21000024ff31d005 (32G)
        </text>
        <text x="581" y="512" fill="#334155" fontSize="10">
          • host2: 0x21000024ff31d006 (32G)
        </text>
        <text x="581" y="530" fill="#334155" fontSize="10">
          • 4 Active Ready Multipath Paths
        </text>
        <text x="581" y="576" fill="#065f46" fontSize="9.5" fontWeight="700">
          ✓ Joins Brocade SAN &amp; Pure Arrays
        </text>

        {/* NICs -> Firewall -> Sockets (ss PID) */}
        <rect x="860" y="432" width="356" height="164" rx="10" fill="#f8fafc" stroke="#4f46e5" strokeWidth="1.6" />
        <text x="876" y="454" fill="#1e1b4b" fontSize="12" fontWeight="700">
          NICs (ip -j) -&gt; Firewall -&gt; Sockets (ss PID)
        </text>
        <text x="876" y="473" fill="#4338ca" fontSize="10">
          ip_addr.json · ip_route.json · sockets.txt · processes.txt
        </text>
        <text x="876" y="494" fill="#334155" fontSize="10">
          • ens3f0np0: 192.0.2.35/24 (MTU 1500 · GW .1)
        </text>
        <text x="876" y="512" fill="#334155" fontSize="10">
          • firewalld: ssh, 5432/tcp (SELinux Enforcing)
        </text>
        <text x="876" y="530" fill="#334155" fontSize="10">
          • ss -tulnap: :5432 &lt;-&gt; 192.0.2.101 (PID 2415 postgres)
        </text>
        <text x="876" y="576" fill="#0f766e" fontSize="9.5" fontWeight="700">
          ✓ Modern iproute2 JSON (zero net-tools)
        </text>

        {/* Connecting Arrows from Kernel Layer */}
        <line x1="280" y1="392" x2="280" y2="429" stroke="#0891b2" strokeWidth="1.8" markerEnd="url(#lnx-arrow-cyan)" />
        <line x1="475" y1="378" x2="640" y2="429" stroke="#059669" strokeWidth="1.8" markerEnd="url(#lnx-arrow-cyan)" />
        <line x1="565" y1="514" x2="547" y2="514" stroke="#059669" strokeWidth="1.8" strokeDasharray="4,3" markerEnd="url(#lnx-arrow-cyan)" />
        <line x1="1035" y1="392" x2="1035" y2="429" stroke="#4f46e5" strokeWidth="1.8" markerEnd="url(#lnx-arrow)" />
      </svg>
    );
  };

  const renderServerBmcRedfishSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const cardSoft = '#f1f5f9';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentSlate = '#334155';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Out-of-Band Bare-Metal Server BMC (DMTF Redfish) Architecture"
      >
        <defs>
          <marker id="bmc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="bmc-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="bmc-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          {view.blueprint.brand} ({view.tier.shortName ?? view.tier.name}) — Out-of-Band Redfish Architecture
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11.5">
          {view.version.label} · Dynamic @odata.id Crawl over HTTPS 443 · Works Even When Host OS Is Powered Off
        </text>

        {/* Top Out-of-Band Plane */}
        <rect x="24" y="64" width="1192" height="148" rx="10" fill={laneTopBg} stroke={accentIndigo} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          OUT-OF-BAND MANAGEMENT PLANE (COLLECTOR -&gt; DEDICATED BMC VLAN -&gt; EMBEDDED CONTROLLER)
        </text>

        {/* Collector Script Box */}
        <rect x="44" y="98" width="275" height="96" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="60" y="122" fill={textMain} fontSize="12.5" fontWeight="700">Collector Script (Python Redfish)</text>
        <text x="60" y="140" fill={textSub} fontSize="10.5">2 Files: redfish_resources.txt</text>
        <text x="60" y="155" fill={textSub} fontSize="10.5">+ collect_redfish_bmc.py (--test)</text>
        <text x="60" y="176" fill={accentEmerald} fontSize="10" fontWeight="600">
          Crawls @odata.id · DELETE session in finally:
        </text>

        {/* Arrow Collector -> OOB VLAN */}
        <line x1="319" y1="146" x2="432" y2="146" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#bmc-arrow)" />
        <rect x="330" y="120" width="94" height="20" rx="4" fill={cardBg} />
        <text x="377" y="134" textAnchor="middle" fill={accentIndigo} fontSize="9.5" fontWeight="700">HTTPS 443</text>
        <text x="377" y="164" textAnchor="middle" fill={textSub} fontSize="9.5">X-Auth-Token</text>

        {/* OOB VLAN Box */}
        <rect x="440" y="102" width="250" height="88" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="456" y="126" fill={textMain} fontSize="12.5" fontWeight="700">Dedicated OOB Mgmt VLAN</text>
        <text x="456" y="144" fill={textSub} fontSize="10.5">192.0.2.60 (idrac-srv-01.oob.local)</text>
        <text x="456" y="162" fill={accentCyan} fontSize="10" fontWeight="600">ReadOnly · Independent of OS IP</text>
        <text x="456" y="178" fill={textSub} fontSize="9.5">VLAN 108 · Zero OS Agent Required</text>

        {/* Arrow VLAN -> Embedded BMC */}
        <line x1="690" y1="146" x2="770" y2="146" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#bmc-arrow-green)" />
        <text x="730" y="138" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">GET</text>

        {/* Embedded BMC Chip Box */}
        <rect x="778" y="96" width="420" height="100" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="794" y="118" fill={textMain} fontSize="13" fontWeight="700">
          Embedded BMC Chip (iDRAC / iLO / XCC)
        </text>
        <rect x="794" y="128" width="256" height="32" rx="6" fill={cardSoft} stroke={border} strokeWidth="1" />
        <text x="804" y="148" fill={textMain} fontSize="10.5" fontWeight="600">
          Redfish REST Engine (/redfish/v1/) + SEL
        </text>
        <rect x="1060" y="128" width="124" height="32" rx="6" fill="#ecfdf5" stroke={accentEmerald} strokeWidth="1" />
        <text x="1122" y="142" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">Works When</text>
        <text x="1122" y="154" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">OS Powered Off</text>
        <text x="794" y="182" fill={textSub} fontSize="10">
          Dynamic IDs: Systems/{'{sys_id}'} · Chassis/{'{chassis_id}'} · Managers/{'{mgr_id}'}
        </text>

        {/* Internal BMC -> Hardware Bus Arrow */}
        <line x1="988" y1="196" x2="988" y2="254" stroke={accentIndigo} strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#bmc-arrow)" />
        <text x="1086" y="228" fill={textSub} fontSize="9.5" fontWeight="600">Hardware Telemetry &amp; I2C / MCTP</text>

        {/* Center Physical Server Hardware Plane */}
        <rect x="24" y="232" width="1192" height="170" rx="10" fill={laneMidBg} stroke={border} strokeWidth="1.2" />
        <text x="40" y="252" fill={accentSlate} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          PHYSICAL SERVER COMPUTE, MEMORY &amp; I/O PLANE (INVENTORIED OUT-OF-BAND)
        </text>

        {/* Motherboard & UEFI BIOS Hub */}
        <rect x="44" y="268" width="250" height="118" rx="8" fill={cardBg} stroke={accentSlate} strokeWidth="1.6" />
        <text x="60" y="292" fill={textMain} fontSize="12.5" fontWeight="700">Motherboard &amp; UEFI BIOS</text>
        <text x="60" y="310" fill={textSub} fontSize="10.5">Model: PowerEdge R760</text>
        <text x="60" y="326" fill={textSub} fontSize="10.5">UUID · SKU SN-BM-20260001</text>
        <text x="60" y="344" fill={accentIndigo} fontSize="10" fontWeight="600">BIOS 2.3.5 · Boot: UEFI · SecureBoot</text>
        <text x="60" y="364" fill={textSub} fontSize="9.5">/Systems/{'{sys_id}'} + /Bios</text>

        {/* Connector arrows from Motherboard to subsystems */}
        <line x1="294" y1="327" x2="344" y2="327" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#bmc-arrow)" />

        {/* CPUs & DIMMs Box */}
        <rect x="352" y="268" width="265" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="368" y="292" fill={textMain} fontSize="12.5" fontWeight="700">Physical CPUs &amp; DIMM Slots</text>
        <text x="368" y="310" fill={textSub} fontSize="10.5">2x Xeon Sockets (64 Cores / 128 Thr)</text>
        <text x="368" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Enabled + Absent Empty Slot Audit</text>
        <text x="368" y="346" fill={textSub} fontSize="10">CapacityMiB (/ 1024 = GiB) · DDR5 4800</text>
        <text x="368" y="366" fill={textSub} fontSize="9.5">/Processors + /Memory?$expand=*</text>

        <line x1="617" y1="327" x2="652" y2="327" stroke={accentIndigo} strokeWidth="1.6" strokeDasharray="4,3" />

        {/* PCIe Bus Box */}
        <rect x="652" y="268" width="260" height="118" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="668" y="292" fill={textMain} fontSize="12.5" fontWeight="700">PCIe Bus &amp; Network / HBAs</text>
        <text x="668" y="310" fill={textSub} fontSize="10.5">NICs (MAC a4:bf:01:20:30:40 · 25G)</text>
        <text x="668" y="328" fill={accentCyan} fontSize="10" fontWeight="600">FC HBA WWPN 21:00:00:24:ff:31:d0:11</text>
        <text x="668" y="346" fill={textSub} fontSize="10">GPUs / SmartNICs (PCIe x16 Lanes)</text>
        <text x="668" y="366" fill={textSub} fontSize="9.5">/NetworkAdapters + /PCIeDevices</text>

        <line x1="912" y1="327" x2="946" y2="327" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#bmc-arrow-green)" />

        {/* RAID Controller -> Physical Drives Box */}
        <rect x="954" y="268" width="244" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="970" y="292" fill={textMain} fontSize="12.5" fontWeight="700">Hardware RAID &amp; Drives</text>
        <text x="970" y="310" fill={textSub} fontSize="10.5">PERC / SmartArray -&gt; NVMe / SAS</text>
        <text x="970" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">CapacityBytes &amp; SSD Endurance % Left</text>
        <text x="970" y="346" fill={textSub} fontSize="10">Hardware RAID Volumes (RAID1/5/10)</text>
        <text x="970" y="366" fill={textSub} fontSize="9.5">/Storage/{'{id}'}/Drives &amp; /Volumes</text>

        {/* Motherboard -> Chassis Vertical Link */}
        <line x1="169" y1="386" x2="169" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#bmc-arrow-cyan)" />

        {/* Bottom Enclosure & Facilities Plane */}
        <rect x="24" y="422" width="1192" height="174" rx="10" fill={laneBotBg} stroke={accentCyan} strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="40" y="444" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          ENCLOSURE, FACILITIES, FIRMWARE INVENTORY &amp; EXTERNAL HARDWARE EOL PLANE
        </text>

        {/* Chassis Enclosure */}
        <rect x="44" y="462" width="250" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="60" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Chassis Enclosure</text>
        <text x="60" y="504" fill={textSub} fontSize="10.5">RackMount · Service Tag / Serial</text>
        <text x="60" y="522" fill={accentCyan} fontSize="10" fontWeight="600">GET /Chassis/{'{chassis_id}'}</text>
        <text x="60" y="542" fill={textSub} fontSize="10">AssetTag · PowerState · HealthRollup</text>
        <text x="60" y="562" fill={textSub} fontSize="9.5">Parent of Power &amp; Thermal Subsystems</text>

        <line x1="294" y1="520" x2="344" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#bmc-arrow-cyan)" />

        {/* Redundant PSUs */}
        <rect x="352" y="462" width="265" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="368" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Redundant PSUs (Watts)</text>
        <text x="368" y="504" fill={textSub} fontSize="10.5">PS1 &amp; PS2 · 1400W · 208V Input</text>
        <text x="368" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">PowerSubsystem/PowerSupplies</text>
        <text x="368" y="542" fill={textSub} fontSize="10">Fallback: /Power on iDRAC8 / iLO 5</text>
        <text x="368" y="562" fill={textSub} fontSize="9.5">Redundancy &amp; Consumption Health</text>

        <line x1="617" y1="520" x2="646" y2="520" stroke={accentCyan} strokeWidth="1.6" strokeDasharray="4,3" />

        {/* Fans & Temp Sensors */}
        <rect x="652" y="462" width="260" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="668" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Fans &amp; Temp Sensors (C)</text>
        <text x="668" y="504" fill={textSub} fontSize="10.5">Fan1A (34% / 6120 RPM) · Inlet 22.0 C</text>
        <text x="668" y="522" fill={accentCyan} fontSize="10" fontWeight="600">ThermalSubsystem + ThermalMetrics</text>
        <text x="668" y="542" fill={textSub} fontSize="10">Fallback: /Thermal on iDRAC8 / iLO 5</text>
        <text x="668" y="562" fill={textSub} fontSize="9.5">Cooling Health &amp; Ambient Thresholds</text>

        <line x1="912" y1="520" x2="948" y2="520" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#bmc-arrow)" />

        {/* Firmware Inventory + EOL */}
        <rect x="954" y="462" width="244" height="116" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="970" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Firmware &amp; External EOL DB</text>
        <text x="970" y="504" fill={textSub} fontSize="10.5">UpdateService/FirmwareInventory</text>
        <text x="970" y="522" fill={accentEmerald} fontSize="10" fontWeight="600">BIOS · iDRAC/iLO · NIC · RAID · NVMe</text>
        <text x="970" y="542" fill={textSub} fontSize="10">External DB: HW EOS &amp; Firmware CVEs</text>
        <text x="970" y="562" fill={textSub} fontSize="9.5">Joined on Model + Firmware Versions</text>
      </svg>
    );
  };

  const renderDellPowerStoreSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const cardSoft = '#f1f5f9';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentSlate = '#334155';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Dell PowerStore Unified SAN Block and File Architecture"
      >
        <defs>
          <marker id="ps-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="ps-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="ps-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          {view.blueprint.brand} {view.blueprint.deviceFamily} ({view.tier.shortName ?? view.tier.name}) — Single-Cluster Architecture
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11.5">
          {view.version.label} · Cluster VIP 192.0.2.70 (PS-CLU-01) · HTTPS 443 · Role: Operator
        </text>

        {/* Top Control Plane */}
        <rect x="24" y="64" width="1192" height="146" rx="10" fill={laneTopBg} stroke={accentIndigo} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          CONTROL PLANE (CLUSTER MANAGEMENT VIP · HTTPS 443 · OPERATOR READ-ONLY)
        </text>

        {/* Collector Script Box */}
        <rect x="44" y="98" width="280" height="96" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="60" y="122" fill={textMain} fontSize="12.5" fontWeight="700">Collector Script (Python REST — 2 Files)</text>
        <text x="60" y="140" fill={textSub} fontSize="10.5">powerstore_endpoints.txt +</text>
        <text x="60" y="155" fill={textSub} fontSize="10.5">collect_powerstore_api.py (--test)</text>
        <text x="60" y="176" fill={accentEmerald} fontSize="10" fontWeight="600">
          200/206 Content-Range · POST /logout
        </text>

        {/* Arrow Collector -> VIP */}
        <line x1="324" y1="146" x2="432" y2="146" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#ps-arrow)" />
        <rect x="330" y="120" width="96" height="20" rx="4" fill={cardBg} />
        <text x="378" y="134" textAnchor="middle" fill={accentIndigo} fontSize="9.5" fontWeight="700">HTTPS 443</text>
        <text x="378" y="164" textAnchor="middle" fill={textSub} fontSize="9">DELL-EMC-TOKEN</text>
        <text x="378" y="177" textAnchor="middle" fill={textSub} fontSize="9">+ auth_cookie</text>

        {/* Cluster Management VIP */}
        <rect x="440" y="102" width="245" height="88" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="456" y="126" fill={textMain} fontSize="12.5" fontWeight="700">Cluster Management VIP</text>
        <text x="456" y="144" fill={textSub} fontSize="10.5">PS-CLU-01 · 192.0.2.70</text>
        <text x="456" y="162" fill={accentCyan} fontSize="10" fontWeight="600">Covers 1–4 Appliances</text>
        <text x="456" y="178" fill={textSub} fontSize="9.5">GET /login_session (Role: Operator)</text>

        {/* Arrow VIP -> Microservices */}
        <line x1="685" y1="146" x2="762" y2="146" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#ps-arrow-green)" />
        <text x="723" y="138" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">?select=*</text>

        {/* PowerStoreOS Containerized Microservices */}
        <rect x="770" y="96" width="428" height="100" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="786" y="118" fill={textMain} fontSize="12.5" fontWeight="700">
          PowerStoreOS Containerized Microservices
        </text>
        <rect x="786" y="128" width="256" height="32" rx="6" fill={cardSoft} stroke={border} strokeWidth="1" />
        <text x="796" y="148" fill={textMain} fontSize="10.5" fontWeight="600">
          REST /api/rest/ + Metrics Engine
        </text>
        <rect x="1052" y="128" width="132" height="32" rx="6" fill="#ecfdf5" stroke={accentEmerald} strokeWidth="1" />
        <text x="1118" y="142" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">Built-In Swagger</text>
        <text x="1118" y="154" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">/swaggerui/</text>
        <text x="786" y="182" fill={textSub} fontSize="10">
          18 GET endpoints (?select=*) + 4 POST /metrics/generate telemetry queries
        </text>

        {/* Internal Microservices -> Appliance Link */}
        <line x1="984" y1="196" x2="984" y2="256" stroke={accentIndigo} strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#ps-arrow)" />
        <text x="1086" y="226" fill={textSub} fontSize="9.5" fontWeight="600">Control &amp; Telemetry Bus</text>

        {/* Center Scale-Out Appliance Hardware */}
        <rect x="24" y="232" width="1192" height="170" rx="10" fill={laneMidBg} stroke={border} strokeWidth="1.2" />
        <text x="40" y="252" fill={accentSlate} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          APPLIANCE HARDWARE PLANE (1–4 SCALE-OUT APPLIANCES · PS-APP-A1 · SERVICE TAG PS52001)
        </text>

        {/* Primary Appliance A1 */}
        <rect x="44" y="268" width="350" height="118" rx="8" fill={cardBg} stroke={accentSlate} strokeWidth="1.6" />
        <text x="60" y="292" fill={textMain} fontSize="12.5" fontWeight="700">Primary Appliance A1 (PowerStore 5200T)</text>
        <text x="60" y="310" fill={textSub} fontSize="10.5">Active/Active Node A &amp; Node B HA Architecture</text>
        <text x="60" y="328" fill={accentIndigo} fontSize="10" fontWeight="600">Service Tag PS52001 · Express 33952001001</text>
        <text x="60" y="346" fill={textSub} fontSize="10">FRUs: Nodes, IO Modules, PSUs, Fans, SFPs</text>
        <text x="60" y="366" fill={textSub} fontSize="9.5">/appliance + /hardware?select=*</text>

        <line x1="394" y1="327" x2="444" y2="327" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#ps-arrow)" />

        {/* Dynamic Resiliency Engine + Inline DRR */}
        <rect x="452" y="268" width="350" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="468" y="292" fill={textMain} fontSize="12.5" fontWeight="700">Dynamic Resiliency Engine (DRE) &amp; DRR</text>
        <text x="468" y="310" fill={textSub} fontSize="10.5">Always-On Inline Dedup &amp; Compression (4.44:1 DRR)</text>
        <text x="468" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Single / Double Drive Failure Tolerance</text>
        <text x="468" y="346" fill={textSub} fontSize="10">POST /metrics/generate: space &amp; perf telemetry</text>
        <text x="468" y="366" fill={textSub} fontSize="9.5">space_metrics_by_cluster &amp; appliance</text>

        <line x1="802" y1="327" x2="848" y2="327" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#ps-arrow-green)" />

        {/* Direct NVMe TLC / QLC Drives */}
        <rect x="856" y="268" width="342" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="872" y="292" fill={textMain} fontSize="12.5" fontWeight="700">Direct NVMe TLC / QLC Drives</text>
        <text x="872" y="310" fill={textSub} fontSize="10.5">Gen 3 Elite · Gen 2 T/Q · Gen 1 TLC NVMe</text>
        <text x="872" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Daily Wear: wear_metrics_by_drive_daily (97%)</text>
        <text x="872" y="346" fill={textSub} fontSize="10">Raw Capacity Bytes · Slot &amp; Lifecycle Health</text>
        <text x="872" y="366" fill={textSub} fontSize="9.5">/hardware?type=Drive + /metrics/generate</text>

        {/* Bottom Vertical Feed Arrow */}
        <line x1="219" y1="386" x2="219" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#ps-arrow-cyan)" />
        <line x1="940" y1="386" x2="940" y2="458" stroke={accentCyan} strokeWidth="1.8" strokeDasharray="4,3" markerEnd="url(#ps-arrow-cyan)" />

        {/* Bottom Unified Data Plane */}
        <rect x="24" y="422" width="1192" height="174" rx="10" fill={laneBotBg} stroke={accentCyan} strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="40" y="444" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          UNIFIED DATA PLANE (SAN BLOCK TARGETS &amp; LUNS · UNIFIED NAS FILE SYSTEMS · REPLICATION &amp; EOL)
        </text>

        {/* Block Front-End */}
        <rect x="44" y="462" width="350" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="60" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Block Front-End (FC / NVMe-oF / iSCSI)</text>
        <text x="60" y="504" fill={textSub} fontSize="10.5">Target WWPN 58:cc:f0:93:48:a0:00:01 (32Gb)</text>
        <text x="60" y="522" fill={accentCyan} fontSize="10" fontWeight="600">Eth MAC · Storage IP 198.51.100.71 (MTU 9000)</text>
        <text x="60" y="542" fill={textSub} fontSize="10">/fc_port + /eth_port + /ip_pool_address</text>
        <text x="60" y="562" fill={textSub} fontSize="9.5">Cross-joins cleanly to SAN Fabric &amp; Hosts</text>

        <line x1="394" y1="520" x2="438" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#ps-arrow-cyan)" />

        {/* SAN Fabric / Hosts / Volumes / LUN Mappings */}
        <rect x="446" y="462" width="360" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="462" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Volumes, Snapshots &amp; Host LUN Maps</text>
        <text x="462" y="504" fill={textSub} fontSize="10.5">Primary Only Filter (type == Primary · WWN)</text>
        <text x="462" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">VOL-SQL-DATA-01 (LUN 10) · VOL-VMFS-01 (LUN 11)</text>
        <text x="462" y="542" fill={textSub} fontSize="10">Hosts: ESXI-PROD-01 / SQL-PROD-01 + HG</text>
        <text x="462" y="562" fill={textSub} fontSize="9.5">/volume + /volume_group + /host_volume_mapping</text>

        <line x1="806" y1="520" x2="844" y2="520" stroke={accentCyan} strokeWidth="1.6" strokeDasharray="4,3" />

        {/* Unified File + Replication + External EOL */}
        <rect x="850" y="462" width="348" height="116" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="866" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Unified File (NAS), Replication &amp; EOL</text>
        <text x="866" y="504" fill={textSub} fontSize="10.5">NAS-CORP-FILES-01 -&gt; SMB/NFS ([] on Block-Only)</text>
        <text x="866" y="522" fill={accentEmerald} fontSize="10" fontWeight="600">Remote Systems · Replication Sessions · Alerts</text>
        <text x="866" y="542" fill={textSub} fontSize="10">External DB: Hardware EOSL + PowerStoreOS CVEs</text>
        <text x="866" y="562" fill={textSub} fontSize="9.5">/nas_server + /file_system + /replication_session</text>
      </svg>
    );
  };

  const renderNetappOntapSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const cardSoft = '#f1f5f9';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentSlate = '#334155';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="NetApp ONTAP Cluster-Mode WAFL and Multi-Tenant Architecture"
      >
        <defs>
          <marker id="ntap-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="ntap-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="ntap-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          {view.blueprint.brand} {view.blueprint.deviceFamily} ({view.tier.shortName ?? view.tier.name}) — Single-Cluster WAFL Architecture
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11.5">
          {view.version.label} · Cluster Mgmt LIF 192.0.2.90 (NTAP-CLU-01) · readonly (-application http / ssh)
        </text>

        {/* Top Control Plane */}
        <rect x="24" y="64" width="1192" height="144" rx="10" fill={laneTopBg} stroke={accentIndigo} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          CLUSTER CONTROL PLANE (HTTPS 443 HAL+JSON · SSH 22 ROWS 0; · CLUSTER ADMIN SVM READONLY)
        </text>

        {/* Collector Script Box */}
        <rect x="44" y="96" width="275" height="96" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="60" y="120" fill={textMain} fontSize="12.5" fontWeight="700">Collector Script (Python / Bash)</text>
        <text x="60" y="138" fill={textSub} fontSize="10.5">REST: collect_ontap_api.py (--test)</text>
        <text x="60" y="153" fill={textSub} fontSize="10.5">SSH: collect_ontap_cli.sh (rows 0;)</text>
        <text x="60" y="174" fill={accentEmerald} fontSize="10" fontWeight="600">
          ?fields=* · _links.next.href Pagination
        </text>

        {/* Arrow Collector -> Cluster LIF */}
        <line x1="319" y1="144" x2="430" y2="144" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#ntap-arrow)" />
        <rect x="327" y="118" width="96" height="20" rx="4" fill={cardBg} />
        <text x="375" y="132" textAnchor="middle" fill={accentIndigo} fontSize="9.5" fontWeight="700">HTTPS 443 / SSH</text>
        <text x="375" y="162" textAnchor="middle" fill={textSub} fontSize="9">HAL+JSON</text>
        <text x="375" y="175" textAnchor="middle" fill={textSub} fontSize="9">-application http</text>

        {/* Cluster Management LIF */}
        <rect x="438" y="100" width="248" height="88" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="454" y="124" fill={textMain} fontSize="12.5" fontWeight="700">Cluster Management LIF</text>
        <text x="454" y="142" fill={textSub} fontSize="10.5">NTAP-CLU-01 · 192.0.2.90</text>
        <text x="454" y="160" fill={accentCyan} fontSize="10" fontWeight="600">Covers All HA Nodes &amp; SVMs</text>
        <text x="454" y="176" fill={textSub} fontSize="9.5">Interactive Swagger: /docs/api</text>

        {/* Arrow Cluster LIF -> ONTAP 9 Plane */}
        <line x1="686" y1="144" x2="762" y2="144" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#ntap-arrow-green)" />
        <text x="724" y="136" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">GET</text>

        {/* ONTAP 9 Cluster Control Plane */}
        <rect x="770" y="94" width="428" height="100" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="786" y="116" fill={textMain} fontSize="12.5" fontWeight="700">
          ONTAP 9 Cluster Control Plane (Nodes + HA + Licenses)
        </text>
        <rect x="786" y="126" width="258" height="32" rx="6" fill={cardSoft} stroke={border} strokeWidth="1" />
        <text x="796" y="146" fill={textMain} fontSize="10.5" fontWeight="600">
          Nodes ntap-01a / 01b (AFF-A50 HA)
        </text>
        <rect x="1054" y="126" width="130" height="32" rx="6" fill="#ecfdf5" stroke={accentEmerald} strokeWidth="1" />
        <text x="1119" y="140" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">23 REST URIs</text>
        <text x="1119" y="152" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">0 Unmapped</text>
        <text x="786" y="180" fill={textSub} fontSize="10">
          /api/cluster · /cluster/nodes · /licensing/licenses · EMS Alerts
        </text>

        {/* Arrow Plane 1 -> Plane 2 */}
        <line x1="620" y1="208" x2="620" y2="256" stroke={accentIndigo} strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#ntap-arrow)" />

        {/* Center WAFL Storage & Multi-Tenant Layer */}
        <rect x="24" y="232" width="1192" height="170" rx="10" fill={laneMidBg} stroke={border} strokeWidth="1.2" />
        <text x="40" y="252" fill={accentSlate} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          4-LAYER WAFL HIERARCHY &amp; MULTI-TENANT SVMs (NEVER SUM CAPACITY ACROSS LAYERS!)
        </text>

        {/* Physical Disk Shelves */}
        <rect x="44" y="268" width="255" height="118" rx="8" fill={cardBg} stroke={accentSlate} strokeWidth="1.6" />
        <text x="60" y="292" fill={textMain} fontSize="12" fontWeight="700">1. Disk Shelves &amp; Drives</text>
        <text x="60" y="310" fill={textSub} fontSize="10.5">NS224 NVMe Shelves (24 Disks)</text>
        <text x="60" y="328" fill={accentIndigo} fontSize="10" fontWeight="600">NVMe / SSD / SAS + Spares</text>
        <text x="60" y="346" fill={textSub} fontSize="10">usable_size &amp; physical_size Bytes</text>
        <text x="60" y="366" fill={textSub} fontSize="9.5">/storage/shelves + /storage/disks</text>

        <line x1="299" y1="327" x2="340" y2="327" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#ntap-arrow)" />

        {/* Aggregates */}
        <rect x="348" y="268" width="265" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="364" y="292" fill={textMain} fontSize="12" fontWeight="700">2. Aggregates (WAFL Pools)</text>
        <text x="364" y="310" fill={textSub} fontSize="10.5">aggr1_nvme_01 (RAID-DP / RAID-TEC)</text>
        <text x="364" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Physical Pool Efficiency 3.4:1</text>
        <text x="364" y="346" fill={textSub} fontSize="10">Encrypted Pool Size / Used / Avail</text>
        <text x="364" y="366" fill={textSub} fontSize="9.5">/storage/aggregates?fields=*</text>

        <line x1="613" y1="327" x2="650" y2="327" stroke={accentIndigo} strokeWidth="1.6" strokeDasharray="4,3" />

        {/* SVMs */}
        <rect x="658" y="268" width="250" height="118" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="674" y="292" fill={textMain} fontSize="12" fontWeight="700">3. SVMs (Storage VMs)</text>
        <text x="674" y="310" fill={textSub} fontSize="10.5">svm_san_prod · svm_nas_corp</text>
        <text x="674" y="328" fill={accentCyan} fontSize="10" fontWeight="600">SAN (FC/iSCSI/NVMe) + NAS (SMB/NFS)</text>
        <text x="674" y="346" fill={textSub} fontSize="10">Isolated Multi-Tenant Namespaces</text>
        <text x="674" y="366" fill={textSub} fontSize="9.5">/svm/svms?fields=*</text>

        <line x1="908" y1="327" x2="942" y2="327" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#ntap-arrow-green)" />

        {/* FlexVol / FlexGroup Volumes + Snapshots */}
        <rect x="950" y="268" width="248" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="966" y="292" fill={textMain} fontSize="12" fontWeight="700">4. FlexVol / FlexGroup + Snaps</text>
        <text x="966" y="310" fill={textSub} fontSize="10.5">vol_sql_data_01 · vol_corp_shares_01</text>
        <text x="966" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Per-Volume UUID Snapshot Crawl</text>
        <text x="966" y="346" fill={textSub} fontSize="10">Dedupe / Compression · Encryption</text>
        <text x="966" y="366" fill={textSub} fontSize="9.5">/storage/volumes + /snapshots</text>

        {/* Vertical arrows -> Bottom Unified Protocol Plane */}
        <line x1="219" y1="386" x2="219" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#ntap-arrow-cyan)" />
        <line x1="1074" y1="386" x2="1074" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#ntap-arrow-cyan)" />

        {/* Bottom Unified Protocol Plane */}
        <rect x="24" y="422" width="1192" height="174" rx="10" fill={laneBotBg} stroke={accentCyan} strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="40" y="444" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          UNIFIED PROTOCOL PLANE (BLOCK SAN -&gt; SAN FABRIC · FILE NAS -&gt; LAN · SNAPMIRROR DR &amp; EXTERNAL EOL)
        </text>

        {/* Block SAN */}
        <rect x="44" y="462" width="370" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="60" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Block SAN: LUNs + igroups + lun-maps</text>
        <text x="60" y="504" fill={textSub} fontSize="10.5">/vol/vol_sql_data_01/lun_sql_01 -&gt; ig_esxi_prod (LUN 0)</text>
        <text x="60" y="522" fill={accentCyan} fontSize="10" fontWeight="600">FC/iSCSI/NVMe LIFs (Target WWPN 20:00:00:a0:98:10:00:01)</text>
        <text x="60" y="542" fill={textSub} fontSize="10">Host WWPNs · iSCSI Sessions · NVMe Subsystems -&gt; SAN</text>
        <text x="60" y="562" fill={textSub} fontSize="9.5">/storage/luns + /protocols/san/* + /network/fc/*</text>

        <line x1="414" y1="520" x2="454" y2="520" stroke={accentCyan} strokeWidth="1.8" strokeDasharray="4,3" />

        {/* Unified NAS */}
        <rect x="462" y="462" width="370" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="478" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Unified NAS: SMB / NFS + IP LIFs -&gt; LAN</text>
        <text x="478" y="504" fill={textSub} fontSize="10.5">CIFS Shares + NFS Export Policies + Qtrees ([] on ASA r2)</text>
        <text x="478" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">Failover Check: location.node != location.home_node</text>
        <text x="478" y="542" fill={textSub} fontSize="10">Ethernet Ports (MAC · Speed · MTU 9000) -&gt; LAN</text>
        <text x="478" y="562" fill={textSub} fontSize="9.5">/protocols/cifs|nfs + /network/ip/interfaces</text>

        <line x1="832" y1="520" x2="866" y2="520" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#ntap-arrow)" />

        {/* SnapMirror & External EOL */}
        <rect x="874" y="462" width="324" height="116" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="890" y="486" fill={textMain} fontSize="12.5" fontWeight="700">SnapMirror DR &amp; External EOL DB</text>
        <text x="890" y="504" fill={textSub} fontSize="10.5">SnapMirror Source -&gt; Dest (Lag PT15M · Async)</text>
        <text x="890" y="522" fill={accentEmerald} fontSize="10" fontWeight="600">EMS Emergency / Alert / Error Logs</text>
        <text x="890" y="542" fill={textSub} fontSize="10">External DB: Hardware EOS &amp; ONTAP EoFS</text>
        <text x="890" y="562" fill={textSub} fontSize="9.5">9.14.1 EoFS Jan 2027 · NetApp CVE Advisories</text>
      </svg>
    );
  };

  const renderHpeAlletraPrimeraSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const cardSoft = '#f1f5f9';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentSlate = '#334155';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="HPE Alletra Storage MP B10000, Alletra 9000, and Primera Architecture"
      >
        <defs>
          <marker id="hpe-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="hpe-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="hpe-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          {view.blueprint.brand} {view.blueprint.deviceFamily} ({view.tier.shortName ?? view.tier.name}) — Storage OS Architecture
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11.5">
          {view.version.label} · Array VIP 192.0.2.95 (HPE-ALMP-01) · Role: browse (Domain: all) · Excludes NimbleOS Alletra 5000/6000
        </text>

        {/* Top Control Plane */}
        <rect x="24" y="64" width="1192" height="144" rx="10" fill={laneTopBg} stroke={accentIndigo} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          MANAGEMENT CONTROL PLANE (HTTPS 443 WSAPI SESSION KEY · SSH 22 HARDWARE CLI · ROLE: BROWSE)
        </text>

        {/* Collector Script Box */}
        <rect x="44" y="96" width="275" height="96" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="60" y="120" fill={textMain} fontSize="12.5" fontWeight="700">Collector Script (Python / Bash)</text>
        <text x="60" y="138" fill={textSub} fontSize="10.5">WSAPI: collect_hpe_wsapi.py (--port)</text>
        <text x="60" y="153" fill={textSub} fontSize="10.5">SSH: collect_hpe_cli.sh (show*)</text>
        <text x="60" y="174" fill={accentEmerald} fontSize="10" fontWeight="600">
          DELETE /credentials/&#123;key&#125; in finally:
        </text>

        {/* Arrow Collector -> Array VIP */}
        <line x1="319" y1="144" x2="430" y2="144" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#hpe-arrow)" />
        <rect x="326" y="118" width="98" height="20" rx="4" fill={cardBg} />
        <text x="375" y="132" textAnchor="middle" fill={accentIndigo} fontSize="9.5" fontWeight="700">HTTPS 443 / SSH</text>
        <text x="375" y="162" textAnchor="middle" fill={textSub} fontSize="8.5">X-HP3PAR-WSAPI-</text>
        <text x="375" y="174" textAnchor="middle" fill={textSub} fontSize="8.5">SessionKey (8080 3PAR)</text>

        {/* Array Mgmt VIP */}
        <rect x="438" y="100" width="248" height="88" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="454" y="124" fill={textMain} fontSize="12.5" fontWeight="700">Array Mgmt VIP (showwsapi)</text>
        <text x="454" y="142" fill={textSub} fontSize="10.5">HPE-ALMP-01 · 192.0.2.95</text>
        <text x="454" y="160" fill={accentCyan} fontSize="10" fontWeight="600">Role: browse (Domain: all)</text>
        <text x="454" y="176" fill={textSub} fontSize="9.5">POST /api/v1/credentials</text>

        {/* Arrow VIP -> Alletra / Primera OS */}
        <line x1="686" y1="144" x2="762" y2="144" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#hpe-arrow-green)" />
        <text x="724" y="136" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">/api/v1</text>

        {/* Alletra Storage OS / Primera OS */}
        <rect x="770" y="94" width="428" height="100" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="786" y="116" fill={textMain} fontSize="12.5" fontWeight="700">
          Alletra Storage OS / Primera OS (WSAPI + System Reporter)
        </text>
        <rect x="786" y="126" width="256" height="32" rx="6" fill={cardSoft} stroke={border} strokeWidth="1" />
        <text x="796" y="146" fill={textMain} fontSize="10.5" fontWeight="600">
          16 WSAPI GETs + System Reporter Hires
        </text>
        <rect x="1052" y="126" width="132" height="32" rx="6" fill="#ecfdf5" stroke={accentEmerald} strokeWidth="1" />
        <text x="1118" y="140" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">Capacity in MiB</text>
        <text x="1118" y="152" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">22 SSH show* CLI</text>
        <text x="786" y="180" fill={textSub} fontSize="10">
          Hardware PD / Node / Cage / License / Patch collected via SSH CLI show*
        </text>

        <line x1="620" y1="208" x2="620" y2="256" stroke={accentIndigo} strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#hpe-arrow)" />

        {/* Center Disaggregated / Multi-Node Core */}
        <rect x="24" y="232" width="1192" height="170" rx="10" fill={laneMidBg} stroke={border} strokeWidth="1.2" />
        <text x="40" y="252" fill={accentSlate} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          DISAGGREGATED / MULTI-NODE CORE (CONTROLLER NODES -&gt; PDs -&gt; CHUNKLETS -&gt; CPGs -&gt; VIRTUAL VOLUMES)
        </text>

        {/* Active-Active Nodes */}
        <rect x="44" y="268" width="275" height="118" rx="8" fill={cardBg} stroke={accentSlate} strokeWidth="1.6" />
        <text x="60" y="292" fill={textMain} fontSize="12" fontWeight="700">Active-Active Controller Nodes</text>
        <text x="60" y="310" fill={textSub} fontSize="10.5">Mesh / Switched NVMe Backplane</text>
        <text x="60" y="328" fill={accentIndigo} fontSize="10" fontWeight="600">Node 0 (Master) &amp; Node 1 Online</text>
        <text x="60" y="346" fill={textSub} fontSize="10">Node CPU % (SR Hires) + Cache</text>
        <text x="60" y="366" fill={textSub} fontSize="9.5">/system · shownode -d · statcpu</text>

        <line x1="319" y1="327" x2="358" y2="327" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#hpe-arrow)" />

        {/* PDs -> Chunklets -> CPGs */}
        <rect x="366" y="268" width="390" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="382" y="292" fill={textMain} fontSize="12" fontWeight="700">Physical Disks (PDs) -&gt; Chunklets -&gt; CPGs</text>
        <text x="382" y="310" fill={textSub} fontSize="10.5">CPG_NVME_R6 (RAIDType=3 / HA=2 · MiB Space)</text>
        <text x="382" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Wide-Striped NVMe Chunklets (3.8:1 Compaction)</text>
        <text x="382" y="346" fill={textSub} fontSize="10">UsrUsage / SAUsage / SDUsage (MiB) + Drive Cages</text>
        <text x="382" y="366" fill={textSub} fontSize="9.5">/cpgs + /systemreporter/attime/cpgspace/daily · showpd -d</text>

        <line x1="756" y1="327" x2="796" y2="327" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#hpe-arrow-green)" />

        {/* Virtual Volumes + Snapshots */}
        <rect x="804" y="268" width="394" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="820" y="292" fill={textMain} fontSize="12" fontWeight="700">Virtual Volumes (VVs) + Virtual Copies</text>
        <text x="820" y="310" fill={textSub} fontSize="10.5">VV_SQL_DATA_01 · VV_VMFS_01 (WWN 60002AC...)</text>
        <text x="820" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Filter copyType == 1 (Base VVs vs [2,3] Copies)</text>
        <text x="820" y="346" fill={textSub} fontSize="10">Thin / Dedup / Compression + VVSets · All MiB</text>
        <text x="820" y="366" fill={textSub} fontSize="9.5">/volumes + /volumesets · showvv -d / showvvset</text>

        <line x1="219" y1="386" x2="219" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#hpe-arrow-cyan)" />
        <line x1="1001" y1="386" x2="1001" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#hpe-arrow-cyan)" />

        {/* Bottom Front-End SAN Plane */}
        <rect x="24" y="422" width="1192" height="174" rx="10" fill={laneBotBg} stroke={accentCyan} strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="40" y="444" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          FRONT-END SAN PLANE (VLUN EXPORTS -&gt; TARGET PORTS -&gt; SAN FABRIC -&gt; HOSTS · REMOTE COPY &amp; EOL)
        </text>

        {/* VLUN Exports */}
        <rect x="44" y="462" width="275" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="60" y="486" fill={textMain} fontSize="12.5" fontWeight="700">VLUN Exports</text>
        <text x="60" y="504" fill={textSub} fontSize="10.5">Active Paths (active == true)</text>
        <text x="60" y="522" fill={accentCyan} fontSize="10" fontWeight="600">vs. Static Templates (false)</text>
        <text x="60" y="542" fill={textSub} fontSize="10">LUN 0 -&gt; SQL-PROD-01 @ 0:1:1</text>
        <text x="60" y="562" fill={textSub} fontSize="9.5">/vluns + /sr/vlunstatistics</text>

        <line x1="319" y1="520" x2="352" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#hpe-arrow-cyan)" />

        {/* Target Ports */}
        <rect x="360" y="462" width="270" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="376" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Target Ports (node:slot:port)</text>
        <text x="376" y="504" fill={textSub} fontSize="10.5">0:1:1 · Mode=2 · LinkState=4</text>
        <text x="376" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">Target WWN 20110002AC020001</text>
        <text x="376" y="542" fill={textSub} fontSize="10">FC / NVMe-oF / iSCSI · 32Gbps</text>
        <text x="376" y="562" fill={textSub} fontSize="9.5">/ports + /sr/portstatistics</text>

        <line x1="630" y1="520" x2="664" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#hpe-arrow-cyan)" />

        {/* SAN Fabric -> Hosts & Host Sets */}
        <rect x="672" y="462" width="265" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="688" y="486" fill={textMain} fontSize="12.5" fontWeight="700">SAN Fabric -&gt; Hosts &amp; Sets</text>
        <text x="688" y="504" fill={textSub} fontSize="10.5">SQL-PROD-01 · ESXI-PROD-01</text>
        <text x="688" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">Persona Enums + FC WWPN / IQN</text>
        <text x="688" y="542" fill={textSub} fontSize="10">HostSet HS_ESXI_CLUSTER</text>
        <text x="688" y="562" fill={textSub} fontSize="9.5">/hosts + /hostsets · showhost</text>

        <line x1="937" y1="520" x2="964" y2="520" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#hpe-arrow)" />

        {/* Remote Copy / APP & EOL */}
        <rect x="970" y="462" width="228" height="116" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="986" y="486" fill={textMain} fontSize="12" fontWeight="700">Remote Copy, QoS &amp; EOL</text>
        <text x="986" y="504" fill={textSub} fontSize="10.5">RCG_SQL_DR · Peer Persistence</text>
        <text x="986" y="522" fill={accentEmerald} fontSize="10" fontWeight="600">QoS Limits + Alerts / Patches</text>
        <text x="986" y="542" fill={textSub} fontSize="10">External DB: Warranty / EOSL</text>
        <text x="986" y="562" fill={textSub} fontSize="9.5">/replication-sets + /alerts</text>
      </svg>
    );
  };

  const renderHpeMsaSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const cardSoft = '#f1f5f9';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentSlate = '#334155';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="HPE MSA 2070, 2060, and 2050 Dual-Controller Architecture"
      >
        <defs>
          <marker id="msa-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="msa-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="msa-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          HPE MSA {view.tier.shortName ?? view.tier.name} — US SMB SAN Architecture
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11.5">
          {view.version.label} · HPE-MSA-01 (192.0.2.98 / .99 · Midplane 2S6650A001) · monitor Role · 512B Blocks
        </text>

        {/* Top Control Plane */}
        <rect x="24" y="64" width="1192" height="144" rx="10" fill={laneTopBg} stroke={accentIndigo} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          MANAGEMENT CONTROL PLANE (HTTPS 443 NATIVE API sessionKey + datatype:json | SSH 22 · monitor + wbi ROLE)
        </text>

        <rect x="44" y="96" width="275" height="96" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="60" y="120" fill={textMain} fontSize="12.5" fontWeight="700">Collector Script (Python / Bash)</text>
        <text x="60" y="138" fill={textSub} fontSize="10.5">API: collect_msa_api.py (--pace 0.3s)</text>
        <text x="60" y="153" fill={textSub} fontSize="10.5">SSH: collect_msa_cli.sh (pager off)</text>
        <text x="60" y="174" fill={accentEmerald} fontSize="10" fontWeight="600">
          Mandatory GET /api/exit in finally:
        </text>

        <line x1="319" y1="144" x2="430" y2="144" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#msa-arrow)" />
        <rect x="326" y="118" width="98" height="20" rx="4" fill={cardBg} />
        <text x="375" y="132" textAnchor="middle" fill={accentIndigo} fontSize="9.5" fontWeight="700">HTTPS 443 / SSH</text>
        <text x="375" y="162" textAnchor="middle" fill={textSub} fontSize="8.5">SHA256 user_pass</text>
        <text x="375" y="174" textAnchor="middle" fill={textSub} fontSize="8.5">(or --ldap Basic)</text>

        <rect x="438" y="100" width="258" height="88" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="454" y="124" fill={textMain} fontSize="12.5" fontWeight="700">Dual Mgmt Controllers A &amp; B</text>
        <text x="454" y="142" fill={textSub} fontSize="10.5">Ctl A: 192.0.2.98 · Ctl B: 192.0.2.99</text>
        <text x="454" y="160" fill={accentCyan} fontSize="10" fontWeight="600">Role: monitor (interfaces wbi,cli)</text>
        <text x="454" y="176" fill={textSub} fontSize="9.5">Single reused sessionKey (datatype: json)</text>

        <line x1="696" y1="144" x2="762" y2="144" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#msa-arrow-green)" />
        <text x="729" y="136" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">datatype:json</text>

        <rect x="770" y="94" width="428" height="100" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="786" y="116" fill={textMain} fontSize="12.5" fontWeight="700">
          MSA Native API (/api/show/*) + Smart Assist 4.0.1
        </text>
        <rect x="786" y="126" width="256" height="32" rx="6" fill={cardSoft} stroke={border} strokeWidth="1" />
        <text x="796" y="146" fill={textMain} fontSize="10.5" fontWeight="600">
          26 GET /api/show/* (Gen 5/6/7) + Redfish
        </text>
        <rect x="1052" y="126" width="132" height="32" rx="6" fill="#ecfdf5" stroke={accentEmerald} strokeWidth="1" />
        <text x="1118" y="140" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">512-Byte Blocks!</text>
        <text x="1118" y="152" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">midplane-serial</text>
        <text x="786" y="180" fill={textSub} fontSize="10">
          SMU v4 Web UI + MSA Health Check Log Bundle · Gen 5 uses Native API/CLI
        </text>

        <line x1="620" y1="208" x2="620" y2="256" stroke={accentIndigo} strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#msa-arrow)" />

        {/* Center Dual-Controller Storage Core */}
        <rect x="24" y="232" width="1192" height="170" rx="10" fill={laneMidBg} stroke={border} strokeWidth="1.2" />
        <text x="40" y="252" fill={accentSlate} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          DUAL-CONTROLLER STORAGE CORE (CONTROLLERS A/B -&gt; ENCLOSURES &amp; DRIVES -&gt; MSA-DP+ &amp; TIERING -&gt; POOLS &amp; VOLUMES)
        </text>

        <rect x="44" y="268" width="275" height="118" rx="8" fill={cardBg} stroke={accentSlate} strokeWidth="1.6" />
        <text x="60" y="292" fill={textMain} fontSize="12" fontWeight="700">Controllers A &amp; B + Enclosures</text>
        <text x="60" y="310" fill={textSub} fontSize="10.5">Active-Active ULP · Midplane 2S6650A001</text>
        <text x="60" y="328" fill={accentIndigo} fontSize="10" fontWeight="600">Disk Revision Check (e.g. HPD9 SSD FW)</text>
        <text x="60" y="346" fill={textSub} fontSize="10">SSD Wear % · FRUs · Fans · Sensors</text>
        <text x="60" y="366" fill={textSub} fontSize="9.5">/controllers · /enclosures · /disks · /frus</text>

        <line x1="319" y1="327" x2="358" y2="327" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#msa-arrow)" />

        <rect x="366" y="268" width="390" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="382" y="292" fill={textMain} fontSize="12" fontWeight="700">Disk Groups (MSA-DP+ / Tiering) -&gt; Pools A &amp; B</text>
        <text x="382" y="310" fill={textSub} fontSize="10.5">dg_msadp_01 (MSA-DP+ · Performance / Std / Archive)</text>
        <text x="382" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Pools A &amp; B (29.0 TiB Total · Thresholds 50/75/90%)</text>
        <text x="382" y="346" fill={textSub} fontSize="10">Gen 5 uses RAID 1/5/6/10 (No MSA-DP+)</text>
        <text x="382" y="366" fill={textSub} fontSize="9.5">/pools + /disk-groups + /license (ADS)</text>

        <line x1="756" y1="327" x2="796" y2="327" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#msa-arrow-green)" />

        <rect x="804" y="268" width="394" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="820" y="292" fill={textMain} fontSize="12" fontWeight="700">Thin Volumes &amp; Snapshots</text>
        <text x="820" y="310" fill={textSub} fontSize="10.5">VOL-VMFS-01 (4.0 TiB) · VOL-SQL-01 (2.0 TiB)</text>
        <text x="820" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Filter volume-type != snapshot · WWN 600c0ff...</text>
        <text x="820" y="346" fill={textSub} fontSize="10">Tier Affinity (Performance / No Affinity)</text>
        <text x="820" y="366" fill={textSub} fontSize="9.5">/volumes + /snapshots + /volume-statistics</text>

        <line x1="219" y1="386" x2="219" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#msa-arrow-cyan)" />
        <line x1="1001" y1="386" x2="1001" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#msa-arrow-cyan)" />

        {/* Bottom Front-End SAN Plane */}
        <rect x="24" y="422" width="1192" height="174" rx="10" fill={laneBotBg} stroke={accentCyan} strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="40" y="444" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          FRONT-END CONNECTIVITY &amp; LIFECYCLE (LUN MAPS -&gt; PORTS A1..B4 -&gt; INITIATORS / HOST GROUPS -&gt; HPE a00130838en_us DB)
        </text>

        <rect x="44" y="462" width="275" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="60" y="486" fill={textMain} fontSize="12.5" fontWeight="700">LUN Mappings (maps.json)</text>
        <text x="60" y="504" fill={textSub} fontSize="10.5">VOL-VMFS-01 -&gt; LUN 0 (RW)</text>
        <text x="60" y="522" fill={accentCyan} fontSize="10" fontWeight="600">VOL-SQL-01 -&gt; LUN 1 (RW)</text>
        <text x="60" y="542" fill={textSub} fontSize="10">Bound to Ports A1,A2,B1,B2</text>
        <text x="60" y="562" fill={textSub} fontSize="9.5">/maps (volume-view[])</text>

        <line x1="319" y1="520" x2="352" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#msa-arrow-cyan)" />

        <rect x="360" y="462" width="270" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="376" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Ports A1–A4 / B1–B4</text>
        <text x="376" y="504" fill={textSub} fontSize="10.5">FC 32G (207000c0ff510001)</text>
        <text x="376" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">iSCSI 25/10G · Direct SAS 12G</text>
        <text x="376" y="542" fill={textSub} fontSize="10">9,120 IOPS · 280 us avg rsp</text>
        <text x="376" y="562" fill={textSub} fontSize="9.5">/ports + /host-port-statistics</text>

        <line x1="630" y1="520" x2="664" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#msa-arrow-cyan)" />

        <rect x="672" y="462" width="265" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="688" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Initiators &amp; Host Groups</text>
        <text x="688" y="504" fill={textSub} fontSize="10.5">HG-ESXI-PROD (ProLiant / ESXi)</text>
        <text x="688" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">WWPN 21000024ff31d001</text>
        <text x="688" y="542" fill={textSub} fontSize="10">iqn.1998-01.com.vmware:esxi-01</text>
        <text x="688" y="562" fill={textSub} fontSize="9.5">/initiators + /host-groups</text>

        <line x1="937" y1="520" x2="964" y2="520" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#msa-arrow)" />

        <rect x="970" y="462" width="228" height="116" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="986" y="486" fill={textMain} fontSize="12" fontWeight="700">Remote Snap &amp; HPE EOL</text>
        <text x="986" y="504" fill={textSub} fontSize="10.5">RSNAP-SQL-DR + Alerts</text>
        <text x="986" y="522" fill={accentEmerald} fontSize="10" fontWeight="600">HPE a00130838en_us Track</text>
        <text x="986" y="542" fill={textSub} fontSize="10">External DB: EOSL / SSD Rev</text>
        <text x="986" y="562" fill={textSub} fontSize="9.5">/replication-sets + /alerts</text>
      </svg>
    );
  };

  const renderHpeNimbleAlletra6kSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentSlate = '#334155';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="HPE Nimble Storage and Alletra 5000 6000 Architecture"
      >
        <defs>
          <marker id="nmb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="nmb-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="nmb-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          HPE Nimble / Alletra 5000 &amp; 6000 ({view.tier.shortName ?? view.tier.name}) — NimbleOS Architecture
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11.5">
          {view.version.label} · GRP-NIMBLE-01 / NMB-AF40-01 (192.0.2.99:5392 · AF-20260001) · guest Role · Excl. Alletra 9000/MP (WSAPI 443)
        </text>

        {/* Top Control Plane */}
        <rect x="24" y="64" width="1192" height="144" rx="10" fill={laneTopBg} stroke={accentIndigo} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          MANAGEMENT CONTROL PLANE (HTTPS TCP 5392 REST v1 X-Auth-Token | SSH TCP 22 CLI · READ-ONLY guest ROLE)
        </text>

        <rect x="44" y="96" width="268" height="96" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="60" y="120" fill={textMain} fontSize="12.5" fontWeight="700">Collector Script (Python / Bash)</text>
        <text x="60" y="138" fill={textSub} fontSize="10.5">File 1: nimble_endpoints.txt (22)</text>
        <text x="60" y="156" fill={accentIndigo} fontSize="10.5" fontWeight="600">File 2: collect_nimble_api.py (.sh)</text>
        <text x="60" y="174" fill={textSub} fontSize="10">guest role (never admin / poweruser)</text>

        <line x1="312" y1="144" x2="348" y2="144" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#nmb-arrow)" />

        <rect x="356" y="96" width="286" height="96" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="372" y="120" fill={textMain} fontSize="12.5" fontWeight="700">Group Leader REST API (:5392)</text>
        <text x="372" y="138" fill={textSub} fontSize="10.5">POST :5392/v1/tokens -&gt; X-Auth-Token</text>
        <text x="372" y="156" fill={accentEmerald} fontSize="10" fontWeight="600">startRow=0&amp;pageSize=500 · 403 users skip</text>
        <text x="372" y="174" fill={textSub} fontSize="10">finally: DELETE /v1/tokens/&#123;data.id&#125;</text>

        <line x1="642" y1="144" x2="678" y2="144" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#nmb-arrow)" />

        <rect x="686" y="96" width="268" height="96" rx="8" fill={cardBg} stroke={accentSlate} strokeWidth="1.5" />
        <text x="702" y="120" fill={textMain} fontSize="12.5" fontWeight="700">Active / Standby Controllers</text>
        <text x="702" y="138" fill={textSub} fontSize="10.5">Ctrlr A (active) · Ctrlr B (standby)</text>
        <text x="702" y="156" fill={accentIndigo} fontSize="10" fontWeight="600">192.0.2.98 / .99 · NVMe Cache Cards</text>
        <text x="702" y="174" fill={textSub} fontSize="10">/v1/arrays/detail + /controllers/detail</text>

        <rect x="974" y="96" width="222" height="96" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="990" y="120" fill={textMain} fontSize="12" fontWeight="700">OS &amp; Family Boundary</text>
        <text x="990" y="138" fill={accentEmerald} fontSize="10" fontWeight="600">Nimble + Alletra 5000 / 6000</text>
        <text x="990" y="156" fill={textSub} fontSize="10">Separate from Alletra 9000/MP</text>
        <text x="990" y="174" fill={textSub} fontSize="10">Web UI TCP 443 · REST TCP 5392</text>

        {/* Middle Storage & Volume Plane */}
        <rect x="24" y="226" width="1192" height="176" rx="10" fill={laneMidBg} stroke={accentEmerald} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="246" fill={accentEmerald} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          CASL POOL EFFICIENCY &amp; MIXED UNIT BLOCK PLANE (POOLS/DISKS IN BYTES vs VOLUMES.SIZE IN MiB!)
        </text>

        <line x1="820" y1="192" x2="820" y2="262" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#nmb-arrow)" />

        <rect x="44" y="266" width="350" height="120" rx="8" fill={cardBg} stroke={accentSlate} strokeWidth="1.5" />
        <text x="60" y="290" fill={textMain} fontSize="12.5" fontWeight="700">Shelves &amp; Drives (Bytes / 1024^3)</text>
        <text x="60" y="308" fill={textSub} fontSize="10.5">Head Shelf SH-20260001 (PSU/Fan/Temp OK)</text>
        <text x="60" y="326" fill={accentIndigo} fontSize="10" fontWeight="600">NVMe / SAS SSDs · FW: GPJA0H3Q (Bytes)</text>
        <text x="60" y="346" fill={textSub} fontSize="10">Triple+ Parity RAID + Flash Cache</text>
        <text x="60" y="366" fill={textSub} fontSize="9.5">/v1/shelves/detail + /v1/disks/detail</text>

        <line x1="394" y1="326" x2="432" y2="326" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#nmb-arrow-green)" />

        <rect x="440" y="266" width="330" height="120" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="456" y="290" fill={textMain} fontSize="12.5" fontWeight="700">Storage Pools &amp; Folders (Bytes)</text>
        <text x="456" y="308" fill={textSub} fontSize="10.5">Pool default: 20.0 TiB (Bytes / 1024^3)</text>
        <text x="456" y="326" fill={accentEmerald} fontSize="10" fontWeight="600">Inline DRR 3.93x (Dedupe 2.34x · Comp 1.68x)</text>
        <text x="456" y="346" fill={textSub} fontSize="10">Folder /FLD-VMWARE (vvol · 10 TiB Limit)</text>
        <text x="456" y="366" fill={textSub} fontSize="9.5">/v1/pools/detail + /v1/folders/detail</text>

        <line x1="770" y1="326" x2="808" y2="326" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#nmb-arrow-green)" />

        <rect x="816" y="266" width="380" height="120" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="832" y="290" fill={textMain} fontSize="12.5" fontWeight="700">Volumes, VolColls &amp; Snapshots</text>
        <text x="832" y="308" fill={textSub} fontSize="10.5">VOL-VMFS-01 (serial 5596fd1d...0001)</text>
        <text x="832" y="326" fill={accentEmerald} fontSize="10" fontWeight="600">size = MiB (/1024) | vol_usage = Bytes (/1024^3)</text>
        <text x="832" y="346" fill={textSub} fontSize="10">VC-VMWARE-HOURLY + avg_stats_last_5mins IOPS</text>
        <text x="832" y="366" fill={textSub} fontSize="9.5">/v1/volumes/detail + /snapshots + /volume_collections</text>

        <line x1="219" y1="386" x2="219" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#nmb-arrow-cyan)" />
        <line x1="1006" y1="386" x2="1006" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#nmb-arrow-cyan)" />

        {/* Bottom SAN, Replication & Lifecycle Plane */}
        <rect x="24" y="422" width="1192" height="174" rx="10" fill={laneBotBg} stroke={accentCyan} strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="40" y="444" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          HOST MAPPINGS, PORTS, REPLICATION &amp; LIFECYCLE (ACRs -&gt; FC/ETH PORTS -&gt; DR PARTNERS -&gt; HPE EOSL DB)
        </text>

        <rect x="44" y="462" width="275" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="60" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Initiator Groups &amp; ACRs</text>
        <text x="60" y="504" fill={textSub} fontSize="10.5">IG-ESXI-PROD (VMware · FC+iSCSI)</text>
        <text x="60" y="522" fill={accentCyan} fontSize="10" fontWeight="600">VOL-VMFS-01 (LUN 0) · SQL (LUN 1)</text>
        <text x="60" y="542" fill={textSub} fontSize="10">WWPN 21:00:00:24:ff:31:d0:01</text>
        <text x="60" y="562" fill={textSub} fontSize="9.5">/initiator_groups + /access_control_records</text>

        <line x1="319" y1="520" x2="352" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#nmb-arrow-cyan)" />

        <rect x="360" y="462" width="275" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="376" y="486" fill={textMain} fontSize="12.5" fontWeight="700">FC / Eth Ports &amp; Subnets</text>
        <text x="376" y="504" fill={textSub} fontSize="10.5">FC 32G: 56:c9:ce:90:5d:ba:40:01</text>
        <text x="376" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">iSCSI eth2 192.0.2.100 (VLAN 110)</text>
        <text x="376" y="542" fill={textSub} fontSize="10">MTU 9000 · PRLI Sessions Active</text>
        <text x="376" y="562" fill={textSub} fontSize="9.5">/fibre_channel_* + /subnets/detail</text>

        <line x1="635" y1="520" x2="668" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#nmb-arrow-cyan)" />

        <rect x="676" y="462" width="258" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="692" y="486" fill={textMain} fontSize="12.5" fontWeight="700">DR Partners &amp; Alarms</text>
        <text x="692" y="504" fill={textSub} fontSize="10.5">Partner: NMB-DR-02 (4213/4214)</text>
        <text x="692" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">Perf Policies &amp; Prot Templates</text>
        <text x="692" y="542" fill={textSub} fontSize="10">Active / Acknowledged Alarms</text>
        <text x="692" y="562" fill={textSub} fontSize="9.5">/replication_partners + /alarms</text>

        <line x1="934" y1="520" x2="964" y2="520" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#nmb-arrow)" />

        <rect x="970" y="462" width="226" height="116" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="986" y="486" fill={textMain} fontSize="12" fontWeight="700">HPE Lifecycle &amp; EOSL DB</text>
        <text x="986" y="504" fill={textSub} fontSize="10.5">AF40 · Serial AF-20260001</text>
        <text x="986" y="522" fill={accentEmerald} fontSize="10" fontWeight="600">HPE nmsceol-0007en_us</text>
        <text x="986" y="542" fill={textSub} fontSize="10">Flags 6.0.x EOSS (Jul 2024)</text>
        <text x="986" y="562" fill={textSub} fontSize="9.5">/software_versions + External DB</text>
      </svg>
    );
  };

  const renderDellPowerVaultMeSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const cardSoft = '#f1f5f9';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentSlate = '#334155';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Dell PowerVault ME5 and ME4 Dual-Controller Architecture"
      >
        <defs>
          <marker id="me5-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="me5-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="me5-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Dell PowerVault ME5 / ME4 ({view.tier.shortName ?? view.tier.name}) — US SMB SAN Architecture
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11.5">
          {view.version.label} · PV-ME5-01 (192.0.2.75 / .76 · Tag ME50241) · monitor Role · 512B Block Conversion
        </text>

        {/* Top Control Plane */}
        <rect x="24" y="64" width="1192" height="144" rx="10" fill={laneTopBg} stroke={accentIndigo} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          MANAGEMENT CONTROL PLANE (HTTPS 443 NATIVE API sessionKey + datatype:json | SSH 22 · monitor ROLE)
        </text>

        <rect x="44" y="96" width="275" height="96" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="60" y="120" fill={textMain} fontSize="12.5" fontWeight="700">Collector Script (Python / Bash)</text>
        <text x="60" y="138" fill={textSub} fontSize="10.5">API: collect_me5_api.py (--pace 0.3s)</text>
        <text x="60" y="153" fill={textSub} fontSize="10.5">SSH: collect_me5_cli.sh (pager off)</text>
        <text x="60" y="174" fill={accentEmerald} fontSize="10" fontWeight="600">
          Mandatory GET /api/exit in finally:
        </text>

        <line x1="319" y1="144" x2="430" y2="144" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#me5-arrow)" />
        <rect x="326" y="118" width="98" height="20" rx="4" fill={cardBg} />
        <text x="375" y="132" textAnchor="middle" fill={accentIndigo} fontSize="9.5" fontWeight="700">HTTPS 443 / SSH</text>
        <text x="375" y="162" textAnchor="middle" fill={textSub} fontSize="8.5">SHA256 user_pass</text>
        <text x="375" y="174" textAnchor="middle" fill={textSub} fontSize="8.5">(or --ldap Basic)</text>

        <rect x="438" y="100" width="258" height="88" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="454" y="124" fill={textMain} fontSize="12.5" fontWeight="700">Dual Mgmt Controllers A &amp; B</text>
        <text x="454" y="142" fill={textSub} fontSize="10.5">Ctl A: 192.0.2.75 · Ctl B: 192.0.2.76</text>
        <text x="454" y="160" fill={accentCyan} fontSize="10" fontWeight="600">Role: monitor (api,cli,wbi · base 2)</text>
        <text x="454" y="176" fill={textSub} fontSize="9.5">Single reused sessionKey (KB 000523477)</text>

        <line x1="696" y1="144" x2="762" y2="144" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#me5-arrow-green)" />
        <text x="729" y="136" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">datatype:json</text>

        <rect x="770" y="94" width="428" height="100" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="786" y="116" fill={textMain} fontSize="12.5" fontWeight="700">
          ME5 Native API Engine (/api/show/* 1:1 with CLI)
        </text>
        <rect x="786" y="126" width="256" height="32" rx="6" fill={cardSoft} stroke={border} strokeWidth="1" />
        <text x="796" y="146" fill={textMain} fontSize="10.5" fontWeight="600">
          27 GET /api/show/* + Service Tag &amp; Stats
        </text>
        <rect x="1052" y="126" width="132" height="32" rx="6" fill="#ecfdf5" stroke={accentEmerald} strokeWidth="1" />
        <text x="1118" y="140" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">512-Byte Blocks!</text>
        <text x="1118" y="152" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="700">*-numeric * 512</text>
        <text x="786" y="180" fill={textSub} fontSize="10">
          Runtime schema check on live array: GET /api/help &amp; /api/meta
        </text>

        <line x1="620" y1="208" x2="620" y2="256" stroke={accentIndigo} strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#me5-arrow)" />

        {/* Center Dual-Controller Storage Core */}
        <rect x="24" y="232" width="1192" height="170" rx="10" fill={laneMidBg} stroke={border} strokeWidth="1.2" />
        <text x="40" y="252" fill={accentSlate} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          DUAL-CONTROLLER STORAGE CORE (CONTROLLERS A/B -&gt; ENCLOSURES &amp; DISKS -&gt; ADAPT/RAID DISK GROUPS -&gt; POOLS &amp; VOLUMES)
        </text>

        <rect x="44" y="268" width="275" height="118" rx="8" fill={cardBg} stroke={accentSlate} strokeWidth="1.6" />
        <text x="60" y="292" fill={textMain} fontSize="12" fontWeight="700">Controllers A &amp; B + Enclosures</text>
        <text x="60" y="310" fill={textSub} fontSize="10.5">Active-Active ULP · 16GB Cache/Ctl</text>
        <text x="60" y="328" fill={accentIndigo} fontSize="10" fontWeight="600">2U12 / 2U24 / 5U84 + SAS Drives</text>
        <text x="60" y="346" fill={textSub} fontSize="10">SSD Wear Left % · PSUs · Fans · Sensors</text>
        <text x="60" y="366" fill={textSub} fontSize="9.5">/controllers · /enclosures · /disks · /frus</text>

        <line x1="319" y1="327" x2="358" y2="327" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#me5-arrow)" />

        <rect x="366" y="268" width="390" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="382" y="292" fill={textMain} fontSize="12" fontWeight="700">Disk Groups (ADAPT / RAID) -&gt; Virtual Pools A &amp; B</text>
        <text x="382" y="310" fill={textSub} fontSize="10.5">dg_ssd_01 (ADAPT · 22 Drives + 2 Global Spares)</text>
        <text x="382" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Pool A Owned by Controller A (14.5 TiB Virtual)</text>
        <text x="382" y="346" fill={textSub} fontSize="10">Never sum Disks + DGs + Pools + Volumes!</text>
        <text x="382" y="366" fill={textSub} fontSize="9.5">/pools + /disk-groups + /pool-statistics</text>

        <line x1="756" y1="327" x2="796" y2="327" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#me5-arrow-green)" />

        <rect x="804" y="268" width="394" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="820" y="292" fill={textMain} fontSize="12" fontWeight="700">Thin Volumes &amp; Snapshots</text>
        <text x="820" y="310" fill={textSub} fontSize="10.5">VOL-VMFS-01 (4.0 TiB) · VOL-SQL-01 (2.0 TiB)</text>
        <text x="820" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Filter volume-type != snapshot · WWN 600c0ff...</text>
        <text x="820" y="346" fill={textSub} fontSize="10">Allocated Pages vs Snapshots + Vol IOPS</text>
        <text x="820" y="366" fill={textSub} fontSize="9.5">/volumes + /snapshots + /volume-statistics</text>

        <line x1="219" y1="386" x2="219" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#me5-arrow-cyan)" />
        <line x1="1001" y1="386" x2="1001" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#me5-arrow-cyan)" />

        {/* Bottom Front-End SAN Plane */}
        <rect x="24" y="422" width="1192" height="174" rx="10" fill={laneBotBg} stroke={accentCyan} strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="40" y="444" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          FRONT-END CONNECTIVITY &amp; LIFECYCLE (LUN MAPS -&gt; PORTS A0..B3 -&gt; INITIATORS / HOST GROUPS -&gt; DELL EOL DB)
        </text>

        <rect x="44" y="462" width="275" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="60" y="486" fill={textMain} fontSize="12.5" fontWeight="700">LUN Mappings (maps.json)</text>
        <text x="60" y="504" fill={textSub} fontSize="10.5">VOL-VMFS-01 -&gt; LUN 0 (RW)</text>
        <text x="60" y="522" fill={accentCyan} fontSize="10" fontWeight="600">VOL-SQL-01 -&gt; LUN 1 (RW)</text>
        <text x="60" y="542" fill={textSub} fontSize="10">Bound to Ports A0,A1,B0,B1</text>
        <text x="60" y="562" fill={textSub} fontSize="9.5">/maps (volume-view[])</text>

        <line x1="319" y1="520" x2="352" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#me5-arrow-cyan)" />

        <rect x="360" y="462" width="270" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="376" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Ports A0–A3 / B0–B3</text>
        <text x="376" y="504" fill={textSub} fontSize="10.5">FC 32G (207000c0ff620001)</text>
        <text x="376" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">iSCSI 25G · Direct SAS 12G</text>
        <text x="376" y="542" fill={textSub} fontSize="10">8,420 IOPS · 310 us avg rsp</text>
        <text x="376" y="562" fill={textSub} fontSize="9.5">/ports + /host-port-statistics</text>

        <line x1="630" y1="520" x2="664" y2="520" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#me5-arrow-cyan)" />

        <rect x="672" y="462" width="265" height="116" rx="8" fill={cardBg} stroke={border} strokeWidth="1.4" />
        <text x="688" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Initiators &amp; Host Groups</text>
        <text x="688" y="504" fill={textSub} fontSize="10.5">Host Group: HG-ESXI-PROD</text>
        <text x="688" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">WWPN 21000024ff31d001</text>
        <text x="688" y="542" fill={textSub} fontSize="10">iqn.1998-01.com.vmware:esxi-01</text>
        <text x="688" y="562" fill={textSub} fontSize="9.5">/initiators + /host-groups</text>

        <line x1="937" y1="520" x2="964" y2="520" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#me5-arrow)" />

        <rect x="970" y="462" width="228" height="116" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="986" y="486" fill={textMain} fontSize="12" fontWeight="700">Repl, Alerts &amp; Dell EOL</text>
        <text x="986" y="504" fill={textSub} fontSize="10.5">RS-SQL-DR + Event #698 DDR</text>
        <text x="986" y="522" fill={accentEmerald} fontSize="10" fontWeight="600">Service Tag: ME50241</text>
        <text x="986" y="542" fill={textSub} fontSize="10">External DB: Warranty / EOSL</text>
        <text x="986" y="562" fill={textSub} fontSize="9.5">/replication-sets + /alerts</text>
      </svg>
    );
  };

  const renderDellUnityXtSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const cardSoft = '#f1f5f9';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentSlate = '#334155';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Dell Unity XT Unified SAN Block and NAS File Architecture"
      >
        <defs>
          <marker id="unity-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="unity-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="unity-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Dell Unity XT / Unity Family ({view.tier.shortName ?? view.tier.name}) — Unified SAN &amp; File Architecture
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11.5">
          {view.version.label} · UNITY-XT-01 (192.0.2.78 · CKM002600001) · operator Role · X-EMC-REST-CLIENT + Explicit fields=
        </text>

        {/* Top Control Plane */}
        <rect x="24" y="64" width="1192" height="142" rx="10" fill={laneTopBg} stroke={accentIndigo} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          1. CONTROL &amp; MANAGEMENT PLANE (HTTPS 443 · X-EMC-REST-CLIENT: true · EMC-CSRF-TOKEN · operator ROLE)
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('unity_collector')} onClick={() => setHoveredBlockId('unity_collector')}>
          <rect x="44" y="96" width="276" height="96" rx="8" fill={cardBg} stroke={hoveredBlockId === 'unity_collector' ? accentEmerald : accentIndigo} strokeWidth="1.8" />
          <text x="60" y="118" fill={textMain} fontSize="12.5" fontWeight="700">Collector Script (Python REST)</text>
          <text x="60" y="136" fill={textSub} fontSize="10.5">2 Files: unity_endpoints.txt</text>
          <text x="60" y="152" fill={textSub} fontSize="10.5">+ collect_unity_api.py (Stdlib)</text>
          <text x="60" y="174" fill={accentEmerald} fontSize="10" fontWeight="600">
            Mandatory POST .../action/logout
          </text>
        </g>

        <line x1="320" y1="144" x2="438" y2="144" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#unity-arrow)" />
        <rect x="328" y="116" width="102" height="20" rx="4" fill={cardBg} />
        <text x="379" y="130" textAnchor="middle" fill={accentIndigo} fontSize="9.5" fontWeight="700">HTTPS 443 · TLS1.2+</text>
        <text x="379" y="160" textAnchor="middle" fill={textSub} fontSize="8.5">X-EMC-REST-CLIENT</text>
        <text x="379" y="172" textAnchor="middle" fill={textSub} fontSize="8.5">+ EMC-CSRF-TOKEN</text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('unity_ecom')} onClick={() => setHoveredBlockId('unity_ecom')}>
          <rect x="444" y="98" width="286" height="92" rx="8" fill={cardBg} stroke={hoveredBlockId === 'unity_ecom' ? accentIndigo : border} strokeWidth="1.6" />
          <text x="460" y="120" fill={textMain} fontSize="12.5" fontWeight="700">Unisphere Mgmt IP (ECOM)</text>
          <text x="460" y="138" fill={textSub} fontSize="10.5">https://192.0.2.78 (UNITY-XT-01)</text>
          <text x="460" y="156" fill={accentCyan} fontSize="10" fontWeight="600">Role: operator (KB 000022794)</text>
          <text x="460" y="174" fill={textSub} fontSize="9.5">Cookie + CSRF session management</text>
        </g>

        <line x1="730" y1="144" x2="788" y2="144" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#unity-arrow-green)" />
        <text x="759" y="134" textAnchor="middle" fill={accentEmerald} fontSize="9" fontWeight="700">explicit</text>
        <text x="759" y="158" textAnchor="middle" fill={accentEmerald} fontSize="9" fontWeight="700">fields=</text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('unity_oe')} onClick={() => setHoveredBlockId('unity_oe')}>
          <rect x="794" y="96" width="404" height="96" rx="8" fill={cardBg} stroke={hoveredBlockId === 'unity_oe' ? accentIndigo : accentEmerald} strokeWidth="1.8" />
          <text x="810" y="118" fill={textMain} fontSize="12.5" fontWeight="700">
            Unity OE 5.5.x Control Plane (REST &amp; UEMCLI)
          </text>
          <rect x="810" y="128" width="240" height="30" rx="5" fill={cardSoft} stroke={border} strokeWidth="1" />
          <text x="820" y="147" fill={textMain} fontSize="10" fontWeight="600">
            22 GET /api/types/&lt;res&gt;/instances
          </text>
          <rect x="1058" y="128" width="128" height="30" rx="5" fill="#ecfdf5" stroke={accentEmerald} strokeWidth="1" />
          <text x="1122" y="141" textAnchor="middle" fill={accentEmerald} fontSize="9" fontWeight="700">TLS 1.2+ · .XML Lic</text>
          <text x="1122" y="153" textAnchor="middle" fill={accentEmerald} fontSize="9" fontWeight="700">per_page=1000</text>
          <text x="810" y="178" fill={textSub} fontSize="9.5">
            Fallback: uemcli -u Local/collector_ro /sys|stor|remote|net|prot|event show -detail
          </text>
        </g>

        <line x1="620" y1="206" x2="620" y2="254" stroke={accentIndigo} strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#unity-arrow)" />

        {/* Center Dual-SP Unified Storage Core */}
        <rect x="24" y="232" width="1192" height="168" rx="10" fill={laneMidBg} stroke={border} strokeWidth="1.2" />
        <text x="40" y="252" fill={accentSlate} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          2. DUAL-SP UNIFIED STORAGE CORE (ACTIVE-ACTIVE SP A / SP B -&gt; DPE / DAE &amp; DRIVES -&gt; DYNAMIC / TRADITIONAL POOLS)
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('unity_sp')} onClick={() => setHoveredBlockId('unity_sp')}>
          <rect x="44" y="268" width="320" height="116" rx="8" fill={cardBg} stroke={hoveredBlockId === 'unity_sp' ? accentIndigo : accentSlate} strokeWidth="1.6" />
          <text x="60" y="290" fill={textMain} fontSize="12" fontWeight="700">Active-Active Storage Processors (SP A &amp; B)</text>
          <text x="60" y="308" fill={textSub} fontSize="10.5">SP A (CF22600001) &amp; SP B (CF22600002) · 96 GiB</text>
          <text x="60" y="328" fill={accentIndigo} fontSize="10" fontWeight="600">Compare defaultNode vs currentNode (LUNs)</text>
          <text x="60" y="346" fill={textSub} fontSize="10">&amp; homeSP vs currentSP (NAS SP Failover)</text>
          <text x="60" y="368" fill={textSub} fontSize="9.5">storage_processors.json · basic_system_info.json</text>
        </g>

        <line x1="364" y1="326" x2="424" y2="326" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#unity-arrow)" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('unity_enc')} onClick={() => setHoveredBlockId('unity_enc')}>
          <rect x="432" y="268" width="340" height="116" rx="8" fill={cardBg} stroke={hoveredBlockId === 'unity_enc' ? accentIndigo : border} strokeWidth="1.5" />
          <text x="448" y="290" fill={textMain} fontSize="12" fontWeight="700">DPE + DAE Enclosures &amp; Physical Drives</text>
          <text x="448" y="308" fill={textSub} fontSize="10.5">Unity XT 25x2.5 DPE + Bus 0 DAE Shelves</text>
          <text x="448" y="328" fill={accentCyan} fontSize="10" fontWeight="600">NVMe / SAS Flash 3 / SAS 10K / NL-SAS</text>
          <text x="448" y="346" fill={textSub} fontSize="10">Raw vs Usable Bytes + Drive Firmware Version</text>
          <text x="448" y="368" fill={textSub} fontSize="9.5">enclosures_dpe_dae.json + disks.json</text>
        </g>

        <line x1="772" y1="326" x2="830" y2="326" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#unity-arrow-green)" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('unity_pool')} onClick={() => setHoveredBlockId('unity_pool')}>
          <rect x="838" y="268" width="360" height="116" rx="8" fill={cardBg} stroke={hoveredBlockId === 'unity_pool' ? accentIndigo : accentEmerald} strokeWidth="1.6" />
          <text x="854" y="290" fill={textMain} fontSize="12" fontWeight="700">Dynamic / Traditional Pools + Data Reduction</text>
          <text x="854" y="308" fill={textSub} fontSize="10.5">Pool_NVMe_Flash_01 (pool_1 · Dynamic All-Flash)</text>
          <text x="854" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">2.84:1 DRR · 64.79% Saved · Threshold 80%</text>
          <text x="854" y="346" fill={textSub} fontSize="10">All values Bytes (/1024^3 = GiB); never double-sum!</text>
          <text x="854" y="368" fill={textSub} fontSize="9.5">pools.json + system_capacity.json</text>
        </g>

        <line x1="250" y1="384" x2="250" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#unity-arrow-cyan)" />
        <line x1="650" y1="384" x2="650" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#unity-arrow-cyan)" />
        <line x1="1030" y1="384" x2="1030" y2="458" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#unity-arrow)" />

        {/* Bottom Unified Protocol Plane */}
        <rect x="24" y="422" width="1192" height="176" rx="10" fill={laneBotBg} stroke={accentCyan} strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="40" y="444" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          3. UNIFIED PROTOCOL PLANE (SAN BLOCK LUNs / HLU / FC &amp; ISCSI | UNIFIED FILE NAS / SMB &amp; NFS | REPLICATION &amp; EOL)
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('unity_block')} onClick={() => setHoveredBlockId('unity_block')}>
          <rect x="44" y="462" width="420" height="118" rx="8" fill={cardBg} stroke={hoveredBlockId === 'unity_block' ? accentIndigo : accentCyan} strokeWidth="1.6" />
          <text x="60" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Block: LUNs + Snapshots + Host Access (HLU)</text>
          <text x="60" y="504" fill={textSub} fontSize="10.5">LUN-VMFS-01 (sv_1 HLU 0) · LUN-SQL-01 (sv_2 HLU 1)</text>
          <text x="60" y="522" fill={accentCyan} fontSize="10" fontWeight="600">FC Ports 50:06:01:60:08:60:10:01 &lt;-&gt; iSCSI 192.0.2.178</text>
          <text x="60" y="542" fill={textSub} fontSize="10">SAN Fabric Hosts: ESXI-PROD-01 · SQL-PROD-01 (hostInitiatorPath)</text>
          <text x="60" y="562" fill={textSub} fontSize="9.5">luns.json · snaps.json · hosts.json · fc_ports.json · iscsi_portals.json</text>
        </g>

        <line x1="464" y1="521" x2="488" y2="521" stroke={accentCyan} strokeWidth="1.5" strokeDasharray="4,3" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('unity_file')} onClick={() => setHoveredBlockId('unity_file')}>
          <rect x="492" y="462" width="402" height="118" rx="8" fill={cardBg} stroke={hoveredBlockId === 'unity_file' ? accentIndigo : border} strokeWidth="1.5" />
          <text x="508" y="486" fill={textMain} fontSize="12.5" fontWeight="700">File: NAS Servers -&gt; FS -&gt; SMB &amp; NFS Exports</text>
          <text x="508" y="504" fill={textSub} fontSize="10.5">NAS-CORP-01 (Multi-Protocol · Home SP A)</text>
          <text x="508" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">FS-FINANCE-01 (10 TiB) -&gt; \\finance + NFS /finance</text>
          <text x="508" y="542" fill={textSub} fontSize="10">Ethernet 25GbE Ports (MTU 9000) · [] safe on Block-only</text>
          <text x="508" y="562" fill={textSub} fontSize="9.5">nas_servers.json · filesystems.json · cifs_nfs_shares.json · ethernet_ports.json</text>
        </g>

        <line x1="894" y1="521" x2="918" y2="521" stroke={accentIndigo} strokeWidth="1.6" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('unity_repl')} onClick={() => setHoveredBlockId('unity_repl')}>
          <rect x="922" y="462" width="276" height="118" rx="8" fill={cardBg} stroke={hoveredBlockId === 'unity_repl' ? accentIndigo : border} strokeWidth="1.5" />
          <text x="938" y="486" fill={textMain} fontSize="12" fontWeight="700">Async / Sync / MetroSync + EOL</text>
          <text x="938" y="504" fill={textSub} fontSize="10.5">REP-VMFS-01-DR -&gt; UNITY-DR-02 (900s RPO)</text>
          <text x="938" y="522" fill={accentEmerald} fontSize="10" fontWeight="600">Active Alerts (state=1 · LUN Trespass)</text>
          <text x="938" y="542" fill={textSub} fontSize="10">KB 000020641: Gen1 Jul26 / XT Jul30</text>
          <text x="938" y="562" fill={textSub} fontSize="9.5">replication_sessions.json · alerts.json</text>
        </g>
      </svg>
    );
  };

  const renderMicrosoft365Svg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textMuted = '#475569';
    return (
      <svg viewBox="0 0 980 560" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
        <rect width="980" height="560" rx="14" fill={bg} />
        <text x="28" y="34" fill={textMain} fontSize="16" fontWeight="700">
          Microsoft 365 (Core Tenant) — Graph REST API (:443 OAuth2) &amp; EXO PowerShell v3 Architecture
        </text>
        <text x="28" y="54" fill={textMuted} fontSize="12">
          Collector -&gt; Entra App Registration (Secret / CBA Cert) -&gt; 41 Core Graph GET + 10 EXO Cmdlets -&gt; 5 Baseline Tabs + Governance / EXO
        </text>

        <rect x="24" y="72" width="932" height="118" rx="10" fill={laneTopBg} stroke="#c7d2fe" />
        <text x="40" y="94" fill="#3730a3" fontSize="12" fontWeight="700">TIER 1 — COLLECTOR &amp; ENTRA ID APP REGISTRATION (HTTPS TCP 443)</text>
        <rect x="44" y="106" width="276" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="128" fill={textMain} fontSize="13" fontWeight="700">collect_m365_graph.py (Stdlib)</text>
        <text x="58" y="146" fill={textMuted} fontSize="11">@odata.nextLink + 429 Retry-After</text>
        <text x="58" y="162" fill="#4338ca" fontSize="11">Commercial &amp; Sovereign (.us)</text>

        <rect x="348" y="106" width="284" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="362" y="128" fill={textMain} fontSize="13" fontWeight="700">Entra ID App Gatekeeper</text>
        <text x="362" y="146" fill={textMuted} fontSize="11">Tier 1 Core (13 Baseline) • Tier 2 Modular</text>
        <text x="362" y="162" fill="#0369a1" fontSize="11">Tier 3 SPO / EXO Cert (Intune/Defender Separate)</text>

        <rect x="660" y="106" width="276" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="674" y="128" fill={textMain} fontSize="13" fontWeight="700">Collect-M365EXO.ps1 (v3.11.1+)</text>
        <text x="674" y="146" fill={textMuted} fontSize="11">App-Only Cert Auth (Exchange.ManageAsApp)</text>
        <text x="674" y="162" fill="#b45309" fontSize="11">Shared Mailbox ACLs, DKIM &amp; Connectors</text>

        <rect x="24" y="206" width="932" height="170" rx="10" fill={laneMidBg} stroke={borderColor} />
        <text x="40" y="228" fill="#1e293b" fontSize="12" fontWeight="700">TIER 2 — CORE M365 WORKLOAD PILLARS (OPENAPI GRAPH v1.0 &amp; EXCHANGE ONLINE)</text>
        <rect x="44" y="242" width="212" height="114" rx="8" fill={cardBg} stroke="#93c5fd" />
        <text x="58" y="264" fill={textMain} fontSize="12" fontWeight="700">1. Tenant &amp; 2. Subscriptions</text>
        <text x="58" y="282" fill={textMuted} fontSize="11">organization / domains (AD Sync)</text>
        <text x="58" y="298" fill={textMuted} fontSize="11">subscribedSkus (prepaid vs used)</text>
        <text x="58" y="314" fill={textMuted} fontSize="11">directory/subscriptions (Expiry)</text>
        <text x="58" y="332" fill="#0369a1" fontSize="11">Shelfware &amp; Renewal Deadlines</text>

        <rect x="272" y="242" width="212" height="114" rx="8" fill={cardBg} stroke="#93c5fd" />
        <text x="286" y="264" fill={textMain} fontSize="12" fontWeight="700">3. Users &amp; 4. Groups / Apps</text>
        <text x="286" y="282" fill={textMuted} fontSize="11">users + directoryRoles (GA)</text>
        <text x="286" y="298" fill={textMuted} fontSize="11">groups + applications (Secrets)</text>
        <text x="286" y="314" fill={textMuted} fontSize="11">servicePrincipals + oauth2Grants</text>
        <text x="286" y="332" fill="#0369a1" fontSize="11">Disabled-User License Waste</text>

        <rect x="500" y="242" width="212" height="114" rx="8" fill={cardBg} stroke="#93c5fd" />
        <text x="514" y="264" fill={textMain} fontSize="12" fontWeight="700">5. Workload Usage &amp; Teams</text>
        <text x="514" y="282" fill={textMuted} fontSize="11">getMailboxUsageDetail CSV</text>
        <text x="514" y="298" fill={textMuted} fontSize="11">getSharePointSite + OneDrive CSV</text>
        <text x="514" y="314" fill={textMuted} fontSize="11">teams + sites + Service Health</text>
        <text x="514" y="332" fill="#0369a1" fontSize="11">Raw Bytes &amp; EXO Delegation ACLs</text>

        <rect x="728" y="242" width="208" height="114" rx="8" fill={cardBg} stroke="#93c5fd" />
        <text x="742" y="264" fill={textMain} fontSize="12" fontWeight="700">6. Governance &amp; PIM</text>
        <text x="742" y="282" fill={textMuted} fontSize="11">conditionalAccess + NamedLoc</text>
        <text x="742" y="298" fill={textMuted} fontSize="11">authz + Cross-Tenant Policies</text>
        <text x="742" y="314" fill={textMuted} fontSize="11">PIM Schedules + MFA Reg Details</text>
        <text x="742" y="332" fill="#0369a1" fontSize="11">Entra P1/P2 403 Guardrails</text>

        <rect x="24" y="392" width="932" height="142" rx="10" fill={laneBotBg} stroke="#a5f3fc" />
        <text x="40" y="414" fill="#155e75" fontSize="12" fontWeight="700">TIER 3 — STANDARDIZED EVIDENCE BUNDLE &amp; 5 BASELINE + 3 DETAILED SHEETS</text>
        <rect x="44" y="428" width="430" height="90" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="450" fill={textMain} fontSize="12" fontWeight="700">Raw JSON + Usage CSV + Manifest Contract (.zip)</text>
        <text x="58" y="468" fill={textMuted} fontSize="11">41 Graph GET + 10 EXO JSON payloads + collection_manifest.json</text>
        <text x="58" y="484" fill={textMuted} fontSize="11">Handles 403 NonPremiumTenant &amp; displayConcealedNames cleanly</text>
        <text x="58" y="502" fill="#0f766e" fontSize="11">Companion Catalogs: Intune MDM • Defender XDR • Purview</text>

        <rect x="496" y="428" width="440" height="90" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="510" y="450" fill={textMain} fontSize="12" fontWeight="700">5 Baseline Tabs + 3 Extended / EXO Sheets (8-Col .xlsx)</text>
        <text x="510" y="468" fill={textMuted} fontSize="11">Tenant &amp; Connections • Subscriptions &amp; Licensing • Users &amp; Roles</text>
        <text x="510" y="484" fill={textMuted} fontSize="11">Groups &amp; Apps • Workload Storage &amp; Usage (13 Tier 1 Baseline)</text>
        <text x="510" y="502" fill="#0369a1" fontSize="11">Detailed: Governance &amp; PIM • Teams/SPO Health • EXO Governance</text>
      </svg>
    );
  };

  const renderUniversalEnterpriseSvg = () => {
    const bp = view.blueprint;
    const netReq = bp.networkRequirements[0];
    const portLabel = netReq ? `${netReq.protocol} ${netReq.port}` : view.methodRequirements.portTitle;
    const roleLabel = view.activePermissions.activeRoles[0]?.roleOrScope ?? view.methodRequirements.roleValue;
    const topTabs = view.reportTabs.slice(0, 6);
    const leftTabs = topTabs.slice(0, 3);
    const rightTabs = topTabs.slice(3, 6);

    return (
      <svg
        viewBox="0 0 960 390"
        className="w-full h-auto max-w-4xl mx-auto"
        role="img"
        aria-label={`${bp.brand} ${bp.deviceFamily} 2D Read-Only Collection Architecture`}
      >
        <defs>
          <marker id="univ-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-slate-400" />
          </marker>
        </defs>

        {/* Stage 1: Collector Host */}
        <rect x="20" y="42" width="228" height="296" rx="12" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="134" y="74" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">Collector Workbench</text>
        <text x="134" y="96" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 text-[11px] font-semibold">{view.methodMeta.shortLabel.slice(0, 30)}</text>

        <rect x="38" y="114" width="192" height="52" rx="8" className="fill-emerald-50 dark:fill-emerald-950/40 stroke-emerald-300 dark:stroke-emerald-800" strokeWidth="1" />
        <text x="134" y="135" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-semibold">Least-Privilege Read-Only</text>
        <text x="134" y="153" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[9.5px] font-mono">{roleLabel.slice(0, 28)}</text>

        <rect x="38" y="180" width="192" height="54" rx="8" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="134" y="201" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10px] font-semibold">Decoupled 2-File Collector</text>
        <text x="134" y="219" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">File 1 Targets + File 2 Runner</text>

        <rect x="38" y="248" width="192" height="72" rx="8" className="fill-indigo-50/70 dark:fill-indigo-950/30 stroke-indigo-200 dark:stroke-indigo-800" strokeWidth="1" />
        <text x="134" y="270" textAnchor="middle" className="fill-indigo-800 dark:fill-indigo-300 text-[10px] font-semibold">Evidence Output Contract</text>
        <text x="134" y="288" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-mono">raw payloads + errors.log</text>
        <text x="134" y="305" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-mono">collection_manifest.json</text>

        <line x1="248" y1="190" x2="306" y2="190" stroke="currentColor" className="text-slate-400" strokeWidth="2" markerEnd="url(#univ-arrow)" />

        {/* Stage 2: Control Plane / Protocol Gateway */}
        <rect x="310" y="42" width="248" height="296" rx="12" className="fill-white dark:fill-slate-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <text x="434" y="74" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-[13px] font-bold">{bp.brand.slice(0, 26)}</text>
        <text x="434" y="96" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px]">{bp.deviceFamily.slice(0, 34)}</text>

        <rect x="330" y="114" width="208" height="50" rx="8" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="434" y="135" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10px] font-semibold">Transport &amp; Management Port</text>
        <text x="434" y="152" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">{portLabel.slice(0, 32)}</text>

        <rect x="330" y="176" width="208" height="50" rx="8" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="434" y="197" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10px] font-semibold">Target Edition &amp; Version</text>
        <text x="434" y="214" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">{view.version.shortLabel.slice(0, 32)}</text>

        <rect x="330" y="238" width="208" height="82" rx="8" className="fill-amber-50/70 dark:fill-amber-950/30 stroke-amber-200 dark:stroke-amber-800" strokeWidth="1" />
        <text x="434" y="260" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[10px] font-semibold">Active Scope Coverage</text>
        <text x="434" y="280" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10px] font-mono">
          {view.dataCommands.length} Targets · {view.reportTabs.length} Sheets
        </text>
        <text x="434" y="300" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">
          Zero-Write Read-Only Guardrail
        </text>

        <line x1="558" y1="190" x2="612" y2="190" stroke="currentColor" className="text-slate-400" strokeWidth="2" markerEnd="url(#univ-arrow)" />

        {/* Stage 3: Collected Telemetry Domains */}
        <rect x="616" y="32" width="324" height="324" rx="12" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="778" y="60" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-bold">Collected Report Domains</text>
        <text x="778" y="79" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Mapped directly to 8-Col Baseline &amp; Detailed .xlsx</text>

        {leftTabs.map((tab, i) => (
          <g key={tab.spec.reportName}>
            <rect x="634" y={96 + i * 74} width="138" height="62" rx="8" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
            <text x="703" y={119 + i * 74} textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-semibold">
              {tab.spec.reportName.slice(0, 20)}
            </text>
            <text x="703" y={138 + i * 74} textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 text-[9.5px] font-mono">
              {tab.rows.length} columns
            </text>
          </g>
        ))}

        {rightTabs.map((tab, i) => (
          <g key={tab.spec.reportName}>
            <rect x="784" y={96 + i * 74} width="138" height="62" rx="8" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
            <text x="853" y={119 + i * 74} textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-semibold">
              {tab.spec.reportName.slice(0, 20)}
            </text>
            <text x="853" y={138 + i * 74} textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[9.5px] font-mono">
              {tab.rows.length} columns
            </text>
          </g>
        ))}

        <text x="778" y="340" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-medium">
          100% Local Validation Ready · {view.objectModelNodes.length} Object Model Entities
        </text>
      </svg>
    );
  };

  const renderServiceNowCmdbSvg = () => {
    const collectorLabel =
      selection.method === 'servicenow_rest'
        ? 'Python Collector (Table API v2)'
        : 'ServiceNow CMDB Web UI';
    return (
      <svg viewBox="0 0 920 350" className="w-full h-auto max-w-4xl mx-auto" role="img" aria-label="ServiceNow CMDB Read-Only REST Collection Architecture">
        <defs><marker id="snow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-slate-400" /></marker></defs>
        <rect x="20" y="40" width="215" height="250" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="127" y="72" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">Collector Host</text>
        <text x="127" y="96" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[11px]">{collectorLabel}</text>
        <text x="127" y="130" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10.5px] font-medium">HTTPS 443 Read-Only</text>
        <text x="127" y="152" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px]">OAuth 2.0 / Service Account</text>
        <text x="127" y="176" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px]">sysparm_limit Pagination</text>
        <text x="127" y="200" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400 text-[10.5px]">429 Retry-After Backoff</text>
        <text x="127" y="236" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Strict GET Table API Only</text>

        <line x1="235" y1="165" x2="294" y2="165" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#snow-arrow)" />

        <rect x="298" y="40" width="238" height="250" rx="10" className="fill-white dark:fill-slate-900 stroke-emerald-400 dark:stroke-emerald-700" strokeWidth="1.5" />
        <text x="417" y="72" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 text-[13px] font-semibold">ServiceNow Table API v2</text>
        <text x="417" y="96" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px]">/api/now/table/&lt;table&gt;</text>
        <text x="417" y="130" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10.5px] font-medium">sn_cmdb_user / cmdb_read</text>
        <text x="417" y="154" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px]">sysparm_display_value=all</text>
        <text x="417" y="178" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px]">sys_id Join Preservation</text>
        <text x="417" y="202" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400 text-[10.5px]">sys_db_object ACL Gated</text>

        <line x1="536" y1="165" x2="590" y2="165" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#snow-arrow)" />

        <rect x="594" y="28" width="306" height="292" rx="10" className="fill-white dark:fill-slate-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <text x="747" y="56" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">CMDB Tables &amp; Topology</text>
        <text x="614" y="88" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">Compute &amp; Hypervisors</text>
        <text x="614" y="106" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">cmdb_ci_server · cmdb_ci_vm_instance · cmdb_ci_esx_server</text>
        <text x="614" y="134" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">Network, Storage &amp; Databases</text>
        <text x="614" y="152" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">cmdb_ci_netgear · cmdb_ci_storage_server · cmdb_ci_db_instance</text>
        <text x="614" y="180" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">Business Services &amp; Dependencies</text>
        <text x="614" y="198" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">cmdb_ci_service · cmdb_rel_ci (Parent/Child Graph)</text>
        <text x="614" y="226" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">Governance, Discovery &amp; Cost</text>
        <text x="614" y="244" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">sys_user_group · alm_asset · discovery_status · sys_db_object</text>
        <text x="614" y="286" className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-medium">Outputs: raw JSON + collection_manifest.json</text>
      </svg>
    );
  };

  const renderMicrosoftEntraIdSvg = () => {
    const collectorLabel =
      selection.method === 'ms_graph_rest'
        ? 'Python Collector (Microsoft Graph REST)'
        : selection.method === 'mg_graph_ps'
          ? 'PowerShell Collector (Microsoft.Graph SDK)'
          : 'Microsoft Entra Admin Center UI';
    return (
      <svg viewBox="0 0 920 350" className="w-full h-auto max-w-4xl mx-auto" role="img" aria-label="Microsoft Entra ID Standalone Collection Architecture">
        <defs><marker id="entra-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-slate-400" /></marker></defs>
        <rect x="20" y="40" width="215" height="250" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="127" y="72" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">Collector / SDK</text>
        <text x="127" y="96" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px]">{collectorLabel}</text>
        <text x="127" y="130" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10.5px] font-medium">OAuth 2.0 Client Credentials</text>
        <text x="127" y="154" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px]">@odata.nextLink Pagination</text>
        <text x="127" y="178" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400 text-[10.5px]">429 Retry-After Compliance</text>
        <text x="127" y="212" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">HTTPS 443 Outbound Only</text>

        <line x1="235" y1="165" x2="294" y2="165" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#entra-arrow)" />

        <rect x="298" y="40" width="238" height="250" rx="10" className="fill-white dark:fill-slate-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <text x="417" y="72" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-[13px] font-semibold">Microsoft Graph v1.0 / beta</text>
        <text x="417" y="96" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px]">graph.microsoft.com</text>
        <text x="417" y="130" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10.5px] font-medium">Directory.Read.All / User.Read.All</text>
        <text x="417" y="154" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px]">Organization.Read.All · Group.Read.All</text>
        <text x="417" y="178" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[10.5px]">AuditLog.Read.All · Policy.Read.All</text>
        <text x="417" y="202" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400 text-[10.5px]">P1/P2 Gated: SignIns &amp; RiskyUsers</text>

        <line x1="536" y1="165" x2="590" y2="165" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#entra-arrow)" />

        <rect x="594" y="28" width="306" height="292" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="747" y="56" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">Entra ID Identity Estate</text>
        <text x="614" y="88" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">Tenant &amp; Licensing FinOps</text>
        <text x="614" y="106" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">Organization, Verified Domains, Subscribed SKUs</text>
        <text x="614" y="134" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">Identities, Groups &amp; Auth Methods</text>
        <text x="614" y="152" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">Users, Hybrid Sync, Groups, MFA / FIDO2 Registration</text>
        <text x="614" y="180" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">Apps, Secrets &amp; Privileged Roles</text>
        <text x="614" y="198" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">App Registrations, Enterprise SPNs, Directory Role Members</text>
        <text x="614" y="226" className="fill-slate-800 dark:fill-slate-200 text-[11px] font-semibold">Zero-Trust Governance</text>
        <text x="614" y="244" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">Conditional Access Policies, Sign-In Logs, Risky Users</text>
        <text x="614" y="286" className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-medium">Outputs: raw JSON + collection_manifest.json</text>
      </svg>
    );
  };

  const renderAwsCloudSvg = () => {
    const collectorLabel =
      selection.method === 'aws_boto3'
        ? 'Python Collector (boto3 SDK)'
        : selection.method === 'aws_cli'
          ? 'Bash Collector (AWS CLI v2)'
          : 'AWS Management Console UI';
    return (
      <svg viewBox="0 0 920 420" className="w-full h-auto max-w-4xl mx-auto" role="img" aria-label="AWS Multi-Region Cloud Architecture">
        <defs><marker id="aws-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-slate-400" /></marker></defs>
        <rect x="20" y="135" width="210" height="145" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="125" y="168" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">Collection Host</text>
        <text x="125" y="190" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[11px]">{collectorLabel}</text>
        <rect x="42" y="210" width="166" height="48" rx="6" className="fill-emerald-50 dark:fill-emerald-950/40 stroke-emerald-300 dark:stroke-emerald-800" strokeWidth="1" />
        <text x="125" y="230" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-medium">ReadOnlyAccess / STS</text>
        <text x="125" y="246" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10px]">SigV4 Outbound HTTPS 443</text>
        <line x1="230" y1="208" x2="338" y2="208" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#aws-arrow)" />
        <rect x="342" y="95" width="235" height="225" rx="10" className="fill-white dark:fill-slate-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <text x="459" y="128" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-[13px] font-semibold">AWS STS, IAM &amp; Control Plane</text>
        <text x="459" y="148" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px]">Global us-east-1 + Regional Loop</text>
        <rect x="364" y="168" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="185" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">Global Services (IAM / S3 / CE)</text>
        <text x="459" y="200" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">sts:GetCallerIdentity · s3:ListBuckets</text>
        <rect x="364" y="218" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="235" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">Regional APIs (All Opted-In)</text>
        <text x="459" y="250" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">ec2:DescribeRegions -&gt; Paginators</text>
        <rect x="364" y="268" width="191" height="36" rx="6" className="fill-amber-50 dark:fill-amber-950/30 stroke-amber-200 dark:stroke-amber-800" strokeWidth="1" />
        <text x="459" y="290" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[9.5px] font-medium">OwnerIds=[self] &amp; 12-Digit Account Text</text>
        <rect x="660" y="55" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="80" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Compute &amp; Containers</text>
        <text x="777" y="99" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">EC2 Instances · EKS Clusters · Lambda</text>
        <text x="777" y="116" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">EKS Extended Support EOL</text>
        <rect x="660" y="167" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="192" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Storage &amp; Databases</text>
        <text x="777" y="211" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">EBS (Zombie gp2) · EFS · S3 BPA</text>
        <text x="777" y="228" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">RDS / Aurora Versions &amp; Exposure</text>
        <rect x="660" y="279" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="304" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Networking, IAM &amp; FinOps</text>
        <text x="777" y="323" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">VPC · Security Groups · ALB/NLB · NAT</text>
        <text x="777" y="340" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">IAM MFA · 30d Cost Explorer Spend</text>
      </svg>
    );
  };

  const renderAzureCloudSvg = () => {
    const collectorLabel =
      selection.method === 'azure_arg_rest'
        ? 'Python Collector (ARG + ARM REST)'
        : selection.method === 'azure_cli'
          ? 'Bash Collector (Azure CLI az graph)'
          : 'Azure Resource Graph Explorer UI';
    return (
      <svg viewBox="0 0 920 420" className="w-full h-auto max-w-4xl mx-auto" role="img" aria-label="Microsoft Azure Resource Graph Architecture">
        <defs><marker id="az-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-slate-400" /></marker></defs>
        <rect x="20" y="135" width="210" height="145" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="125" y="168" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">Collection Host</text>
        <text x="125" y="190" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[11px]">{collectorLabel}</text>
        <rect x="42" y="210" width="166" height="48" rx="6" className="fill-emerald-50 dark:fill-emerald-950/40 stroke-emerald-300 dark:stroke-emerald-800" strokeWidth="1" />
        <text x="125" y="230" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-medium">Built-in Reader RBAC</text>
        <text x="125" y="246" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10px]">OAuth2 Bearer + HTTPS 443</text>
        <line x1="230" y1="208" x2="338" y2="208" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#az-arrow)" />
        <rect x="342" y="95" width="235" height="225" rx="10" className="fill-white dark:fill-slate-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <text x="459" y="128" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-[13px] font-semibold">ARM &amp; Resource Graph</text>
        <text x="459" y="148" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px]">management.azure.com (:443)</text>
        <rect x="364" y="168" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="185" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">ARG KQL (2022-10-01)</text>
        <text x="459" y="200" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">$skipToken Paging · 1,000 Rows/Req</text>
        <rect x="364" y="218" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="235" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">Management Group -&gt; Subs</text>
        <text x="459" y="250" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">Inherited Read-Only Across Tenant</text>
        <rect x="364" y="268" width="191" height="36" rx="6" className="fill-amber-50 dark:fill-amber-950/30 stroke-amber-200 dark:stroke-amber-800" strokeWidth="1" />
        <text x="459" y="290" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[9.5px] font-medium">Lowercase Resource ID Joins + 429 Retry</text>
        <rect x="660" y="55" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="80" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">VMs, Disks &amp; Storage</text>
        <text x="777" y="99" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">VM PowerState · AHB · Unattached Disks</text>
        <text x="777" y="116" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Storage Min TLS &amp; Public Blob Check</text>
        <rect x="660" y="167" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="192" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">VNets, Basic IPs &amp; NSGs</text>
        <text x="777" y="211" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">VNets · Peerings · ExpressRoute / VPN</text>
        <text x="777" y="228" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Retiring Basic Public IPs &amp; NSG Rules</text>
        <rect x="660" y="279" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="304" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">PaaS DBs, AKS &amp; Key Vault</text>
        <text x="777" y="323" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Azure SQL / PG · AKS LTS · Key Vault</text>
        <text x="777" y="340" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Cost Management Reader (30d Spend)</text>
      </svg>
    );
  };

  const renderGcpCloudSvg = () => {
    const collectorLabel =
      selection.method === 'gcp_asset_rest'
        ? 'Python Collector (GCP REST v1)'
        : selection.method === 'gcp_cli'
          ? 'Bash Collector (gcloud CLI)'
          : 'Google Cloud Console UI';
    return (
      <svg viewBox="0 0 920 420" className="w-full h-auto max-w-4xl mx-auto" role="img" aria-label="Google Cloud Platform Architecture">
        <defs><marker id="gcp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-slate-400" /></marker></defs>
        <rect x="20" y="135" width="210" height="145" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="125" y="168" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">Collection Host</text>
        <text x="125" y="190" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[11px]">{collectorLabel}</text>
        <rect x="42" y="210" width="166" height="48" rx="6" className="fill-emerald-50 dark:fill-emerald-950/40 stroke-emerald-300 dark:stroke-emerald-800" strokeWidth="1" />
        <text x="125" y="230" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-medium">cloudasset.viewer + viewer</text>
        <text x="125" y="246" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10px]">ADC / Workload Identity Bearer</text>
        <line x1="230" y1="208" x2="338" y2="208" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#gcp-arrow)" />
        <rect x="342" y="95" width="235" height="225" rx="10" className="fill-white dark:fill-slate-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <text x="459" y="128" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-[13px] font-semibold">GCP Cloud Asset &amp; APIs</text>
        <text x="459" y="148" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px]">*.googleapis.com (HTTPS 443)</text>
        <rect x="364" y="168" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="185" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">Cloud Asset Inventory v1</text>
        <text x="459" y="200" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">Org / Folder / Project Search</text>
        <rect x="364" y="218" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="235" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">Compute Engine aggregatedList</text>
        <text x="459" y="250" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">All Zones in 1 Paginated Call</text>
        <rect x="364" y="268" width="191" height="36" rx="6" className="fill-amber-50 dark:fill-amber-950/30 stroke-amber-200 dark:stroke-amber-800" strokeWidth="1" />
        <text x="459" y="290" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[9.5px] font-medium">X-Goog-User-Project + 64-Bit Strings</text>
        <rect x="660" y="55" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="80" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Compute VMs, GKE &amp; Cloud SQL</text>
        <text x="777" y="99" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">VMs · GKE Master Version · Cloud SQL</text>
        <text x="777" y="116" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Release Schedule &amp; Engine EOL</text>
        <rect x="660" y="167" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="192" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Persistent Disks &amp; GCS</text>
        <text x="777" y="211" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Unattached Disks (users == null)</text>
        <text x="777" y="228" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">GCS Public Access Prevention</text>
        <rect x="660" y="279" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="304" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">VPC, Firewalls &amp; RESERVED IPs</text>
        <text x="777" y="323" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Global VPCs · Subnets · IAM Policies</text>
        <text x="777" y="340" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Unused RESERVED Static External IPs</text>
      </svg>
    );
  };

  const renderFortinetFortiGateSvg = () => {
    const collectorLabel =
      selection.method === 'fortios_rest'
        ? 'Python Collector (FortiOS REST API)'
        : selection.method === 'ssh_cli'
          ? 'Bash / SSH Collector (FortiGate CLI)'
          : 'FortiOS Web GUI Admin';
    const transportLabel =
      selection.method === 'fortios_rest'
        ? 'HTTPS 443 · /api/v2/cmdb & monitor'
        : selection.method === 'ssh_cli'
          ? 'SSH 22 · get system / show firewall'
          : 'HTTPS 443 · FortiGate Web Console';
    return (
      <svg
        viewBox="0 0 920 420"
        className="w-full h-auto max-w-4xl mx-auto"
        role="img"
        aria-label="Fortinet FortiGate Collection Architecture"
      >
        <defs>
          <marker id="fg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-slate-400" />
          </marker>
        </defs>
        <rect x="20" y="135" width="210" height="145" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="125" y="168" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">Collection Host</text>
        <text x="125" y="190" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[11px]">{collectorLabel}</text>
        <rect x="42" y="210" width="166" height="48" rx="6" className="fill-emerald-50 dark:fill-emerald-950/40 stroke-emerald-300 dark:stroke-emerald-800" strokeWidth="1" />
        <text x="125" y="230" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-medium">Read-Only accprofile</text>
        <text x="125" y="246" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10px]">Bearer Token + Global VDOM</text>

        <line x1="230" y1="208" x2="338" y2="208" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#fg-arrow)" />
        <rect x="238" y="176" width="94" height="22" rx="4" className="fill-slate-100 dark:fill-slate-800" />
        <text x="285" y="191" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-medium">Read-Only GET</text>

        <rect x="342" y="95" width="235" height="225" rx="10" className="fill-white dark:fill-slate-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <text x="459" y="128" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-[13px] font-semibold">FortiGate NGFW (FortiOS)</text>
        <text x="459" y="148" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px]">{transportLabel}</text>
        <rect x="364" y="168" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="185" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">CMDB Configuration Engine</text>
        <text x="459" y="200" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">VDOM=root / global · Firewall · NAT</text>
        <rect x="364" y="218" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="235" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">Monitor Runtime Engine</text>
        <text x="459" y="250" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">HA Cluster · IPsec · BGP · SD-WAN</text>
        <rect x="364" y="268" width="191" height="36" rx="6" className="fill-amber-50 dark:fill-amber-950/30 stroke-amber-200 dark:stroke-amber-800" strokeWidth="1" />
        <text x="459" y="290" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[9.5px] font-medium">Trusthost ACL + Multi-VDOM Scope</text>

        <line x1="577" y1="150" x2="655" y2="95" stroke="currentColor" className="text-slate-400" strokeWidth="1.4" markerEnd="url(#fg-arrow)" />
        <line x1="577" y1="208" x2="655" y2="208" stroke="currentColor" className="text-slate-400" strokeWidth="1.4" markerEnd="url(#fg-arrow)" />
        <line x1="577" y1="265" x2="655" y2="320" stroke="currentColor" className="text-slate-400" strokeWidth="1.4" markerEnd="url(#fg-arrow)" />

        <rect x="660" y="55" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="80" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Chassis, HA &amp; VDOMs</text>
        <text x="777" y="99" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">system/status · ha-checksums · license</text>
        <text x="777" y="116" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Hardware CPU/Mem · FortiGuard State</text>

        <rect x="660" y="167" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="192" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Interfaces, Routing &amp; SD-WAN</text>
        <text x="777" y="211" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Physical/VLAN/Aggregate · Static Routes</text>
        <text x="777" y="228" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">BGP Peers · SD-WAN Health Probes</text>

        <rect x="660" y="279" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="304" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Policies, NAT &amp; VPN Tunnels</text>
        <text x="777" y="323" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">firewall/policy · vip · ippool · ipsec</text>
        <text x="777" y="340" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">SSL-VPN Monitor · 100% Baseline Parity</text>
      </svg>
    );
  };

  const renderF5BigIpSvg = () => {
    const collectorLabel =
      selection.method === 'f5_icontrol_rest'
        ? 'Python Collector (iControl REST)'
        : selection.method === 'ssh_cli'
          ? 'Bash / SSH Collector (tmsh CLI)'
          : 'BIG-IP Configuration Utility';
    const transportLabel =
      selection.method === 'f5_icontrol_rest'
        ? 'HTTPS 443 · /mgmt/tm/* & /shared/authn'
        : selection.method === 'ssh_cli'
          ? 'SSH 22 · tmsh show / list one-line'
          : 'HTTPS 443 · Web Management Console';
    return (
      <svg
        viewBox="0 0 920 420"
        className="w-full h-auto max-w-4xl mx-auto"
        role="img"
        aria-label="F5 BIG-IP Collection Architecture"
      >
        <defs>
          <marker id="f5-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-slate-400" />
          </marker>
        </defs>
        <rect x="20" y="135" width="210" height="145" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="125" y="168" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">Collection Host</text>
        <text x="125" y="190" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[11px]">{collectorLabel}</text>
        <rect x="42" y="210" width="166" height="48" rx="6" className="fill-emerald-50 dark:fill-emerald-950/40 stroke-emerald-300 dark:stroke-emerald-800" strokeWidth="1" />
        <text x="125" y="230" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-medium">Auditor Role (Read-Only)</text>
        <text x="125" y="246" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10px]">X-F5-Auth-Token (1200s TTL)</text>

        <line x1="230" y1="208" x2="338" y2="208" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#f5-arrow)" />
        <rect x="238" y="176" width="94" height="22" rx="4" className="fill-slate-100 dark:fill-slate-800" />
        <text x="285" y="191" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-medium">1 Token + GET</text>

        <rect x="342" y="95" width="235" height="225" rx="10" className="fill-white dark:fill-slate-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <text x="459" y="128" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-[13px] font-semibold">F5 BIG-IP (TMOS)</text>
        <text x="459" y="148" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px]">{transportLabel}</text>
        <rect x="364" y="168" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="185" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">icrd / restjavad Gateway</text>
        <text x="459" y="200" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">Config + /stats Endpoints · Partitions</text>
        <rect x="364" y="218" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="235" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">TMM &amp; Sync/Failover Engine</text>
        <text x="459" y="250" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">HA Device Group · Traffic Groups · SNAT</text>
        <rect x="364" y="268" width="191" height="36" rx="6" className="fill-amber-50 dark:fill-amber-950/30 stroke-amber-200 dark:stroke-amber-800" strokeWidth="1" />
        <text x="459" y="290" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[9.5px] font-medium">Resource-Admin / Cert Boundary</text>

        <line x1="577" y1="150" x2="655" y2="95" stroke="currentColor" className="text-slate-400" strokeWidth="1.4" markerEnd="url(#f5-arrow)" />
        <line x1="577" y1="208" x2="655" y2="208" stroke="currentColor" className="text-slate-400" strokeWidth="1.4" markerEnd="url(#f5-arrow)" />
        <line x1="577" y1="265" x2="655" y2="320" stroke="currentColor" className="text-slate-400" strokeWidth="1.4" markerEnd="url(#f5-arrow)" />

        <rect x="660" y="55" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="80" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Platform, HA &amp; Networking</text>
        <text x="777" y="99" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">sys/hardware · cm/device · sync-status</text>
        <text x="777" y="116" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Self IPs · VLANs · Modules · Licenses</text>

        <rect x="660" y="167" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="192" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">LTM Virtuals, Pools &amp; Nodes</text>
        <text x="777" y="211" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">ltm/virtual + expandSubcollections</text>
        <text x="777" y="228" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Pool Members · Availability · Connections</text>

        <rect x="660" y="279" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="304" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">SSL Certs, iRules &amp; GTM/DNS</text>
        <text x="777" y="323" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">sys/file/ssl-cert · client-ssl · ltm/rule</text>
        <text x="777" y="340" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">gtm/wideip · Optional ASM/WAF Policy</text>
      </svg>
    );
  };

  const renderActiveDirectorySvg = () => {
    const collectorLabel =
      selection.method === 'ad_ps'
        ? 'Domain-Joined Windows Collector'
        : selection.method === 'ad_ldap'
          ? 'PowerShell / LDAPS Collector'
          : 'RSAT ADUC / Sites & Services MMC';
    const transportLabel =
      selection.method === 'ad_ps'
        ? 'ADWS TCP 9389 + WinRM/RPC + WMI'
        : selection.method === 'ad_ldap'
          ? 'LDAPS TCP 636 / GC 3269 (Read-Only)'
          : 'MMC Snap-ins (RSAT)';
    return (
      <svg
        viewBox="0 0 920 420"
        className="w-full h-auto max-w-4xl mx-auto"
        role="img"
        aria-label="Microsoft Active Directory AD DS Collection Architecture"
      >
        <defs>
          <marker id="ad-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-slate-400" />
          </marker>
        </defs>
        <rect x="20" y="135" width="210" height="145" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" />
        <text x="125" y="168" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-semibold">Collection Host</text>
        <text x="125" y="190" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[11px]">{collectorLabel}</text>
        <rect x="42" y="210" width="166" height="48" rx="6" className="fill-emerald-50 dark:fill-emerald-950/40 stroke-emerald-300 dark:stroke-emerald-800" strokeWidth="1" />
        <text x="125" y="230" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-medium">Standard Domain User</text>
        <text x="125" y="246" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10px]">Read-Only Directory &amp; GPOs</text>

        <line x1="230" y1="208" x2="338" y2="208" stroke="currentColor" className="text-slate-400" strokeWidth="1.8" markerEnd="url(#ad-arrow)" />
        <rect x="238" y="176" width="94" height="22" rx="4" className="fill-slate-100 dark:fill-slate-800" />
        <text x="285" y="191" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-medium">Read-Only Query</text>

        <rect x="342" y="95" width="235" height="225" rx="10" className="fill-white dark:fill-slate-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <text x="459" y="128" textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-[13px] font-semibold">Active Directory (AD DS)</text>
        <text x="459" y="148" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px]">{transportLabel}</text>
        <rect x="364" y="168" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="185" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">NTDS.dit &amp; Configuration Partition</text>
        <text x="459" y="200" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">Forest · Domains · FSMO · Trusts · Sites</text>
        <rect x="364" y="218" width="191" height="40" rx="6" className="fill-slate-50 dark:fill-slate-800/80 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
        <text x="459" y="235" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10.5px] font-medium">SYSVOL, GPOs &amp; AD DNS</text>
        <text x="459" y="250" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px]">GPO Links · Users · Groups · Computers</text>
        <rect x="364" y="268" width="191" height="36" rx="6" className="fill-amber-50 dark:fill-amber-950/30 stroke-amber-200 dark:stroke-amber-800" strokeWidth="1" />
        <text x="459" y="290" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[9.5px] font-medium">LastLogon (DC Fan-Out) &amp; AD Recycle Bin</text>

        <line x1="577" y1="150" x2="655" y2="95" stroke="currentColor" className="text-slate-400" strokeWidth="1.4" markerEnd="url(#ad-arrow)" />
        <line x1="577" y1="208" x2="655" y2="208" stroke="currentColor" className="text-slate-400" strokeWidth="1.4" markerEnd="url(#ad-arrow)" />
        <line x1="577" y1="265" x2="655" y2="320" stroke="currentColor" className="text-slate-400" strokeWidth="1.4" markerEnd="url(#ad-arrow)" />

        <rect x="660" y="55" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="80" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Forest, Domains &amp; DCs</text>
        <text x="777" y="99" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Get-ADForest · Get-ADDomain · FSMO</text>
        <text x="777" y="116" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Get-ADTrust · Replication &amp; DCs</text>

        <rect x="660" y="167" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="192" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Sites, Subnets, OUs &amp; GPOs</text>
        <text x="777" y="211" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">ADReplicationSite · Subnet · SiteLink</text>
        <text x="777" y="228" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Get-GPO · GPInheritance · DNS Zones</text>

        <rect x="660" y="279" width="235" height="82" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
        <text x="777" y="304" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">Identity Hygiene &amp; Privileges</text>
        <text x="777" y="323" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Users · Computers · Service Accounts</text>
        <text x="777" y="340" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">Privileged Groups · Password Policy</text>
      </svg>
    );
  };

  const renderAristaEosSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textMuted = '#475569';
    return (
      <svg viewBox="0 0 980 560" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
        <rect width="980" height="560" rx="14" fill={bg} />
        <text x="28" y="34" fill={textMain} fontSize="16" fontWeight="700">
          Arista 7000 Series (EOS 4.33 / 4.32) — eAPI JSON-RPC &amp; Sysdb Architecture
        </text>
        <text x="28" y="54" fill={textMuted} fontSize="12">
          Read-Only Telemetry: Collector -&gt; Management1 (vrf MGMT :443 /command-api OR :22 | json) -&gt; Sysdb State Engine
        </text>
        <rect x="24" y="72" width="932" height="118" rx="10" fill={laneTopBg} stroke="#c7d2fe" />
        <text x="40" y="94" fill="#3730a3" fontSize="12" fontWeight="700">CONTROL PLANE — SYSDB &amp; COLLECTION TRANSPORT</text>
        <rect x="44" y="106" width="276" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="128" fill={textMain} fontSize="13" fontWeight="700">collect_arista_eapi.py / ssh</text>
        <text x="58" y="146" fill={textMuted} fontSize="11">POST /command-api (runCmds json)</text>
        <text x="58" y="162" fill="#4338ca" fontSize="11">Role: network-operator (RO)</text>
        <rect x="348" y="106" width="284" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="362" y="128" fill={textMain} fontSize="13" fontWeight="700">Sysdb State Database</text>
        <text x="362" y="146" fill={textMuted} fontSize="11">Real-Time EOS State Engine</text>
        <text x="362" y="162" fill="#0369a1" fontSize="11">Management1 (vrf MGMT)</text>
        <rect x="660" y="106" width="276" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="674" y="128" fill={textMain} fontSize="13" fontWeight="700">Chassis Hardware &amp; FRUs</text>
        <text x="674" y="146" fill={textMuted} fontSize="11">7050X / 7500R3 / 720XP / vEOS</text>
        <text x="674" y="162" fill="#0f766e" fontSize="11">PSUs • Fans • Thermal Sensors</text>
        <rect x="24" y="206" width="932" height="156" rx="10" fill={laneMidBg} stroke={borderColor} />
        <text x="40" y="228" fill="#1e293b" fontSize="12" fontWeight="700">L2 / HA / EVPN-VXLAN FABRIC LAYER</text>
        <rect x="44" y="242" width="276" height="102" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="264" fill={textMain} fontSize="12" fontWeight="700">MLAG Active-Active HA</text>
        <text x="58" y="284" fill={textMuted} fontSize="11">Vlan4094 Peer-Link / ConfigSanity</text>
        <text x="58" y="302" fill={textMuted} fontSize="11">LACP Port-Channels</text>
        <rect x="348" y="242" width="284" height="102" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="362" y="264" fill={textMain} fontSize="12" fontWeight="700">VLANs &amp; EVPN-VXLAN</text>
        <text x="362" y="284" fill={textMuted} fontSize="11">Dictionary Keyed Maps (vlans.json)</text>
        <text x="362" y="302" fill={textMuted} fontSize="11">Vxlan1 Loopback1 VNI Map</text>
        <rect x="660" y="242" width="276" height="102" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="674" y="264" fill={textMain} fontSize="12" fontWeight="700">L3 VRFs &amp; BGP (vrf all)</text>
        <text x="674" y="284" fill={textMuted} fontSize="11">Tenant VRFs + MGMT VRF</text>
        <text x="674" y="302" fill={textMuted} fontSize="11">LLDP Physical Topology</text>
        <rect x="24" y="378" width="932" height="154" rx="10" fill={laneBotBg} stroke="#a5f3fc" />
        <text x="40" y="400" fill="#155e75" fontSize="12" fontWeight="700">PHYSICAL PORTS, OPTICS DOM &amp; 9 BASELINE SHEETS</text>
        <rect x="44" y="416" width="430" height="96" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="438" fill={textMain} fontSize="12" fontWeight="700">Ethernet Ports &amp; SFP28/QSFP28 DOM</text>
        <text x="58" y="458" fill={textMuted} fontSize="11">bandwidth (bps / 10^9 = Gbps) • FCS / CRC Errors</text>
        <text x="58" y="476" fill={textMuted} fontSize="11">Tx / Rx Optical Power (dBm) &amp; Transceiver Serials</text>
        <rect x="496" y="416" width="440" height="96" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="510" y="438" fill={textMain} fontSize="12" fontWeight="700">9 Baseline Workbook Tabs + Manifest</text>
        <text x="510" y="458" fill={textMuted} fontSize="11">Switch Summary • Hardware • Interfaces • DOM • VLANs</text>
        <text x="510" y="476" fill="#0369a1" fontSize="11">MLAG • LLDP • L3 VRFs • External Master EOSL/CVE DB</text>
      </svg>
    );
  };

  const renderHpeArubaCxSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textMuted = '#475569';
    return (
      <svg viewBox="0 0 980 560" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
        <rect width="980" height="560" rx="14" fill={bg} />
        <text x="28" y="34" fill={textMain} fontSize="16" fontWeight="700">
          HPE Aruba CX (AOS-CX 10.14 / 10.13) — OVSDB REST API (/rest/v10.09) Architecture
        </text>
        <text x="28" y="54" fill={textMuted} fontSize="12">
          CookieJar Auth (group auditors) -&gt; ?depth=2 OVSDB Tables -&gt; Mandatory POST /logout in finally:
        </text>
        <rect x="24" y="72" width="932" height="118" rx="10" fill={laneTopBg} stroke="#c7d2fe" />
        <text x="40" y="94" fill="#3730a3" fontSize="12" fontWeight="700">CONTROL PLANE — OVSDB STATE DATABASE &amp; SESSION GATE</text>
        <rect x="44" y="106" width="276" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="128" fill={textMain} fontSize="13" fontWeight="700">collect_aoscx_api.py (Stdlib)</text>
        <text x="58" y="146" fill={textMuted} fontSize="11">CookieJar + ?depth=2 Expansion</text>
        <text x="58" y="162" fill="#4338ca" fontSize="11">POST /logout in finally:</text>
        <rect x="348" y="106" width="284" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="362" y="128" fill={textMain} fontSize="13" fontWeight="700">OVSDB Single Source of Truth</text>
        <text x="362" y="146" fill={textMuted} fontSize="11">System • Subsystem • Interface • VLAN</text>
        <text x="362" y="162" fill="#0369a1" fontSize="11">Group: auditors (Read-Only)</text>
        <rect x="660" y="106" width="276" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="674" y="128" fill={textMain} fontSize="13" fontWeight="700">Subsystems &amp; BOM SKUs</text>
        <text x="674" y="146" fill={textMuted} fontSize="11">Chassis / Modules / Line Cards</text>
        <text x="674" y="162" fill="#0f766e" fontSize="11">serial_number + part_number</text>
        <rect x="24" y="206" width="932" height="156" rx="10" fill={laneMidBg} stroke={borderColor} />
        <text x="40" y="228" fill="#1e293b" fontSize="12" fontWeight="700">L2 / HA / ROUTING LAYER</text>
        <rect x="44" y="242" width="276" height="102" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="264" fill={textMain} fontSize="12" fontWeight="700">HA: VSX Core / VSF Stack</text>
        <text x="58" y="284" fill={textMuted} fontSize="11">CX 8xxx/9xxx VSX (404 on VSF)</text>
        <text x="58" y="302" fill={textMuted} fontSize="11">CX 6200/6300 VSF Stacks</text>
        <rect x="348" y="242" width="284" height="102" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="362" y="264" fill={textMain} fontSize="12" fontWeight="700">VLANs, STP &amp; LACP LAGs</text>
        <text x="362" y="284" fill={textMuted} fontSize="11">ID-Keyed JSON Maps (vlans.json)</text>
        <text x="362" y="302" fill={textMuted} fontSize="11">Port Encode: 1/1/1 -&gt; 1%2F1%2F1</text>
        <rect x="660" y="242" width="276" height="102" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="674" y="264" fill={textMain} fontSize="12" fontWeight="700">L3 VRFs, BGP, OSPF &amp; LLDP</text>
        <text x="674" y="284" fill={textMuted} fontSize="11">default / mgmt / Tenant VRFs</text>
        <text x="674" y="302" fill={textMuted} fontSize="11">Neighbor Chassis &amp; Port Map</text>
        <rect x="24" y="378" width="932" height="154" rx="10" fill={laneBotBg} stroke="#a5f3fc" />
        <text x="40" y="400" fill="#155e75" fontSize="12" fontWeight="700">PHYSICAL PORTS, POE POWER &amp; 8 BASELINE SHEETS</text>
        <rect x="44" y="416" width="430" height="96" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="438" fill={textMain} fontSize="12" fontWeight="700">1/1/1..N Front-Panel Ports &amp; PoE+ (mW)</text>
        <text x="58" y="458" fill={textMuted} fontSize="11">link_speed (bps / 10^9 = Gbps) • rx_crc_err Counters</text>
        <text x="58" y="476" fill={textMuted} fontSize="11">PoE power_drawn (mW / 1000 = Watts) on Campus CX</text>
        <rect x="496" y="416" width="440" height="96" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="510" y="438" fill={textMain} fontSize="12" fontWeight="700">8 Baseline Workbook Tabs + Manifest</text>
        <text x="510" y="458" fill={textMuted} fontSize="11">Switch Summary • Hardware • Interfaces • VLANs</text>
        <text x="510" y="476" fill="#0369a1" fontSize="11">HA (VSX/VSF) • LLDP • VRFs • External Master PSIRT/EOSL</text>
      </svg>
    );
  };

  const renderPaloAltoPanOsSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textMuted = '#475569';
    return (
      <svg viewBox="0 0 980 560" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
        <rect width="980" height="560" rx="14" fill={bg} />
        <text x="28" y="34" fill={textMain} fontSize="16" fontWeight="700">
          Palo Alto Networks NGFW (PAN-OS 11.2 / 11.1 / 10.2) — Hybrid XML + REST Architecture
        </text>
        <text x="28" y="54" fill={textMuted} fontSize="12">
          Header X-PAN-KEY ONLY -&gt; mgmtd Plane: XML API (/api/?type=op) + Auto-Versioned REST (/restapi/v{'{VER}'})
        </text>
        <rect x="24" y="72" width="932" height="118" rx="10" fill={laneTopBg} stroke="#c7d2fe" />
        <text x="40" y="94" fill="#3730a3" fontSize="12" fontWeight="700">MANAGEMENT CONTROL PLANE (HTTPS TCP 443 · X-PAN-KEY)</text>
        <rect x="44" y="106" width="276" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="128" fill={textMain} fontSize="13" fontWeight="700">collect_panos_api.py</text>
        <text x="58" y="146" fill={textMuted} fontSize="11">Reads sw-version -&gt; sets {'{VER}'}</text>
        <text x="58" y="162" fill="#4338ca" fontSize="11">Role: CollectorRO (XML + REST RO)</text>
        <rect x="348" y="106" width="284" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="362" y="128" fill={textMain} fontSize="13" fontWeight="700">XML Operational API (/api/)</text>
        <text x="362" y="146" fill={textMuted} fontSize="11">Serial, PAN-OS Ver, Licenses, HA</text>
        <text x="362" y="162" fill="#0369a1" fontSize="11">Sessions, Routes &amp; Effective Policy</text>
        <rect x="660" y="106" width="276" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="674" y="128" fill={textMain} fontSize="13" fontWeight="700">REST Config API (/restapi/)</text>
        <text x="674" y="146" fill={textMuted} fontSize="11">JSON Zones, Local Rules, NAT</text>
        <text x="674" y="162" fill="#0f766e" fontSize="11">Address Objects (per vsys)</text>
        <rect x="24" y="206" width="932" height="156" rx="10" fill={laneMidBg} stroke={borderColor} />
        <text x="40" y="228" fill="#1e293b" fontSize="12" fontWeight="700">VIRTUAL SYSTEMS (vsys1), HA PAIR &amp; POLICY ENGINE</text>
        <rect x="44" y="242" width="276" height="102" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="264" fill={textMain} fontSize="12" fontWeight="700">Panorama Effective Policy</text>
        <text x="58" y="284" fill={textMuted} fontSize="11">security_rules_effective.xml</text>
        <text x="58" y="302" fill={textMuted} fontSize="11">Captures Local + Pre/Post Push</text>
        <rect x="348" y="242" width="284" height="102" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="362" y="264" fill={textMain} fontSize="12" fontWeight="700">Security Zones &amp; NAT Rules</text>
        <text x="362" y="284" fill={textMuted} fontSize="11">Trust / Untrust / DMZ / Corp</text>
        <text x="362" y="302" fill={textMuted} fontSize="11">Virtual Routers &amp; IPsec Tunnels</text>
        <rect x="660" y="242" width="276" height="102" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="674" y="264" fill={textMain} fontSize="12" fontWeight="700">HA1/HA2 Failover &amp; Sync</text>
        <text x="674" y="284" fill={textMuted} fontSize="11">Active/Passive · running-sync</text>
        <text x="674" y="302" fill={textMuted} fontSize="11">GlobalProtect &amp; Threat Licenses</text>
        <rect x="24" y="378" width="932" height="154" rx="10" fill={laneBotBg} stroke="#a5f3fc" />
        <text x="40" y="400" fill="#155e75" fontSize="12" fontWeight="700">DATA PLANE ASICS &amp; 7 BASELINE SHEETS</text>
        <rect x="44" y="416" width="430" height="96" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="438" fill={textMain} fontSize="12" fontWeight="700">Dedicated SP3 Data Plane + Session Table</text>
        <text x="58" y="458" fill={textMuted} fontSize="11">num-active vs num-max Sessions • Throughput Kbps (/ 1000 = Mbps)</text>
        <text x="58" y="476" fill={textMuted} fontSize="11">ethernet1/1..N, ae1, tunnel.1 (Virtual Interfaces)</text>
        <rect x="496" y="416" width="440" height="96" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="510" y="438" fill={textMain} fontSize="12" fontWeight="700">7 Baseline Workbook Tabs + Manifest</text>
        <text x="510" y="458" fill={textMuted} fontSize="11">Firewall Summary • HA • Interfaces &amp; Zones • Security/NAT</text>
        <text x="510" y="476" fill="#0369a1" fontSize="11">Routing &amp; VPN • Hardware &amp; Licenses • External PAN-SA EOL</text>
      </svg>
    );
  };

  const renderCiscoCatalystSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textMuted = '#475569';
    return (
      <svg viewBox="0 0 980 560" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
        <rect width="980" height="560" rx="14" fill={bg} />
        <text x="28" y="34" fill={textMain} fontSize="16" fontWeight="700">
          Cisco Catalyst 9000 Series (IOS-XE 17.x) — YANG RESTCONF &amp; SSH Parser View Architecture
        </text>
        <text x="28" y="54" fill={textMuted} fontSize="12">
          Read-Only Telemetry Flow: Collector Jump Host -&gt; HTTPS 443 /restconf/data (Accept: application/yang-data+json) OR SSH CLI Fallback
        </text>

        <rect x="24" y="72" width="932" height="118" rx="10" fill={laneTopBg} stroke="#c7d2fe" />
        <text x="40" y="94" fill="#3730a3" fontSize="12" fontWeight="700">TIER 1 — COLLECTOR &amp; TRANSPORT (:443 RESTCONF / :22 SSH)</text>
        <rect x="44" y="106" width="260" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="128" fill={textMain} fontSize="13" fontWeight="700">Offline Jump Host Collector</text>
        <text x="58" y="146" fill={textMuted} fontSize="11">collect_catalyst_restconf.py (Stdlib)</text>
        <text x="58" y="162" fill="#4338ca" fontSize="11">Mandatory Header: application/yang-data+json</text>

        <rect x="350" y="106" width="280" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="364" y="128" fill={textMain} fontSize="13" fontWeight="700">IOS-XE RESTCONF (/restconf/data)</text>
        <text x="364" y="146" fill={textMuted} fontSize="11">HTTPS TCP 443 • HTTP Basic Auth</text>
        <text x="364" y="162" fill="#0369a1" fontSize="11">Privilege 15 or Custom NACM Rules</text>

        <rect x="676" y="106" width="260" height="68" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="690" y="128" fill={textMain} fontSize="13" fontWeight="700">SSH CLI Fallback (TCP 22)</text>
        <text x="690" y="146" fill={textMuted} fontSize="11">collect_catalyst_ssh.sh • terminal length 0</text>
        <text x="690" y="162" fill="#0f766e" fontSize="11">Least-Privilege CLI Parser View</text>

        <rect x="24" y="206" width="932" height="170" rx="10" fill={laneMidBg} stroke={borderColor} />
        <text x="40" y="228" fill="#1e293b" fontSize="12" fontWeight="700">TIER 2 — CATALYST 9000 SWITCH / STACKWISE CHASSIS (IOS-XE YANG MODULES)</text>
        <rect x="44" y="242" width="212" height="114" rx="8" fill={cardBg} stroke="#93c5fd" />
        <text x="58" y="264" fill={textMain} fontSize="12" fontWeight="700">Hardware &amp; StackWise</text>
        <text x="58" y="282" fill={textMuted} fontSize="11">device-hardware-oper</text>
        <text x="58" y="298" fill={textMuted} fontSize="11">stack-mgr-oper (Switch 1..N)</text>
        <text x="58" y="314" fill={textMuted} fontSize="11">environment-oper + memory</text>
        <text x="58" y="332" fill="#0369a1" fontSize="11">Per-member Stack Serials</text>

        <rect x="272" y="242" width="212" height="114" rx="8" fill={cardBg} stroke="#93c5fd" />
        <text x="286" y="264" fill={textMain} fontSize="12" fontWeight="700">Interfaces, DOM &amp; PoE</text>
        <text x="286" y="282" fill={textMuted} fontSize="11">interfaces-oper (decimal bps)</text>
        <text x="286" y="298" fill={textMuted} fontSize="11">transceiver-oper-data (dBm)</text>
        <text x="286" y="314" fill={textMuted} fontSize="11">poe-oper-data (802.3bt/at/af)</text>
        <text x="286" y="332" fill="#0369a1" fontSize="11">Speed = bps / 1,000,000,000</text>

        <rect x="500" y="242" width="212" height="114" rx="8" fill={cardBg} stroke="#93c5fd" />
        <text x="514" y="264" fill={textMain} fontSize="12" fontWeight="700">L2 VLANs &amp; Discovery</text>
        <text x="514" y="282" fill={textMuted} fontSize="11">vlan-oper:vlans (active L2)</text>
        <text x="514" y="298" fill={textMuted} fontSize="11">Port-channel EtherChannels</text>
        <text x="514" y="314" fill={textMuted} fontSize="11">cdp-oper + lldp-oper</text>
        <text x="514" y="332" fill="#0369a1" fontSize="11">AP / Phone / Trunk Mapping</text>

        <rect x="728" y="242" width="208" height="114" rx="8" fill={cardBg} stroke="#93c5fd" />
        <text x="742" y="264" fill={textMain} fontSize="12" fontWeight="700">L3 VRFs &amp; Licensing</text>
        <text x="742" y="282" fill={textMuted} fontSize="11">native:native/hostname</text>
        <text x="742" y="298" fill={textMuted} fontSize="11">native:native/vrf Definitions</text>
        <text x="742" y="314" fill={textMuted} fontSize="11">smart-license-oper-data</text>
        <text x="742" y="332" fill="#0369a1" fontSize="11">DNA / Network Essentials/Adv</text>

        <rect x="24" y="392" width="932" height="142" rx="10" fill={laneBotBg} stroke="#a5f3fc" />
        <text x="40" y="414" fill="#155e75" fontSize="12" fontWeight="700">TIER 3 — OFFLINE OUTPUT ARTIFACTS &amp; 7 REPORT SHEETS</text>
        <rect x="44" y="428" width="430" height="90" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="58" y="450" fill={textMain} fontSize="12" fontWeight="700">Encrypted / Zipped Raw Telemetry Bundle</text>
        <text x="58" y="468" fill={textMuted} fontSize="11">14 YANG RESTCONF JSON payloads + collection_manifest.json</text>
        <text x="58" y="484" fill={textMuted} fontSize="11">Edge case handled cleanly: error_404_restconf_disabled.json (404)</text>
        <text x="58" y="502" fill="#0f766e" fontSize="11">Synthetic Test Target: 192.0.2.252 (RFC 5737)</text>

        <rect x="496" y="428" width="440" height="90" rx="8" fill={cardBg} stroke={borderColor} />
        <text x="510" y="450" fill={textMain} fontSize="12" fontWeight="700">7 Baseline Workbook Sheets + Lifecycle Join</text>
        <text x="510" y="468" fill={textMuted} fontSize="11">Switch Summary • Hardware &amp; Stack • Interfaces, Errors &amp; PoE</text>
        <text x="510" y="484" fill={textMuted} fontSize="11">VLANs &amp; L2 Topology • Neighbors (CDP/LLDP) • L3 Routing &amp; VRFs</text>
        <text x="510" y="502" fill="#0369a1" fontSize="11">Vulnerabilities &amp; EOL (External Catalyst / IOS-XE PSIRT DB)</text>
      </svg>
    );
  };

  const renderCiscoNexusSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Cisco Nexus 9000 NX-OS 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="nx-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Cisco Nexus 9000 Series ({view.tier.shortName ?? view.tier.name}) — NX-API JSON-RPC / SSH Control Plane vs. L2/L3 &amp; vPC Data Plane
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          NX-API /ins (:443 JSON-RPC · network-operator) or SSH | json · Strict vrf all Scoping · JSON-RPC -32602 Feature Guard · RFC 5737: 192.0.2.160
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — OUT-OF-BAND MANAGEMENT (vrf management -&gt; mgmt0 · NX-API /ins &amp; SSH CLI)
        </text>

        <rect x="36" y="98" width="235" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python NX-API / Bash SSH</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_nexus_nxapi.py (/ins)</text>
        <text x="50" y="172" fill={textSub} fontSize="10">collect_nexus_ssh.sh (| json)</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Role: network-operator (RO)</text>

        <line x1="271" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#nx-arrow-indigo)" />
        <text x="318" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS 443 / SSH 22</text>
        <text x="318" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">POST /ins / CLI</text>

        <rect x="373" y="96" width="831" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="390" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">CISCO NEXUS 9000 SWITCH (NX9K-LEAF-01 · {view.version.shortLabel} · 192.0.2.160)</text>
        <text x="390" y="135" fill={textMain} fontSize="13" fontWeight="700">Supervisor Control Plane (Always append &quot;vrf all&quot; to IP/Route commands!)</text>

        <rect x="390" y="146" width="256" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="400" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Identity &amp; Features</text>
        <text x="400" y="180" fill={textSub} fontSize="9.5">version.json · features.json</text>
        <text x="400" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">licenses.json · PSIRT EOL</text>

        <rect x="658" y="146" width="260" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="668" y="164" fill={textMain} fontSize="10.5" fontWeight="700">L3 Routing &amp; VRFs</text>
        <text x="668" y="180" fill={textSub} fontSize="9.5">ip_interfaces.json (vrf all)</text>
        <text x="668" y="194" fill={textSub} fontSize="9.5">vrf_list.json · Route Summary</text>

        <rect x="930" y="146" width="258" height="60" rx="6" fill="#fffbeb" stroke="#fde68a" />
        <text x="940" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Disabled Feature -32602</text>
        <text x="940" y="180" fill={textSub} fontSize="9.5">vpc_not_configured.json</text>
        <text x="940" y="194" fill={accentAmber} fontSize="9.5" fontWeight="600">Graceful Optional Handling</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="172" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — L2 VLANs, PORT-CHANNELS, vPC PEER-LINKS &amp; LLDP / CDP TOPOLOGY
        </text>

        <rect x="36" y="284" width="380" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="50" y="305" fill={accentIndigo} fontSize="10.5" fontWeight="700">VLANs &amp; L2 TOPOLOGY (vlans.json)</text>
        <text x="50" y="325" fill={textMain} fontSize="11.5" fontWeight="700">show vlan brief (1-4094)</text>
        <text x="50" y="344" fill={textSub} fontSize="10">vlanshowbr-vlanid · vlanshowbr-vlanname</text>
        <text x="50" y="362" fill={textSub} fontSize="10">Member trunk / access Ethernet &amp; Po interfaces</text>
        <text x="50" y="380" fill={accentIndigo} fontSize="10" fontWeight="600">Feeds: VLANs &amp; L2 Topology</text>

        <rect x="436" y="284" width="370" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="450" y="305" fill={accentEmerald} fontSize="10.5" fontWeight="700">PORT-CHANNELS &amp; vPC DOMAIN</text>
        <text x="450" y="325" fill={textMain} fontSize="11.5" fontWeight="700">port_channels.json · vpc.json</text>
        <text x="450" y="344" fill={textSub} fontSize="10">LACP Port-Channels (Po10) &amp; Member Ports</text>
        <text x="450" y="362" fill={textSub} fontSize="10">vPC Peer-Link State &amp; Consistency Status</text>
        <text x="450" y="380" fill={accentEmerald} fontSize="10" fontWeight="600">Critical Dual-Switch HA Verification</text>

        <rect x="826" y="284" width="378" height="118" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="840" y="305" fill={textSub} fontSize="10.5" fontWeight="700">NEIGHBORS (LLDP &amp; CDP)</text>
        <text x="840" y="325" fill={textMain} fontSize="11.5" fontWeight="700">lldp_neighbors.json · cdp_neighbors.json</text>
        <text x="840" y="344" fill={textSub} fontSize="10">Spine Uplinks (100G) &amp; ESXi / Bare-Metal Hosts</text>
        <text x="840" y="362" fill={textSub} fontSize="10">Local Port &lt;-&gt; Neighbor Port + Management IP</text>
        <text x="840" y="380" fill={textSub} fontSize="9.5">Feeds: Neighbors (LLDP / CDP)</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="436" width="1200" height="164" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="456" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — ETHERNET INTERFACES, SFP28/QSFP28 OPTICS (DOM) &amp; CHASSIS FRUs
        </text>

        <rect x="36" y="472" width="380" height="112" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.4" />
        <text x="50" y="493" fill={accentCyan} fontSize="10.5" fontWeight="700">INTERFACES &amp; CRC COUNTERS</text>
        <text x="50" y="514" fill={textMain} fontSize="11.5" fontWeight="700">interface_status.json · interfaces.json</text>
        <text x="50" y="534" fill={textSub} fontSize="10">eth_bw in Kbps (÷ 10^6 = Gbps) + eth_crc</text>
        <text x="50" y="554" fill={textSub} fontSize="10">Single ROW_interface {} normalized to []</text>

        <rect x="436" y="472" width="380" height="112" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.4" />
        <text x="450" y="493" fill={accentIndigo} fontSize="10.5" fontWeight="700">SFP28 / QSFP28 OPTICS (DOM)</text>
        <text x="450" y="514" fill={textMain} fontSize="11.5" fontWeight="700">transceivers.json (tx_pwr / rx_pwr dBm)</text>
        <text x="450" y="534" fill={textSub} fontSize="10">Cisco / 3rd-party optic PIDs &amp; lane DOM light</text>
        <text x="450" y="554" fill={textSub} fontSize="10">Negative dBm values (-2.45 dBm) are healthy</text>

        <rect x="836" y="472" width="368" height="112" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.4" />
        <text x="850" y="493" fill={accentEmerald} fontSize="10.5" fontWeight="700">CHASSIS FRUs &amp; ENVIRONMENT</text>
        <text x="850" y="514" fill={textMain} fontSize="11.5" fontWeight="700">inventory.json · modules.json · environment.json</text>
        <text x="850" y="534" fill={textSub} fontSize="10">Supervisors, Line Cards, PSUs, Fans &amp; Temps</text>
        <text x="850" y="554" fill={accentEmerald} fontSize="10" fontWeight="600">Feeds: Hardware &amp; FRUs</text>
      </svg>
    );
  };

  const renderCiscoMdsSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Cisco MDS 9000 SAN Switch 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="mds-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Cisco MDS 9000 Series ({view.tier.shortName ?? view.tier.name}) — NX-API JSON-RPC / SSH Control Plane vs. FC SAN Switching
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          NX-API /ins (:443 JSON-RPC · network-operator) or SSH CLI (terminal length 0 + | json) · WWPN Lowercase Colon Normalization · RFC 5737: 192.0.2.170
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — OUT-OF-BAND MANAGEMENT (vrf management -&gt; mgmt0 · NX-API /ins &amp; SSH CLI)
        </text>

        <rect x="36" y="98" width="235" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python NX-API / Bash SSH</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_mds_nxapi.py (/ins)</text>
        <text x="50" y="172" fill={textSub} fontSize="10">collect_mds_ssh.sh (| json)</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Role: network-operator (RO)</text>

        <line x1="271" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#mds-arrow-indigo)" />
        <text x="318" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS 443 / SSH 22</text>
        <text x="318" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">Basic Auth / CLI</text>

        <rect x="373" y="96" width="831" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="390" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">CISCO MDS 9000 SAN SWITCH (MDS9148T-FAB-A · {view.version.shortLabel} · 192.0.2.170)</text>
        <text x="390" y="135" fill={textMain} fontSize="13" fontWeight="700">Supervisor &amp; Fabric Control Plane (feature nxapi off by default -&gt; SSH Fallback)</text>

        <rect x="390" y="146" width="256" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="400" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Switch &amp; Licenses</text>
        <text x="400" y="180" fill={textSub} fontSize="9.5">version.json · licenses.json</text>
        <text x="400" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">chassis_id + proc_board_id</text>

        <rect x="658" y="146" width="260" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="668" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Chassis Hardware &amp; Env</text>
        <text x="668" y="180" fill={textSub} fontSize="9.5">inventory.json · modules.json</text>
        <text x="668" y="194" fill={textSub} fontSize="9.5">environment.json (PSUs/Fans/C)</text>

        <rect x="930" y="146" width="258" height="60" rx="6" fill="#fffbeb" stroke="#fde68a" />
        <text x="940" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Row Array vs Object</text>
        <text x="940" y="180" fill={textSub} fontSize="9.5">1 item = {} | 2+ items = []</text>
        <text x="940" y="194" fill={accentAmber} fontSize="9.5" fontWeight="600">Normalize ROW_* lists!</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="172" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — LOGICAL SAN FABRIC: VSANs, FCDOMAIN, FCNS &amp; ACTIVE ZONESETS
        </text>

        <rect x="36" y="284" width="380" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="50" y="305" fill={accentIndigo} fontSize="10.5" fontWeight="700">VSANs &amp; FABRIC DOMAINS</text>
        <text x="50" y="325" fill={textMain} fontSize="11.5" fontWeight="700">vsans.json · vsan_membership.json</text>
        <text x="50" y="344" fill={textSub} fontSize="10">fcdomain.json (Domain IDs &amp; Principal Switch WWN)</text>
        <text x="50" y="362" fill={textSub} fontSize="10">Isolates Fabric A / Fabric B virtual SAN topologies</text>
        <text x="50" y="380" fill={accentIndigo} fontSize="10" fontWeight="600">Feeds: VSANs &amp; Fabric Domains</text>

        <rect x="436" y="284" width="370" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="450" y="305" fill={accentEmerald} fontSize="10.5" fontWeight="700">ACTIVE ZONESETS &amp; ALIASES</text>
        <text x="450" y="325" fill={textMain} fontSize="11.5" fontWeight="700">zoneset_active.json · device_alias.json</text>
        <text x="450" y="344" fill={textSub} fontSize="10">Strictly active zoneset (ignores inactive/stale sets)</text>
        <text x="450" y="362" fill={textSub} fontSize="10">device-alias (fabric-wide) vs fcalias (VSAN-scoped)</text>
        <text x="450" y="380" fill={accentEmerald} fontSize="10" fontWeight="600">Cross-joined to flag Stale/Dead Zones</text>

        <rect x="826" y="284" width="378" height="118" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="840" y="305" fill={textSub} fontSize="10.5" fontWeight="700">FLOGI &amp; NAME SERVER (FCNS)</text>
        <text x="840" y="325" fill={textMain} fontSize="11.5" fontWeight="700">flogi_database.json · fcns_database.json</text>
        <text x="840" y="344" fill={textSub} fontSize="10">Logged-in Host HBA &amp; Storage Array pwwn / fcid</text>
        <text x="840" y="362" fill={textSub} fontSize="10">fc4_type: scsi-fcp vs nvme (NVMe/FC)</text>
        <text x="840" y="380" fill={accentAmber} fontSize="10" fontWeight="600">Normalize WWPNs to lowercase aa:bb:...</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="436" width="1200" height="164" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="456" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — PHYSICAL FC PORTS (fc1/1..N), SFP DOM OPTICS, BB-CREDITS &amp; ISL PORT-CHANNELS
        </text>

        <rect x="36" y="472" width="380" height="112" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.4" />
        <text x="50" y="493" fill={accentCyan} fontSize="10.5" fontWeight="700">FC PORTS &amp; SLOW-DRAIN COUNTERS</text>
        <text x="50" y="514" fill={textMain} fontSize="11.5" fontWeight="700">fc_interface_brief.json · fc_interfaces.json</text>
        <text x="50" y="534" fill={textSub} fontSize="10">16G/32G/64G F/E/TE Ports + crc_errors</text>
        <text x="50" y="554" fill={accentAmber} fontSize="10" fontWeight="600">tx_wait (BB-Credit Zero) -&gt; Slow-Drain</text>

        <rect x="436" y="472" width="380" height="112" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.4" />
        <text x="450" y="493" fill={accentIndigo} fontSize="10.5" fontWeight="700">SFP28 / SFP56 OPTICAL HEALTH (DOM)</text>
        <text x="450" y="514" fill={textMain} fontSize="11.5" fontWeight="700">transceivers.json (tx_pwr / rx_pwr dBm)</text>
        <text x="450" y="534" fill={textSub} fontSize="10">Vendor PID · Serial · Temperature (C) · Wavelength</text>
        <text x="450" y="554" fill={textSub} fontSize="10">Negative dBm values (e.g. -1.85) are normal</text>

        <rect x="836" y="472" width="368" height="112" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.4" />
        <text x="850" y="493" fill={accentEmerald} fontSize="10.5" fontWeight="700">PORT-CHANNELS &amp; ISL TRUNKS</text>
        <text x="850" y="514" fill={textMain} fontSize="11.5" fontWeight="700">port_channels.json</text>
        <text x="850" y="534" fill={textSub} fontSize="10">Inter-Switch Link bundles (port-channel1)</text>
        <text x="850" y="554" fill={textSub} fontSize="10">Trunking VSANs across Fabric A / B peers</text>
      </svg>
    );
  };

  const renderIbmAixSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="IBM AIX and PowerVM 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="aix-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          IBM AIX &amp; PowerVM ({view.tier.shortName ?? view.tier.name}) — ODM Control Plane vs. LVM &amp; Dual VIOS / SAN MPIO
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          POSIX /usr/bin/ksh over SSH TCP 22 (Zero GNU flags!) · Dedicated Non-Root User collector_ro · RFC 5737: 192.0.2.60
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — SSH CONTROL PLANE (POSIX sh / ksh · ODM REGISTRY · POWERVM LPAR TELEMETRY)
        </text>

        <rect x="36" y="98" width="235" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Bash SSH Wrapper -&gt; ksh</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_aix_ssh.sh (--test)</text>
        <text x="50" y="172" fill={textSub} fontSize="10">Pure POSIX sh/ksh on Target</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Non-Root collector_ro (+opt sudo)</text>

        <line x1="271" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#aix-arrow-indigo)" />
        <text x="318" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">SSH TCP 22</text>
        <text x="318" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">/usr/bin/ksh -c</text>

        <rect x="373" y="96" width="831" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="390" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">IBM AIX LPAR (AIX-ERP-01 · {view.version.label} · 192.0.2.60)</text>
        <text x="390" y="135" fill={textMain} fontSize="13" fontWeight="700">Power Frame Model: IBM,9080-M9S (Deduplicate LPARs by Machine Serial Number!)</text>

        <rect x="390" y="146" width="256" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="400" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Identity &amp; PowerVM</text>
        <text x="400" y="180" fill={textSub} fontSize="9.5">oslevel.txt · prtconf.txt · lparstat.txt</text>
        <text x="400" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">Entitled Cap (4.0) != SMT-8 (64)</text>

        <rect x="658" y="146" width="260" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="668" y="164" fill={textMain} fontSize="10.5" fontWeight="700">ODM &amp; Software Patches</text>
        <text x="668" y="180" fill={textSub} fontSize="9.5">lsdev_hw.txt · lslpp_software.txt</text>
        <text x="668" y="194" fill={textSub} fontSize="9.5">emgr -l eFixes + uptime_boot.txt</text>

        <rect x="930" y="146" width="258" height="60" rx="6" fill="#fffbeb" stroke="#fde68a" />
        <text x="940" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Services, Users &amp; EOS</text>
        <text x="940" y="180" fill={textSub} fontSize="9.5">lssrc_services.txt · lsuser_all.txt</text>
        <text x="940" y="194" fill={accentAmber} fontSize="9.5" fontWeight="600">7100-* AIX 7.1 EOS (Apr 2023)</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="172" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — AIX LVM VOLUME GROUPS &amp; NETWORKING (NEVER DOUBLE-COUNT LVM LAYERS OR MISS HEX NETMASKS!)
        </text>

        <rect x="36" y="284" width="570" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="50" y="305" fill={accentIndigo} fontSize="10.5" fontWeight="700">LOGICAL VOLUME MANAGER (lspv -&gt; lsvg -&gt; df -k)</text>
        <text x="50" y="325" fill={textMain} fontSize="11.5" fontWeight="700">lspv.txt · lsvg_detail.txt · df_k.txt (1024-byte blocks KiB)</text>
        <text x="50" y="344" fill={textSub} fontSize="10">Physical Volumes (hdisk#) -&gt; Volume Groups (rootvg, datavg, PP Size) -&gt; JFS2</text>
        <text x="50" y="362" fill={textSub} fontSize="10">AIX df lacks GNU --output/-h on older releases: strictly df -k</text>
        <text x="50" y="380" fill={accentAmber} fontSize="10" fontWeight="600">Never sum lspv + lsvg + df -k (3 views of same storage!)</text>

        <rect x="630" y="284" width="574" height="118" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="644" y="305" fill={textSub} fontSize="10.5" fontWeight="700">VIRTUAL ETHERNET / SEA NETWORKING</text>
        <text x="644" y="325" fill={textMain} fontSize="11.5" fontWeight="700">ifconfig_net.txt · netstat_routes.txt · netstat_ports.txt</text>
        <text x="644" y="344" fill={textSub} fontSize="10">ifconfig -a outputs Hex netmasks (0xffffff00 = /24)</text>
        <text x="644" y="362" fill={textSub} fontSize="10">netstat -rn routing table + netstat -Aan | grep LISTEN</text>
        <text x="644" y="380" fill={accentEmerald} fontSize="10" fontWeight="600">Feeds: Networking &amp; Ports</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="436" width="1200" height="164" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="456" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — POWERVM DUAL VIOS, SAN MPIO MULTIPATHING &amp; HBA INITIATOR WWPNs
        </text>

        <rect x="36" y="472" width="570" height="112" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.4" />
        <text x="50" y="493" fill={accentCyan} fontSize="10.5" fontWeight="700">MPIO PATH HEALTH (lspath.txt)</text>
        <text x="50" y="514" fill={textMain} fontSize="11.5" fontWeight="700">lspath -F &quot;name:status:parent:connection&quot;</text>
        <text x="50" y="534" fill={textSub} fontSize="10">vscsi0/vscsi1 (Virtual SCSI) &amp; fscsi0/fscsi1 (NPIV SAN Paths)</text>
        <text x="50" y="554" fill={accentAmber} fontSize="10" fontWeight="600">Flags any non-Enabled path (Failed / Missing)</text>

        <rect x="630" y="472" width="574" height="112" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.4" />
        <text x="644" y="493" fill={accentEmerald} fontSize="10.5" fontWeight="700">NPIV / FC HBA INITIATOR WWPNs (fcstat.txt)</text>
        <text x="644" y="514" fill={textMain} fontSize="11.5" fontWeight="700">fcstat fcs0 / fcs1 (+ optional HMC lssyscfg runbook)</text>
        <text x="644" y="534" fill={textSub} fontSize="10">World Wide Port Name + Running Port Speed + Link Status</text>
        <text x="644" y="554" fill={accentEmerald} fontSize="10" fontWeight="600">Joins LPAR directly to Brocade/MDS SAN fabric &amp; array</text>
      </svg>
    );
  };

  const renderNutanixAosSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Nutanix AOS and Prism Central 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="ntx-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="ntx-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Nutanix AOS &amp; Prism Central ({view.tier.shortName ?? view.tier.name}) — v4 REST API Control Plane vs. ADSF Distributed Storage Fabric
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          Prism Central v4.0 (:9440 · X-Ntnx-Api-Key · 0-Indexed OData $page=0&amp;$limit=100) · CVM SSH Fallback (ncli/acli) · RFC 5737: 192.0.2.180
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — MULTI-CLUSTER PRISM CENTRAL v4 REST GATEWAY (HTTPS TCP 9440)
        </text>

        <rect x="36" y="98" width="240" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python v4 REST / Bash CVM</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_nutanix_v4_api.py</text>
        <text x="50" y="172" fill={textSub} fontSize="10">?$page=0&amp;$limit=100 Pagination</text>
        <rect x="50" y="184" width="212" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Header: X-Ntnx-Api-Key (Viewer)</text>

        <line x1="276" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#ntx-arrow-indigo)" />
        <text x="320" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS TCP 9440</text>
        <text x="320" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">Stateless API Key</text>

        <rect x="373" y="108" width="190" height="96" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="468" y="130" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">Prism Central (:9440)</text>
        <text x="468" y="148" textAnchor="middle" fill={textSub} fontSize="10">PC-PROD-01 (192.0.2.180)</text>
        <text x="468" y="166" textAnchor="middle" fill={accentIndigo} fontSize="9.5">/api/*/v4.0/config/*</text>
        <text x="468" y="184" textAnchor="middle" fill={accentAmber} fontSize="9.5" fontWeight="600">Not CVM for v4 APIs!</text>

        <line x1="563" y1="156" x2="622" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#ntx-arrow-indigo)" />

        <rect x="630" y="96" width="574" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="646" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">MANAGED NUTANIX CLUSTERS ({view.version.shortLabel})</text>
        <text x="646" y="135" fill={textMain} fontSize="13" fontWeight="700">NTX-CLU-PROD-01 · RF2 / RF3 · VIP 192.0.2.181</text>

        <rect x="646" y="146" width="176" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="656" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Clusters &amp; Tags</text>
        <text x="656" y="180" fill={textSub} fontSize="9.5">clusters.json · categories.json</text>
        <text x="656" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">buildInfo.version (EOL)</text>

        <rect x="832" y="146" width="176" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="842" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Alerts &amp; Tasks</text>
        <text x="842" y="180" fill={textSub} fontSize="9.5">alerts.json · tasks.json</text>
        <text x="842" y="194" fill={textSub} fontSize="9.5">recovery_points.json</text>

        <rect x="1018" y="146" width="170" height="60" rx="6" fill="#fffbeb" stroke="#fde68a" />
        <text x="1028" y="164" fill={textMain} fontSize="10.5" fontWeight="700">6.10 / 7.0 EOSL Alert</text>
        <text x="1028" y="180" fill={textSub} fontSize="9.5">6.10 EOL Oct 2026</text>
        <text x="1028" y="194" fill={accentAmber} fontSize="9.5" fontWeight="600">7.0 EOSL Dec 31, 2026</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="172" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — HCI HOSTS (NX / OEM / NC2), CONTROLLER VMs (CVM SSH FALLBACK) &amp; AHV NETWORKING
        </text>

        <rect x="36" y="284" width="380" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="50" y="305" fill={accentEmerald} fontSize="10.5" fontWeight="700">HCI HOSTS / NODES (hosts.json)</text>
        <text x="50" y="325" fill={textMain} fontSize="11.5" fontWeight="700">NX-3060-G9 · PowerFlex / DX / HX</text>
        <text x="50" y="344" fill={textSub} fontSize="10">blockModel · blockSerial · numberOfCpuCores</text>
        <text x="50" y="362" fill={textSub} fontSize="10">Hypervisor (AHV/ESXi) + controllerVm.ip (192.0.2.182)</text>
        <text x="50" y="380" fill={accentEmerald} fontSize="10" fontWeight="600">SSH Fallback: ncli / acli on CVM TCP 22</text>

        <rect x="436" y="284" width="370" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="450" y="305" fill={accentIndigo} fontSize="10.5" fontWeight="700">AHV VIRTUAL MACHINES (vms_ahv.json)</text>
        <text x="450" y="325" fill={textMain} fontSize="11.5" fontWeight="700">vCPUs = numSockets * numCoresPerSocket</text>
        <text x="450" y="344" fill={textSub} fontSize="10">memorySizeBytes · protectionType · guestTools</text>
        <text x="450" y="362" fill={textSub} fontSize="10">Images &amp; Templates: images.json · templates.json</text>
        <text x="450" y="380" fill={accentIndigo} fontSize="10" fontWeight="600">Joined via cluster.extId &amp; host.extId</text>

        <rect x="826" y="284" width="378" height="118" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="840" y="305" fill={textSub} fontSize="10.5" fontWeight="700">VLAN SUBNETS, FLOW VPCs &amp; vSWITCHES</text>
        <text x="840" y="325" fill={textMain} fontSize="11.5" fontWeight="700">subnets.json · vpcs.json · virtual_switches.json</text>
        <text x="840" y="344" fill={textSub} fontSize="10">subnetType: VLAN (networkId) vs OVERLAY (VPC)</text>
        <text x="840" y="362" fill={textSub} fontSize="10">Bridge vs0 bondMode + host uplinks</text>
        <text x="840" y="380" fill={textSub} fontSize="9.5">empty_vpcs.json valid when Flow VPC unused</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="436" width="1200" height="164" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="456" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — ACROPOLIS DISTRIBUTED STORAGE FABRIC (ADSF: NO DOUBLE-COUNTING ACROSS 3 LAYERS!)
        </text>

        <rect x="36" y="472" width="380" height="112" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.4" />
        <text x="50" y="493" fill={accentCyan} fontSize="10.5" fontWeight="700">PHYSICAL NVMe / SSD DISKS (disks.json)</text>
        <text x="50" y="514" fill={textMain} fontSize="11.5" fontWeight="700">SSD_PCIe (NVMe) / SSD_SATA / DAS_SATA</text>
        <text x="50" y="534" fill={textSub} fontSize="10">Raw physical capacity before RF2 (~50%) / RF3 (~33%)</text>
        <text x="50" y="554" fill={textSub} fontSize="10">Joined per host nodeExtId &amp; clusterExtId</text>

        <rect x="436" y="472" width="380" height="112" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.4" />
        <text x="450" y="493" fill={accentIndigo} fontSize="10.5" fontWeight="700">STORAGE CONTAINERS (storage_containers.json)</text>
        <text x="450" y="514" fill={textMain} fontSize="11.5" fontWeight="700">RF2 / RF3 · Compression · Dedupe · Encryption</text>
        <text x="450" y="534" fill={textSub} fontSize="10">maxCapacityBytes + storage_container_stats.json</text>
        <text x="450" y="554" fill={accentAmber} fontSize="10" fontWeight="600">Never sum Disks + Containers + VM vDisks!</text>

        <rect x="836" y="472" width="368" height="112" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.4" />
        <text x="850" y="493" fill={accentEmerald} fontSize="10.5" fontWeight="700">VOLUME GROUPS (iSCSI SAN)</text>
        <text x="850" y="514" fill={textMain} fontSize="11.5" fontWeight="700">volume_groups.json (iscsiTargetName)</text>
        <text x="850" y="534" fill={textSub} fontSize="10">Shared SQL FCI / Oracle RAC iSCSI block targets</text>
        <text x="850" y="554" fill={textSub} fontSize="10">Protected via recovery_points.json</text>
      </svg>
    );
  };

  const renderMicrosoftHyperVSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Microsoft Hyper-V and Failover Clustering 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="hv-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="hv-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Microsoft Hyper-V &amp; Failover Clustering ({view.tier.shortName ?? view.tier.name}) — Root Partition Control Plane vs. CSV / VHDX Storage
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          PowerShell Hyper-V + FailoverClusters (Local or WinRM TCP 5985/5986) · Auto WMI Fallback (root\virtualization\v2) · RFC 5737: 192.0.2.200
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — MANAGEMENT &amp; COLLECTION CONTROL PLANE (WINRM TCP 5985/5986 · VMMS · ROOT PARTITION)
        </text>

        <rect x="36" y="98" width="240" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST / LOCAL PS</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">PowerShell Two-File Collector</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_hyperv_ps.ps1 (-Test)</text>
        <text x="50" y="172" fill={textSub} fontSize="10">WinRM Invoke-Command / Local</text>
        <rect x="50" y="184" width="212" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Hyper-V Admins + Cluster Read-Only</text>

        <line x1="276" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#hv-arrow-indigo)" />
        <text x="320" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">WinRM 5985/5986</text>
        <text x="320" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">Kerberos / NTLM</text>

        <rect x="373" y="114" width="180" height="84" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="463" y="136" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">WSFC Failover Cluster</text>
        <text x="463" y="154" textAnchor="middle" fill={textSub} fontSize="10">HV-CLU-PROD-01</text>
        <text x="463" y="172" textAnchor="middle" fill={accentEmerald} fontSize="9.5" fontWeight="600">Query CSVs ONCE/Cluster!</text>

        <line x1="553" y1="156" x2="612" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#hv-arrow-indigo)" />

        <rect x="620" y="96" width="584" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="636" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">HYPER-V HOST ROOT PARTITION (HV-NODE-01 · 192.0.2.200)</text>
        <text x="636" y="135" fill={textMain} fontSize="13" fontWeight="700">{view.version.label} — vmms.exe + Hyper-V &amp; WMI root\virtualization\v2</text>

        <rect x="636" y="146" width="180" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="646" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Physical Hardware</text>
        <text x="646" y="180" fill={textSub} fontSize="9.5">host_os_hardware.json</text>
        <text x="646" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">Ignore HypervisorPresent</text>

        <rect x="826" y="146" width="180" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="836" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Cluster Identity</text>
        <text x="836" y="180" fill={textSub} fontSize="9.5">cluster_info.json</text>
        <text x="836" y="194" fill={textSub} fontSize="9.5">cluster_nodes.json</text>

        <rect x="1016" y="146" width="174" height="60" rx="6" fill="#fffbeb" stroke="#fde68a" />
        <text x="1026" y="164" fill={textMain} fontSize="10.5" fontWeight="700">OS Licensing &amp; EOL</text>
        <text x="1026" y="180" fill={textSub} fontSize="9.5">Standard vs Datacenter</text>
        <text x="1026" y="194" fill={accentAmber} fontSize="9.5" fontWeight="600">2016 EOL: Jan 12, 2027</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="172" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — CHILD PARTITIONS (VMs), VMBUS KVP &amp; VIRTUAL SWITCH NETWORKING
        </text>

        <rect x="36" y="284" width="380" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="50" y="305" fill={accentIndigo} fontSize="10.5" fontWeight="700">VIRTUAL MACHINES (KEY: VMId GUID)</text>
        <text x="50" y="325" fill={textMain} fontSize="11.5" fontWeight="700">vms.json · vm_security.json · Gen 1 / Gen 2</text>
        <text x="50" y="344" fill={textSub} fontSize="10">MemoryAssignedBytes vs MemoryDemandBytes</text>
        <text x="50" y="362" fill={textSub} fontSize="10">Strict Join Key: VMId (Duplicate VMNames allowed!)</text>
        <text x="50" y="380" fill={accentEmerald} fontSize="10" fontWeight="600">Feeds: Virtual Machines (Compute)</text>

        <rect x="436" y="284" width="370" height="118" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="450" y="305" fill={textSub} fontSize="10.5" fontWeight="700">VMBUS INTEGRATION SERVICES (KVP)</text>
        <text x="450" y="325" fill={textMain} fontSize="11.5" fontWeight="700">vm_integration_services.json</text>
        <text x="450" y="344" fill={textSub} fontSize="10">KVP Exchange pushes Guest IPs to Root</text>
        <text x="450" y="362" fill={textSub} fontSize="10">Empty IPAddresses = VM Off / No KVP (Normal)</text>
        <text x="450" y="380" fill={textSub} fontSize="9.5">Heartbeat · VSS Backup · Time Sync</text>

        <rect x="826" y="284" width="378" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="840" y="305" fill={accentEmerald} fontSize="10.5" fontWeight="700">VIRTUAL SWITCHES (SET / SR-IOV) &amp; vNICs</text>
        <text x="840" y="325" fill={textMain} fontSize="11.5" fontWeight="700">vswitches.json · vm_network_adapters.json</text>
        <text x="840" y="344" fill={textSub} fontSize="10">External SET / Internal / Private Virtual Switches</text>
        <text x="840" y="362" fill={textSub} fontSize="10">AccessVlanId &amp; Trunk VLANs (vm_network_vlans.json)</text>
        <text x="840" y="380" fill={accentEmerald} fontSize="10" fontWeight="600">Feeds: Virtual Networking</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="436" width="1200" height="164" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="456" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — CLUSTER SHARED VOLUMES (CSVFS), VHDX CHAINS, CHECKPOINTS (.AVHDX) &amp; PASS-THROUGH LUNs
        </text>

        <rect x="36" y="472" width="380" height="112" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.4" />
        <text x="50" y="493" fill={accentCyan} fontSize="10.5" fontWeight="700">CLUSTER SHARED VOLUMES (CSVFS)</text>
        <text x="50" y="514" fill={textMain} fontSize="11.5" fontWeight="700">cluster_csv.json (C:\ClusterStorage\Volume1)</text>
        <text x="50" y="534" fill={textSub} fontSize="10">SizeBytes vs FreeSpaceBytes (Once/Cluster!)</text>
        <text x="50" y="554" fill={textSub} fontSize="10">Plus local non-CSV volumes via host_volumes.json</text>

        <rect x="436" y="472" width="380" height="112" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.4" />
        <text x="450" y="493" fill={accentIndigo} fontSize="10.5" fontWeight="700">VHDX DISKS &amp; DIFFERENCING CHECKPOINTS</text>
        <text x="450" y="514" fill={textMain} fontSize="11.5" fontWeight="700">vm_vhds.json · vm_snapshots.json</text>
        <text x="450" y="534" fill={textSub} fontSize="10">FileSizeBytes (Actual) vs SizeBytes (Max Provisioned)</text>
        <text x="450" y="554" fill={accentAmber} fontSize="10" fontWeight="600">Orphaned .avhdx/.avhd = VhdType Differencing</text>

        <rect x="836" y="472" width="368" height="112" rx="8" fill={cardBg} stroke={accentAmber} strokeWidth="1.4" />
        <text x="850" y="493" fill={accentAmber} fontSize="10.5" fontWeight="700">PASS-THROUGH RAW SAN LUNs</text>
        <text x="850" y="514" fill={textMain} fontSize="11.5" fontWeight="700">vm_hard_disk_drives.json (DiskNumber)</text>
        <text x="850" y="534" fill={textSub} fontSize="10">Path is null -&gt; invisible to Get-VHD!</text>
        <text x="850" y="554" fill={textSub} fontSize="10">Fixture: pass_through_disk.json (PHYSICALDRIVE#)</text>
      </svg>
    );
  };

  const renderCommvaultSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Commvault Cloud CommCell 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="cv-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="cv-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Commvault Cloud / CommCell ({view.tier.shortName ?? view.tier.name}) — REST API (/commandcenter/api) &amp; QCommand Architecture
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          Read-Only View Role · Base64 POST /Login + Accept: application/json (Prevent XML Default!) · qlogin/qlist Fallback · RFC 5737: 192.0.2.170
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — COMMAND CENTER REST API (:443) &amp; QCOMMAND CLI (qlogin / qlist)
        </text>

        <rect x="36" y="98" width="235" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python REST / Bash QCLI</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_commvault_api.py</text>
        <text x="50" y="172" fill={textSub} fontSize="10">Base64 pw + Accept: json</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Role: View (Read-Only CommCell)</text>

        <line x1="271" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#cv-arrow-indigo)" />
        <text x="318" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS TCP 443</text>
        <text x="318" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">Authtoken / QSDK</text>

        <rect x="373" y="114" width="160" height="84" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="453" y="138" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">Command Center</text>
        <text x="453" y="156" textAnchor="middle" fill={textSub} fontSize="10">/commandcenter/api</text>
        <text x="453" y="173" textAnchor="middle" fill={accentAmber} fontSize="9.5" fontWeight="600">No Accept -&gt; XML!</text>

        <line x1="533" y1="156" x2="604" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#cv-arrow-indigo)" />

        <rect x="612" y="96" width="592" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="628" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">COMMSERVE CONTROL PLANE (cs-prd-01.example.local · 192.0.2.170)</text>
        <text x="628" y="135" fill={textMain} fontSize="13" fontWeight="700">Commvault {view.version.shortLabel} ({view.tier.shortName ?? view.tier.name})</text>

        <rect x="628" y="146" width="180" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="638" y="164" fill={textMain} fontSize="10.5" fontWeight="700">CommCell Identity</text>
        <text x="638" y="180" fill={textSub} fontSize="9.5">commserv.json</text>
        <text x="638" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">license_summary.json</text>

        <rect x="818" y="146" width="184" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="828" y="164" fill={textMain} fontSize="10.5" fontWeight="700">SLA &amp; Alerting</text>
        <text x="828" y="180" fill={textSub} fontSize="9.5">sla_summary.json (/V4/SLA)</text>
        <text x="828" y="194" fill={textSub} fontSize="9.5">alerts.json · schedules.json</text>

        <rect x="1012" y="146" width="178" height="60" rx="6" fill="#fffbeb" stroke="#fde68a" />
        <text x="1022" y="164" fill={textMain} fontSize="10.5" fontWeight="700">QCommand Fallback</text>
        <text x="1022" y="180" fill={textSub} fontSize="9.5">qlogin + qlist *</text>
        <text x="1022" y="194" fill={accentAmber} fontSize="9.5" fontWeight="600">POST /Logout cleanup</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="172" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — MEDIAAGENTS, DDB STORAGE POOLS, PLANS &amp; PROTECTED CLIENTS
        </text>

        <rect x="36" y="284" width="280" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="50" y="305" fill={accentEmerald} fontSize="10.5" fontWeight="700">MEDIAAGENTS &amp; LIBRARIES</text>
        <text x="50" y="325" fill={textMain} fontSize="11.5" fontWeight="700">media_agents.json · libraries.json</text>
        <text x="50" y="344" fill={textSub} fontSize="10">HyperScale X Nodes · Disk / Tape / Cloud</text>
        <text x="50" y="362" fill={textSub} fontSize="10">OS Type · Version · Ready / Offline State</text>
        <text x="50" y="380" fill={accentEmerald} fontSize="10" fontWeight="600">Feeds: MediaAgents &amp; Storage Pools</text>

        <rect x="340" y="284" width="280" height="118" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="354" y="305" fill={accentCyan} fontSize="10.5" fontWeight="700">DDB STORAGE POOLS (PHYSICAL)</text>
        <text x="354" y="325" fill={textMain} fontSize="11.5" fontWeight="700">storage_pools.json</text>
        <text x="354" y="344" fill={textSub} fontSize="10">Total vs Free Capacity · Dedup Savings %</text>
        <text x="354" y="362" fill={textSub} fontSize="10">WORM / Air-Gap Copy Status</text>
        <text x="354" y="380" fill={accentCyan} fontSize="10" fontWeight="600">True Physical Capacity Source</text>

        <rect x="644" y="284" width="275" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="658" y="305" fill={accentIndigo} fontSize="10.5" fontWeight="700">SERVER PLANS &amp; POLICIES</text>
        <text x="658" y="325" fill={textMain} fontSize="11.5" fontWeight="700">plans.json · storage_policies.json</text>
        <text x="658" y="344" fill={textSub} fontSize="10">/V2/Plan RPO · Retention · Schedules</text>
        <text x="658" y="362" fill={textSub} fontSize="10">Legacy Storage Policy &amp; Copy Mappings</text>
        <text x="658" y="380" fill={accentIndigo} fontSize="10" fontWeight="600">Subclients bound via subclients.json</text>

        <rect x="942" y="284" width="262" height="118" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="956" y="305" fill={textSub} fontSize="10.5" fontWeight="700">CLIENTS, VMs &amp; SUBCLIENTS</text>
        <text x="956" y="325" fill={textMain} fontSize="11.5" fontWeight="700">clients.json · vm_clients.json</text>
        <text x="956" y="344" fill={textSub} fontSize="10">Filter out isDeconfigured: true!</text>
        <text x="956" y="362" fill={textSub} fontSize="10">Subclient App Size (FETB) vs Dedup</text>
        <text x="956" y="380" fill={textSub} fontSize="9.5">Feeds: Protected Clients</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="436" width="1200" height="164" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="456" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — 7-DAY BOUNDED JOBS, ACTIVE JOBS, SLA &amp; EOS / VULNERABILITY MATRIX
        </text>

        <rect x="36" y="472" width="380" height="112" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.4" />
        <text x="50" y="493" fill={accentCyan} fontSize="10.5" fontWeight="700">BOUNDED JOB WINDOW (7 DAYS = 604800s)</text>
        <text x="50" y="514" fill={textMain} fontSize="11.5" fontWeight="700">jobs_7d.json · jobs_active.json</text>
        <text x="50" y="534" fill={textSub} fontSize="10">Strict ?completedJobLookupTime=604800 filter</text>
        <text x="50" y="554" fill={textSub} fontSize="10">Tracks sizeOfApplication vs sizeOfMediaOnDisk</text>

        <rect x="438" y="472" width="370" height="112" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.4" />
        <text x="452" y="493" fill={accentIndigo} fontSize="10.5" fontWeight="700">SLA COMPLIANCE &amp; LICENSING</text>
        <text x="452" y="514" fill={textMain} fontSize="11.5" fontWeight="700">sla_summary.json · license_summary.json</text>
        <text x="452" y="534" fill={textSub} fontSize="10">Met vs Missed SLA % · FETB Capacity Licensing</text>
        <text x="452" y="554" fill={textSub} fontSize="10">Feeds: CommCell Summary + Alerts &amp; SLA</text>

        <rect x="830" y="472" width="374" height="112" rx="8" fill={cardBg} stroke={accentAmber} strokeWidth="1.4" />
        <text x="844" y="493" fill={accentAmber} fontSize="10.5" fontWeight="700">FEATURE RELEASE LIFECYCLE &amp; CVEs</text>
        <text x="844" y="514" fill={textMain} fontSize="11.5" fontWeight="700">External Master DB (joined on Version)</text>
        <text x="844" y="534" fill={textSub} fontSize="10">11.36 / 11.32 LTS Active vs 11.24 EOS Alert</text>
        <text x="844" y="554" fill={accentAmber} fontSize="10" fontWeight="600">Feeds: Vulnerabilities &amp; EOL</text>
      </svg>
    );
  };

  const renderDellPpdmSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Dell PowerProtect Data Manager 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="ppdm-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="ppdm-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Dell PowerProtect Data Manager ({view.tier.shortName ?? view.tier.name}) — REST API v2/v3 Control Plane vs. Protection Data Path
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          API-First Appliance · HTTPS TCP 8443 (/api/v2/login -&gt; Bearer JWT -&gt; /api/v2/logout) · 1-Indexed Pagination · RFC 5737: 192.0.2.150
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — READ-ONLY REST API CONTROL PLANE (HTTPS TCP 8443 · ZERO SSH INVENTORY CLI)
        </text>

        <rect x="36" y="98" width="235" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python 3 Stdlib Collector</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_ppdm_api.py (:8443)</text>
        <text x="50" y="172" fill={textSub} fontSize="10">?page=1&amp;pageSize=100 · JOB_GROUP</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Role: Read-Only (Tier 1 Base)</text>

        <line x1="271" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#ppdm-arrow-indigo)" />
        <text x="318" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS TCP 8443</text>
        <text x="318" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">Bearer JWT + /logout</text>

        <rect x="373" y="114" width="155" height="84" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="450" y="138" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">API Gateway (:8443)</text>
        <text x="450" y="156" textAnchor="middle" fill={textSub} fontSize="10">/api/v2/ &amp; /api/v3/</text>
        <text x="450" y="173" textAnchor="middle" fill={accentAmber} fontSize="9.5" fontWeight="600">443 = HTML5 UI Only!</text>

        <line x1="528" y1="156" x2="604" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#ppdm-arrow-indigo)" />

        <rect x="612" y="96" width="592" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="628" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">PPDM MANAGEMENT APPLIANCE (ppdm-prd-01.example.local · 192.0.2.150)</text>
        <text x="628" y="135" fill={textMain} fontSize="13" fontWeight="700">PowerProtect Data Manager ({view.version.label})</text>

        <rect x="628" y="146" width="180" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="638" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Appliance &amp; DR</text>
        <text x="638" y="180" fill={textSub} fontSize="9.5">nodes.json · licenses.json</text>
        <text x="638" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">server_dr_config.json</text>

        <rect x="818" y="146" width="184" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="828" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Token &amp; Pagination</text>
        <text x="828" y="180" fill={textSub} fontSize="9.5">Auto-refresh @ 600s</text>
        <text x="828" y="194" fill={textSub} fontSize="9.5">1-Indexed (page=1..N)</text>

        <rect x="1012" y="146" width="178" height="60" rx="6" fill="#fffbeb" stroke="#fde68a" />
        <text x="1022" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Identities (Tier 3)</text>
        <text x="1022" y="180" fill={textSub} fontSize="9.5">identities.json (403 RO)</text>
        <text x="1022" y="194" fill={accentAmber} fontSize="9.5" fontWeight="600">Optional Sec Admin</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="172" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — POLICY, SLA, INVENTORY SOURCES &amp; STORAGE TARGETS
        </text>

        <rect x="36" y="284" width="270" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="50" y="305" fill={accentIndigo} fontSize="10.5" fontWeight="700">PROTECTION POLICIES &amp; SLAs</text>
        <text x="50" y="325" fill={textMain} fontSize="11.5" fontWeight="700">protection_policies.json · sla_policies.json</text>
        <text x="50" y="344" fill={textSub} fontSize="10">Stages · Schedules · Retention · Cyber Lock</text>
        <text x="50" y="362" fill={textSub} fontSize="10">Rule Matching: protection_rules.json</text>
        <text x="50" y="380" fill={accentEmerald} fontSize="10" fontWeight="600">Maps assetPolicyName &amp; RPO</text>

        <rect x="330" y="284" width="280" height="118" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="344" y="305" fill={textSub} fontSize="10.5" fontWeight="700">INVENTORY SOURCES &amp; HOSTS</text>
        <text x="344" y="325" fill={textMain} fontSize="11.5" fontWeight="700">inventory_sources.json · hosts.json</text>
        <text x="344" y="344" fill={textSub} fontSize="10">vCenter · Kubernetes · SQL/Oracle/SAP</text>
        <text x="344" y="362" fill={textSub} fontSize="10">Agent Heartbeats &amp; Registration Status</text>
        <text x="344" y="380" fill={textSub} fontSize="9.5">Feeds: Infrastructure &amp; Sources</text>

        <rect x="634" y="284" width="275" height="118" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="648" y="305" fill={accentEmerald} fontSize="10.5" fontWeight="700">PROTECTION ENGINES (PROXIES)</text>
        <text x="648" y="325" fill={textMain} fontSize="11.5" fontWeight="700">protection_engines.json</text>
        <text x="648" y="344" fill={textSub} fontSize="10">vProxy · Cloud/NAS/NAS-Proxy Pools</text>
        <text x="648" y="362" fill={textSub} fontSize="10">External VM Direct Transport Agents</text>
        <text x="648" y="380" fill={accentEmerald} fontSize="10" fontWeight="600">State · Load · Version Compliance</text>

        <rect x="932" y="284" width="272" height="118" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="946" y="305" fill={accentCyan} fontSize="10.5" fontWeight="700">DATA DOMAIN STORAGE TARGETS</text>
        <text x="946" y="325" fill={textMain} fontSize="11.5" fontWeight="700">storage_systems.json · storage_units.json</text>
        <text x="946" y="344" fill={textSub} fontSize="10">Physical Used vs. Capacity · Dedup Ratio</text>
        <text x="946" y="362" fill={textSub} fontSize="10">Per-System DD Boost Storage Unit fan-out</text>
        <text x="946" y="380" fill={accentCyan} fontSize="10" fontWeight="600">True Physical Footprint Source</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="436" width="1200" height="164" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="456" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — ASSETS, COPIES (IMMUTABILITY), JOB GROUPS &amp; HEALTH TELEMETRY
        </text>

        <rect x="36" y="472" width="375" height="112" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.4" />
        <text x="50" y="493" fill={accentCyan} fontSize="10.5" fontWeight="700">PROTECTED ASSETS &amp; COPIES</text>
        <text x="50" y="514" fill={textMain} fontSize="11.5" fontWeight="700">assets.json · copies.json (--days 7)</text>
        <text x="50" y="534" fill={textSub} fontSize="10">Logical asset.size vs copy retentionLockMode</text>
        <text x="50" y="554" fill={textSub} fontSize="10">COMPLIANCE / GOVERNANCE lock &amp; expiration</text>

        <rect x="434" y="472" width="375" height="112" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.4" />
        <text x="448" y="493" fill={accentIndigo} fontSize="10.5" fontWeight="700">PROTECTION ACTIVITIES (JOB_GROUP)</text>
        <text x="448" y="514" fill={textMain} fontSize="11.5" fontWeight="700">activities.json (classType eq &quot;JOB_GROUP&quot;)</text>
        <text x="448" y="534" fill={textSub} fontSize="10">Filters out sub-task noise (bytesTransferred, duration)</text>
        <text x="448" y="554" fill={textSub} fontSize="10">OK / OK_WITH_ERRORS / FAILED rollup KPIs</text>

        <rect x="832" y="472" width="372" height="112" rx="8" fill={cardBg} stroke={accentAmber} strokeWidth="1.4" />
        <text x="846" y="493" fill={accentAmber} fontSize="10.5" fontWeight="700">ALERTS, LICENSING &amp; VULNERABILITY AUDIT</text>
        <text x="846" y="514" fill={textMain} fontSize="11.5" fontWeight="700">alerts.json (UNACKNOWLEDGED) · licenses.json</text>
        <text x="846" y="534" fill={textSub} fontSize="10">Capacity/Socket Entitlement + Alert Remediation</text>
        <text x="846" y="554" fill={accentAmber} fontSize="10" fontWeight="600">Version Matrix: 20.x vs 19.14 EOS/EOL</text>
      </svg>
    );
  };

  const renderDellPowerMaxSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Dell PowerMax and VMAX All Flash 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="pmax-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="pmax-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Dell PowerMax / VMAX ({view.tier.shortName ?? view.tier.name}) — Unisphere &amp; SYMAPI Control Plane vs. SRP / TDEV Matrix
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          Read-Only Unisphere REST over HTTPS TCP 8443 (Basic Auth, Monitor Role, Iterator Pagination) or SYMAPI CLI · SID 000197801234 · IP 192.0.2.140
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — UNISPHERE (:8443) &amp; SOLUTIONS ENABLER (SYMAPI) CONTROL PLANE
        </text>

        <rect x="36" y="98" width="235" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python REST / Bash SYMCLI</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_powermax_api.py (:8443)</text>
        <text x="50" y="172" fill={textSub} fontSize="10.5">collect_powermax_symcli.sh (xml_e)</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Role: Monitor (Tier 1 Read-Only)</text>

        <line x1="271" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#pmax-arrow-indigo)" />
        <text x="318" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS TCP 8443</text>
        <text x="318" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">Gatekeeper / SYMAPI</text>

        <rect x="373" y="114" width="155" height="84" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="450" y="138" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">Unisphere (eMgmt)</text>
        <text x="450" y="156" textAnchor="middle" fill={textSub} fontSize="10">/univmax/restapi/{'{ver}'}</text>
        <text x="450" y="173" textAnchor="middle" fill={accentAmber} fontSize="9.5" fontWeight="600">Probe /version First!</text>

        <line x1="528" y1="156" x2="604" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#pmax-arrow-indigo)" />

        <rect x="612" y="96" width="592" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="628" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">SYMMETRIX ARRAY IDENTITY (SID: 000197801234 · 192.0.2.140)</text>
        <text x="628" y="135" fill={textMain} fontSize="13" fontWeight="700">PowerMax 2500/8500 · PowerMax 2000/8000 · VMAX All Flash</text>

        <rect x="628" y="146" width="180" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="638" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Array &amp; Health</text>
        <text x="638" y="180" fill={textSub} fontSize="9.5">symmetrix_detail.json</text>
        <text x="638" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">12-Digit SID Text Key</text>

        <rect x="818" y="146" width="180" height="60" rx="6" fill="#f8fafc" stroke={borderColor} />
        <text x="828" y="164" fill={textMain} fontSize="10.5" fontWeight="700">SYMAPI / storsrvd</text>
        <text x="828" y="180" fill={textSub} fontSize="9.5">In-Band FC Gatekeepers</text>
        <text x="828" y="194" fill={textSub} fontSize="9.5">alerts.json · health.json</text>

        <rect x="1008" y="146" width="180" height="60" rx="6" fill="#f8fafc" stroke={borderColor} />
        <text x="1018" y="164" fill={textMain} fontSize="10.5" fontWeight="700">External EoSecS DB</text>
        <text x="1018" y="180" fill={textSub} fontSize="9.5">VMAX 250F Sep 2026</text>
        <text x="1018" y="194" fill={accentAmber} fontSize="9.5">VMAX 950F Jul 2027</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="164" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — AUTO-PROVISIONING &amp; 3-WAY MASKING VIEW LAYER (MV = SG + PG + IG)
        </text>

        <rect x="36" y="282" width="365" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.6" />
        <text x="52" y="303" fill={accentCyan} fontSize="10" fontWeight="700">STORAGE GROUPS (storage_groups.json)</text>
        <text x="52" y="322" fill={textMain} fontSize="12" fontWeight="700">Cascading Parent → Child SGs + SLO</text>
        <text x="52" y="341" fill={textSub} fontSize="10">• Service Levels: Diamond / Platinum / Gold</text>
        <text x="52" y="358" fill={accentAmber} fontSize="10" fontWeight="700">NEVER sum Parent + Child SG cap_gb together!</text>
        <text x="52" y="375" fill={textSub} fontSize="10">• Compression enabled flag &amp; Masking View count</text>

        <line x1="401" y1="340" x2="452" y2="340" stroke={accentCyan} strokeWidth="2" markerEnd="url(#pmax-arrow-cyan)" />

        <rect x="460" y="282" width="365" height="116" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="476" y="303" fill={accentIndigo} fontSize="10" fontWeight="700">MASKING VIEWS &amp; HOSTS (masking_views.json)</text>
        <text x="476" y="322" fill={textMain} fontSize="12" fontWeight="700">Binds Storage Group + Host/IG + Port Group</text>
        <text x="476" y="341" fill={textSub} fontSize="10">• Hosts &amp; Cluster Host Groups (hostgroup[])</text>
        <text x="476" y="358" fill={textSub} fontSize="10">• Initiator WWPNs &amp; Fabric Login State (initiators.json)</text>
        <text x="476" y="375" fill={textSub} fontSize="10">• Cross-references Brocade / Cisco MDS SAN zoning</text>

        <rect x="845" y="282" width="359" height="116" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="861" y="303" fill={accentEmerald} fontSize="10" fontWeight="700">FRONT-END DIRECTORS &amp; PORTS (directors_ports.json)</text>
        <text x="861" y="322" fill={textMain} fontSize="12" fontWeight="700">FA / OR / SE Director Ports &amp; Port Groups</text>
        <text x="861" y="341" fill={textSub} fontSize="10">• Target Port WWPN (identifier) &amp; Port Status</text>
        <text x="861" y="358" fill={textSub} fontSize="10">• Negotiated Link Speed (16Gb / 32Gb FC, NVMe)</text>
        <text x="861" y="375" fill={textSub} fontSize="10">• Port Group bindings inside Masking Views</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="428" width="1200" height="172" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="448" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — STORAGE RESOURCE POOL (SRP), TDEVs &amp; SNAPVX / SRDF DATA PLANE
        </text>

        <rect x="36" y="462" width="380" height="122" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="52" y="483" fill={accentCyan} fontSize="10" fontWeight="700">STORAGE RESOURCE POOL (SRP_1 · srp_list.json)</text>
        <text x="52" y="502" fill={textMain} fontSize="12" fontWeight="700">Usable, Subscribed &amp; Inline DRR (TiB Base-2)</text>
        <text x="52" y="521" fill={textSub} fontSize="10">• Usable Total vs. Effective Used % vs. DRR (2.9:1)</text>
        <text x="52" y="538" fill={textSub} fontSize="10">• PowerMax Base-2 GiB/TiB (÷ 1024 conversions)</text>

        <rect x="436" y="462" width="372" height="122" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="452" y="483" fill={accentIndigo} fontSize="10" fontWeight="700">THIN DEVICES — TDEVs (volumes.json + Iterator)</text>
        <text x="452" y="502" fill={textMain} fontSize="12" fontWeight="700">Hex volumeId (001E4 = Text!) + 60000970 WWN</text>
        <text x="452" y="521" fill={textSub} fontSize="10">• Uses Common Iterator /page?from=1&amp;to=1000 &gt; 1K LUNs</text>
        <text x="452" y="538" fill={textSub} fontSize="10">• Allocated % &amp; Base-2 Provisioned Cap (GiB)</text>

        <rect x="828" y="462" width="376" height="122" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="844" y="483" fill={accentEmerald} fontSize="10" fontWeight="700">SNAPVX &amp; SRDF DR (srdf_groups.json)</text>
        <text x="844" y="502" fill={textMain} fontSize="12" fontWeight="700">SRDF/S · SRDF/A · SRDF/Metro + TimeFinder SnapVX</text>
        <text x="844" y="521" fill={textSub} fontSize="10">• Remote Symmetrix R1 ↔ R2 Replication Groups</text>
        <text x="844" y="538" fill={textSub} fontSize="10">• Local Pointer-Based SnapVX Generations</text>
      </svg>
    );
  };

  const renderDellPowerScaleSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Dell PowerScale Isilon OneFS 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="isi-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="isi-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Dell PowerScale / Isilon ({view.tier.shortName ?? view.tier.name}) — OneFS PAPI Control Plane vs. /ifs Scale-Out Namespace
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          Read-Only PAPI over HTTPS TCP 8080 (isisessid + X-CSRF-Token + ?zone= + ?resume= + DELETE /session) · RFC 5737 Test IP 192.0.2.90
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — COLLECTION &amp; ONEFS PAPI CONTROL PLANE (PORT 8080 REST / PORT 22 ISI JSON)
        </text>

        <rect x="36" y="98" width="235" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python PAPI / Bash isi</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_onefs_api.py (:8080)</text>
        <text x="50" y="172" fill={textSub} fontSize="10.5">collect_onefs_ssh.sh (:22)</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Role: CollectorRO (ISI_PRIV_*)</text>

        <line x1="271" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#isi-arrow-indigo)" />
        <text x="318" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS TCP 8080</text>
        <text x="318" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">isisessid + X-CSRF</text>

        <rect x="373" y="114" width="155" height="84" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="450" y="138" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">SmartConnect VIP</text>
        <text x="450" y="156" textAnchor="middle" fill={textSub} fontSize="10">Groupnet0 / Subnet0</text>
        <text x="450" y="173" textAnchor="middle" fill={accentAmber} fontSize="9.5" fontWeight="600">NOT Port 443 for PAPI</text>

        <line x1="528" y1="156" x2="604" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#isi-arrow-indigo)" />

        <rect x="612" y="96" width="592" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="628" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">POWERSCALE / ISILON ONEFS CLUSTER (isilon-prod-01 · 192.0.2.90)</text>
        <text x="628" y="135" fill={textMain} fontSize="13" fontWeight="700">OneFS 9.10–9.15+ / 9.7 LTS — Platform API (/platform/*)</text>

        <rect x="628" y="146" width="180" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="638" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Cluster &amp; Zones</text>
        <text x="638" y="180" fill={textSub} fontSize="9.5">cluster_config.json</text>
        <text x="638" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">?zone= Loop Required</text>

        <rect x="818" y="146" width="180" height="60" rx="6" fill="#f8fafc" stroke={borderColor} />
        <text x="828" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Pagination &amp; Logout</text>
        <text x="828" y="180" fill={textSub} fontSize="9.5">?resume=&lt;token&gt; Loop</text>
        <text x="828" y="194" fill={textSub} fontSize="9.5">DELETE /session/1/session</text>

        <rect x="1008" y="146" width="180" height="60" rx="6" fill="#f8fafc" stroke={borderColor} />
        <text x="1018" y="164" fill={textMain} fontSize="10.5" fontWeight="700">3-Tier OneFS RBAC</text>
        <text x="1018" y="180" fill={textSub} fontSize="9.5">CollectorRO (Tier 1)</text>
        <text x="1018" y="194" fill={accentAmber} fontSize="9.5">AuditAdmin / SecurityAdmin</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="164" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — MULTI-TENANT ACCESS ZONES, PROTOCOL SHARES &amp; SMARTQUOTAS
        </text>

        <rect x="36" y="282" width="365" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.6" />
        <text x="52" y="303" fill={accentCyan} fontSize="10" fontWeight="700">ACCESS ZONES (access_zones.json)</text>
        <text x="52" y="322" fill={textMain} fontSize="12" fontWeight="700">System + Zone_Finance + Tenant Zones</text>
        <text x="52" y="341" fill={textSub} fontSize="10">• SMB Shares (smb_shares.json?zone=)</text>
        <text x="52" y="358" fill={textSub} fontSize="10">• NFS Exports (nfs_exports.json?zone=)</text>
        <text x="52" y="375" fill={textSub} fontSize="10">• S3 Buckets &amp; AD/LDAP Auth Providers</text>

        <line x1="401" y1="340" x2="452" y2="340" stroke={accentCyan} strokeWidth="2" markerEnd="url(#isi-arrow-cyan)" />

        <rect x="460" y="282" width="365" height="116" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="476" y="303" fill={accentIndigo} fontSize="10" fontWeight="700">SMARTQUOTAS (quotas.json)</text>
        <text x="476" y="322" fill={textMain} fontSize="12" fontWeight="700">Directory &amp; Tenant Capacity Accounting</text>
        <text x="476" y="341" fill={textSub} fontSize="10">• usage.fslogical (User Data) vs. usage.fsphysical (FEC)</text>
        <text x="476" y="358" fill={accentAmber} fontSize="10" fontWeight="700">NEVER sum fslogical + fsphysical!</text>
        <text x="476" y="375" fill={textSub} fontSize="10">• Loop ?resume= for 1,000+ directory quotas</text>

        <rect x="845" y="282" width="359" height="116" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="861" y="303" fill={accentEmerald} fontSize="10" fontWeight="700">SYNCIQ DR, SNAPSHOTS &amp; SMARTLOCK</text>
        <text x="861" y="322" fill={textMain} fontSize="12" fontWeight="700">Replication &amp; WORM Compliance</text>
        <text x="861" y="341" fill={textSub} fontSize="10">• SyncIQ Policies &amp; Reports (synciq_policies.json)</text>
        <text x="861" y="358" fill={textSub} fontSize="10">• SnapshotIQ &amp; Schedules (snapshots.json)</text>
        <text x="861" y="375" fill={textSub} fontSize="10">• SmartLock WORM Domains (Tier 3 SecurityAdmin)</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="428" width="1200" height="172" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="448" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — SINGLE /ifs GLOBAL NAMESPACE, SMARTPOOLS TIERS &amp; CLUSTER HARDWARE
        </text>

        <rect x="36" y="462" width="380" height="122" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="52" y="483" fill={accentCyan} fontSize="10" fontWeight="700">/ifs GLOBAL NAMESPACE (cluster_statfs.json)</text>
        <text x="52" y="502" fill={textMain} fontSize="12" fontWeight="700">f_blocks × f_bsize = Raw Capacity Bytes</text>
        <text x="52" y="521" fill={textSub} fontSize="10">• Single unified scale-out filesystem across all nodes</text>
        <text x="52" y="538" fill={textSub} fontSize="10">• FilePool Policies &amp; CloudPools Tiering (Extended)</text>

        <rect x="436" y="462" width="372" height="122" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="452" y="483" fill={accentIndigo} fontSize="10" fontWeight="700">NODE POOLS &amp; HARDWARE (cluster_nodes.json)</text>
        <text x="452" y="502" fill={textMain} fontSize="12" fontWeight="700">F210/F710/F910 · H700 · A300 · Gen6</text>
        <text x="452" y="521" fill={textSub} fontSize="10">• Erasure Coding Protection (+2d:1n, +2n)</text>
        <text x="452" y="538" fill={textSub} fontSize="10">• Node LNN, Serial Numbers &amp; Drive Bays</text>

        <rect x="828" y="462" width="376" height="122" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="844" y="483" fill={accentEmerald} fontSize="10" fontWeight="700">NETWORKING &amp; EVENTS (network_pools.json)</text>
        <text x="844" y="502" fill={textMain} fontSize="12" fontWeight="700">Groupnets · Subnets · SmartConnect IP Pools</text>
        <text x="844" y="521" fill={textSub} fontSize="10">• Active Unresolved Events (active_events.json)</text>
        <text x="844" y="538" fill={textSub} fontSize="10">• Protocol Audit &amp; TLS Certs (Tier 2 / Tier 3)</text>
      </svg>
    );
  };

  const renderProxmoxVeSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Proxmox VE 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="pve-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="pve-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Proxmox VE ({view.tier.shortName ?? view.tier.name}) — Multi-Master pmxcfs Control Plane vs. Compute &amp; Storage
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          Stateless PVEAPIToken Collection over HTTPS TCP 8006 (PVEAuditor on /, --privsep 0) or SSH pvesh · RFC 5737 Test IP 192.0.2.70
        </text>

        {/* TOP LANE */}
        <rect x="20" y="64" width="1200" height="168" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — COLLECTION &amp; MULTI-MASTER CONTROL PLANE (PORT 8006 REST / PORT 22 PVESH)
        </text>

        <rect x="36" y="98" width="235" height="118" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python REST / Bash pvesh</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_proxmox_api.py (:8006)</text>
        <text x="50" y="172" fill={textSub} fontSize="10.5">collect_proxmox_pvesh.sh (:22)</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">PVEAuditor on / (--privsep 0)</text>

        <line x1="271" y1="156" x2="365" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#pve-arrow-indigo)" />
        <text x="318" y="140" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS TCP 8006</text>
        <text x="318" y="173" textAnchor="middle" fill={textSub} fontSize="9.5">PVEAPIToken (Stateless)</text>

        <rect x="373" y="114" width="155" height="84" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="450" y="138" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">Management VLAN</text>
        <text x="450" y="156" textAnchor="middle" fill={textSub} fontSize="10">Any 1 Online PVE Node</text>
        <text x="450" y="173" textAnchor="middle" fill={textSub} fontSize="10">Proxies Cluster Queries</text>

        <line x1="528" y1="156" x2="604" y2="156" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#pve-arrow-indigo)" />

        <rect x="612" y="96" width="592" height="122" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="628" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">PROXMOX VE CLUSTER (PVE-CLU-01 · pmxcfs / COROSYNC · 192.0.2.70)</text>
        <text x="628" y="135" fill={textMain} fontSize="13" fontWeight="700">pveproxy (:8006/api2/json/*) — No Separate vCenter Required</text>

        <rect x="628" y="146" width="180" height="60" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="638" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Cluster Resources</text>
        <text x="638" y="180" fill={textSub} fontSize="9.5">cluster_resources.json</text>
        <text x="638" y="194" fill={accentEmerald} fontSize="9.5" fontWeight="600">All Nodes/VMs/Storage</text>

        <rect x="818" y="146" width="180" height="60" rx="6" fill="#f8fafc" stroke={borderColor} />
        <text x="828" y="164" fill={textMain} fontSize="10.5" fontWeight="700">HA, Backups &amp; Tasks</text>
        <text x="828" y="180" fill={textSub} fontSize="9.5">ha_resources.json</text>
        <text x="828" y="194" fill={textSub} fontSize="9.5">backup_jobs.json</text>

        <rect x="1008" y="146" width="180" height="60" rx="6" fill="#f8fafc" stroke={borderColor} />
        <text x="1018" y="164" fill={textMain} fontSize="10.5" fontWeight="700">RBAC, Firewall &amp; Logs</text>
        <text x="1018" y="180" fill={textSub} fontSize="9.5">access_rbac.json</text>
        <text x="1018" y="194" fill={accentAmber} fontSize="9.5">Sys.Syslog (Tier 2)</text>

        {/* MIDDLE LANE */}
        <rect x="20" y="248" width="1200" height="164" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="268" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — COMPUTE NODES &amp; WORKLOAD LAYER (QEMU KVM VMs + LXC CONTAINERS)
        </text>

        <rect x="36" y="282" width="365" height="116" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="52" y="303" fill={accentIndigo} fontSize="10" fontWeight="700">PHYSICAL PVE NODES (nodes.json)</text>
        <text x="52" y="322" fill={textMain} fontSize="12" fontWeight="700">pve-node-01 / pve-node-02 / pve-node-03</text>
        <text x="52" y="341" fill={textSub} fontSize="10">• CPU Cores, RAM Bytes, Kernel &amp; PVE Version</text>
        <text x="52" y="358" fill={textSub} fontSize="10">• Enterprise Subscription Status (Active/NotFound)</text>
        <text x="52" y="375" fill={textSub} fontSize="10">• APT Pending Security Updates (Extended)</text>

        <line x1="401" y1="340" x2="452" y2="340" stroke={accentCyan} strokeWidth="2" markerEnd="url(#pve-arrow-cyan)" />

        <rect x="460" y="282" width="365" height="116" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.6" />
        <text x="476" y="303" fill={accentCyan} fontSize="10" fontWeight="700">QEMU / KVM VIRTUAL MACHINES (qemu_vms.json)</text>
        <text x="476" y="322" fill={textMain} fontSize="12" fontWeight="700">vmid: 100..999 (Exclude template == 1)</text>
        <text x="476" y="341" fill={textSub} fontSize="10">• vCPU, RAM, Provisioned Disk &amp; Hardware Config</text>
        <text x="476" y="358" fill={textSub} fontSize="10">• VM Snapshots (qemu_snapshots.json)</text>
        <text x="476" y="375" fill={textSub} fontSize="10">• Guest Agent IPv4 (Optional; HTTP 500 if agentless)</text>

        <rect x="845" y="282" width="359" height="116" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="861" y="303" fill={accentEmerald} fontSize="10" fontWeight="700">LXC LINUX CONTAINERS (lxc_containers.json)</text>
        <text x="861" y="322" fill={textMain} fontSize="12" fontWeight="700">vmid: 200..999 (Shared Host Kernel)</text>
        <text x="861" y="341" fill={textSub} fontSize="10">• Separate from QEMU for Migration Sizing</text>
        <text x="861" y="358" fill={textSub} fontSize="10">• RootFS, CPU, RAM &amp; Resource Pools</text>
        <text x="861" y="375" fill={textSub} fontSize="10">• HA Managed Services &amp; ZFS Replication</text>

        {/* BOTTOM LANE */}
        <rect x="20" y="428" width="1200" height="172" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="448" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — STORAGE POOLS, CEPH HCI &amp; HOST NETWORKING / SDN DATA PLANE
        </text>

        <rect x="36" y="462" width="380" height="122" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="52" y="483" fill={accentCyan} fontSize="10" fontWeight="700">SHARED &amp; LOCAL STORAGE (node_storage.json)</text>
        <text x="52" y="502" fill={textMain} fontSize="12" fontWeight="700">Ceph RBD · NFS · iSCSI · ZFS · LVM-Thin · PBS</text>
        <text x="52" y="521" fill={textSub} fontSize="10">• Raw Total / Used Bytes per Storage Pool</text>
        <text x="52" y="538" fill={accentAmber} fontSize="10" fontWeight="700">CRITICAL: Deduplicate shared == 1 across nodes!</text>
        <text x="52" y="555" fill={textSub} fontSize="10">• Prevents Nx capacity multiplication in clusters</text>

        <rect x="436" y="462" width="372" height="122" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="452" y="483" fill={accentIndigo} fontSize="10" fontWeight="700">PHYSICAL DISKS &amp; CEPH HCI (node_disks.json)</text>
        <text x="452" y="502" fill={textMain} fontSize="12" fontWeight="700">NVMe / SSD / HDD SMART Health &amp; Wearout</text>
        <text x="452" y="521" fill={textSub} fontSize="10">• Optional Ceph Health &amp; Pools (ceph_status.json)</text>
        <text x="452" y="538" fill={textSub} fontSize="10">• Local LVM &amp; ZFS Pool Inspection (Extended)</text>

        <rect x="828" y="462" width="376" height="122" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="844" y="483" fill={accentEmerald} fontSize="10" fontWeight="700">BRIDGES, BONDS &amp; PROXMOX SDN (node_network.json)</text>
        <text x="844" y="502" fill={textMain} fontSize="12" fontWeight="700">vmbr0 (VLAN-Aware) · bond0 · VXLAN / EVPN</text>
        <text x="844" y="521" fill={textSub} fontSize="10">• Physical NICs, CIDRs, Gateways &amp; DNS</text>
        <text x="844" y="538" fill={textSub} fontSize="10">• Cluster SDN VNets (sdn_vnets.json — PVE 8/9)</text>
      </svg>
    );
  };

  const renderDellDataDomainSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.72)';
    const borderColor = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Dell PowerProtect Data Domain 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="dd-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="dd-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
          <marker id="dd-arrow-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
        </defs>

        <rect x="0" y="0" width="1240" height="620" rx="10" fill={bg} />
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Dell PowerProtect Data Domain ({view.tier.shortName ?? view.tier.name}) — Control Plane vs. Deduplicated Data Plane
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          Read-Only Metadata Collection over HTTPS TCP 3009 (X-DD-AUTH-TOKEN + DELETE /auth) or SSH TCP 22 · RFC 5737 Test IP 192.0.2.80
        </text>

        {/* TOP LANE — COLLECTION & CONTROL PLANE */}
        <rect x="20" y="64" width="1200" height="170" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1.2" />
        <text x="36" y="84" fill={accentIndigo} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          TOP — COLLECTION &amp; CONTROL PLANE (PORT 3009 REST / PORT 22 SSH)
        </text>

        <rect x="36" y="98" width="235" height="120" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.6" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python 2-File REST / Bash</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_dd_api.py (Stdlib :3009)</text>
        <text x="50" y="172" fill={textSub} fontSize="10.5">collect_dd_ssh.sh (TCP 22 Fallback)</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Role: user (Tier 1 Read-Only)</text>

        <line x1="271" y1="158" x2="365" y2="158" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#dd-arrow-indigo)" />
        <text x="318" y="142" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS TCP 3009</text>
        <text x="318" y="175" textAnchor="middle" fill={textSub} fontSize="9.5">X-DD-AUTH-TOKEN</text>

        <rect x="373" y="114" width="155" height="88" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="450" y="138" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">Management VLAN</text>
        <text x="450" y="156" textAnchor="middle" fill={textSub} fontSize="10">Inbound TCP 3009 / 22</text>
        <text x="450" y="173" textAnchor="middle" fill={textSub} fontSize="10">ethMa Management IP</text>
        <text x="450" y="190" textAnchor="middle" fill={accentAmber} fontSize="9.5" fontWeight="600">NOT Port 443 for REST</text>

        <line x1="528" y1="158" x2="604" y2="158" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#dd-arrow-indigo)" />

        <rect x="612" y="96" width="592" height="124" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="628" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">DELL POWERPROTECT DATA DOMAIN (192.0.2.80 · DDPE OR DDVE)</text>
        <text x="628" y="135" fill={textMain} fontSize="13" fontWeight="700">dd9400-prod-01.corp.local — DDOS 8.6 LTS / 8.3 LTS / 7.13 LTS</text>

        <rect x="628" y="146" width="180" height="62" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="638" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Embedded REST (:3009)</text>
        <text x="638" y="180" fill={textSub} fontSize="9.5">/rest/v1.0 &amp; /rest/v2.0</text>
        <text x="638" y="195" fill={accentEmerald} fontSize="9.5" fontWeight="600">DELETE /auth in finally:</text>

        <rect x="818" y="146" width="180" height="62" rx="6" fill="#f8fafc" stroke={borderColor} />
        <text x="828" y="164" fill={textMain} fontSize="10.5" fontWeight="700">System, Licenses &amp; Alerts</text>
        <text x="828" y="180" fill={textSub} fontSize="9.5">system.json · licenses.json</text>
        <text x="828" y="195" fill={textSub} fontSize="9.5">alerts.json · users.json</text>

        <rect x="1008" y="146" width="180" height="62" rx="6" fill="#f8fafc" stroke={borderColor} />
        <text x="1018" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Network &amp; RBAC Engine</text>
        <text x="1018" y="180" fill={textSub} fontSize="9.5">networks.json · ports.json</text>
        <text x="1018" y="195" fill={textSub} fontSize="9.5">user / limited-admin / security</text>

        {/* MIDDLE LANE — LOGICAL PROTECTION & ACCESS LAYER */}
        <rect x="20" y="250" width="1200" height="162" rx="10" fill={laneMidBg} stroke={borderColor} strokeWidth="1.2" />
        <text x="36" y="270" fill={textSub} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          MIDDLE — LOGICAL PROTECTION &amp; ACCESS LAYER (DDBOOST / NFS / CIFS / VTL → MTREES)
        </text>

        <rect x="36" y="284" width="275" height="114" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="50" y="305" fill={accentIndigo} fontSize="10" fontWeight="700">BACKUP SERVERS &amp; CLIENTS</text>
        <text x="50" y="324" fill={textMain} fontSize="12" fontWeight="700">Veeam / NetWorker / PPDM / RMAN</text>
        <text x="50" y="343" fill={textSub} fontSize="10">• DD Boost (IP / FC) · NFS · CIFS · VTL</text>
        <text x="50" y="360" fill={textSub} fontSize="10">• ddboost_storage_units.json</text>
        <text x="50" y="377" fill={textSub} fontSize="10">• ddboost_clients.json (Tier 2)</text>

        <line x1="311" y1="341" x2="365" y2="341" stroke={accentCyan} strokeWidth="2" markerEnd="url(#dd-arrow-cyan)" />

        <rect x="373" y="284" width="430" height="114" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.6" />
        <text x="389" y="305" fill={accentCyan} fontSize="10" fontWeight="700">MTREES (/data/col1/&lt;name&gt;) — mtrees.json</text>
        <text x="389" y="324" fill={textMain} fontSize="12" fontWeight="700">RW Primary vs. RO DR Replica Separation</text>
        <text x="389" y="343" fill={textSub} fontSize="10">• Pre-Comp Logical vs. Post-Comp Physical Accounting</text>
        <text x="389" y="360" fill={textSub} fontSize="10">• Retention Lock WORM (Governance / Compliance — Tier 3)</text>
        <text x="389" y="377" fill={textSub} fontSize="10">• Smart Quotas (mtree_quotas.json) &amp; Snapshots</text>

        <line x1="803" y1="341" x2="862" y2="341" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#dd-arrow-emerald)" />

        <rect x="870" y="284" width="334" height="114" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="886" y="305" fill={accentEmerald} fontSize="10" fontWeight="700">REPLICATION CONTEXTS (replications.json)</text>
        <text x="886" y="324" fill={textMain} fontSize="12" fontWeight="700">Remote DR Data Domain Vault</text>
        <text x="886" y="343" fill={textSub} fontSize="10">• Source RW MTree → Destination RO MTree</text>
        <text x="886" y="360" fill={textSub} fontSize="10">• Synced-As-Of Epoch &amp; Replication Lag (s)</text>
        <text x="886" y="377" fill={textSub} fontSize="10">• Cyber Recovery Air-Gap Vault Support</text>

        {/* BOTTOM LANE — PHYSICAL / VIRTUAL STORAGE DATA PLANE */}
        <rect x="20" y="428" width="1200" height="172" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1.2" />
        <text x="36" y="448" fill={accentCyan} fontSize="10.5" fontWeight="700" letterSpacing="0.8">
          BOTTOM — DDOS FILESYSTEM &amp; TIERED STORAGE DATA PLANE (ZERO COLLECTOR DATA-PLANE IMPACT)
        </text>

        <rect x="36" y="462" width="375" height="122" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="52" y="483" fill={accentCyan} fontSize="10" fontWeight="700">SISL INLINE DEDUPLICATION ENGINE</text>
        <text x="52" y="502" fill={textMain} fontSize="12" fontWeight="700">DDOS Filesystem (filesystems.json)</text>
        <text x="52" y="521" fill={textSub} fontSize="10">• Active Tier Total / Used / Available (Raw Bytes)</text>
        <text x="52" y="538" fill={textSub} fontSize="10">• Cleanable Space awaiting weekly Cleaning job</text>
        <text x="52" y="555" fill={textSub} fontSize="10">• Global Compression Factor (e.g. 15.0x)</text>
        <text x="52" y="572" fill={accentAmber} fontSize="9.5" fontWeight="600">Never sum Pre-Comp + Post-Comp!</text>

        <rect x="431" y="462" width="375" height="122" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="447" y="483" fill={accentIndigo} fontSize="10" fontWeight="700">ACTIVE TIER (DDPE HARDWARE vs. DDVE)</text>
        <text x="447" y="502" fill={textMain} fontSize="12" fontWeight="700">Enclosures &amp; Disks (enclosures.json / disks.json)</text>
        <text x="447" y="521" fill={textSub} fontSize="10">• DDPE: ES40 / DS60 Shelves, RAID-6, NVRAM, FC HBAs</text>
        <text x="447" y="538" fill={textSub} fontSize="10">• DDVE: Virtual Hypervisor / Cloud Disks (Empty Shelves OK)</text>
        <text x="447" y="555" fill={textSub} fontSize="10">• Drive States: in_use / spare / failed</text>

        <rect x="826" y="462" width="378" height="122" rx="8" fill={cardBg} stroke={borderColor} strokeWidth="1.4" />
        <text x="842" y="483" fill={accentEmerald} fontSize="10" fontWeight="700">CLOUD TIER LTR (OPTIONAL · cloud_units.json)</text>
        <text x="842" y="502" fill={textMain} fontSize="12" fontWeight="700">AWS S3 / Azure Blob / Dell ECS</text>
        <text x="842" y="521" fill={textSub} fontSize="10">• Aged Long-Term Retention Object Buckets</text>
        <text x="842" y="538" fill={textSub} fontSize="10">• Separate Active vs. Cloud Tier Capacity Columns</text>
        <text x="842" y="555" fill={textSub} fontSize="10">• Empty cloud_units[] normal when LTR not licensed</text>
      </svg>
    );
  };

  const renderVeeamVbrSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const cardSoft = '#f1f5f9';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentAmber = '#d97706';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="Veeam Backup and Replication 2D Collection Architecture Diagram"
      >
        <defs>
          <marker id="vbr-arrow-indigo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="vbr-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="vbr-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        {/* Title */}
        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          Veeam Backup &amp; Replication ({view.tier.shortName ?? view.tier.name}) — Control Plane vs. Data Plane
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11">
          Read-Only Metadata Collection over HTTPS TCP 9419 (Bearer + x-api-version: 1.3-rev2 / 1.2-rev1) · Zero Data-Plane Impact · RFC 5737 Test IPs
        </text>

        {/* TOP LANE — COLLECTION & CONTROL PLANE */}
        <rect x="20" y="64" width="1200" height="170" rx="10" fill={laneTopBg} stroke="#c7d2fe" strokeWidth="1" />
        <text x="36" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.6">
          TOP — COLLECTION &amp; CONTROL PLANE (METADATA QUERIED READ-ONLY)
        </text>

        {/* Collector Jump Host */}
        <rect x="36" y="98" width="235" height="120" rx="8" fill={cardBg} stroke={accentIndigo} strokeWidth="1.5" />
        <text x="50" y="119" fill={accentIndigo} fontSize="10" fontWeight="700">COLLECTOR JUMP HOST</text>
        <text x="50" y="138" fill={textMain} fontSize="12.5" fontWeight="700">Python 2-File REST / PS</text>
        <text x="50" y="156" fill={textSub} fontSize="10.5">collect_veeam_api.py (Stdlib)</text>
        <text x="50" y="172" fill={textSub} fontSize="10.5">collect_veeam_ps.ps1 (Win Fallback)</text>
        <rect x="50" y="184" width="206" height="22" rx="4" fill="#eef2ff" />
        <text x="58" y="199" fill={accentIndigo} fontSize="10" fontWeight="600">Role: Veeam Backup Viewer (RO)</text>

        {/* Arrow Collector -> Firewall */}
        <line x1="271" y1="158" x2="365" y2="158" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#vbr-arrow-indigo)" />
        <text x="318" y="142" textAnchor="middle" fill={accentIndigo} fontSize="10" fontWeight="700">HTTPS TCP 9419</text>
        <text x="318" y="175" textAnchor="middle" fill={textSub} fontSize="9.5">Bearer + x-api-version</text>

        {/* Firewall / Management VLAN */}
        <rect x="372" y="114" width="160" height="88" rx="8" fill={cardSoft} stroke={border} strokeWidth="1.5" strokeDasharray="4 3" />
        <text x="452" y="142" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">Firewall / Mgmt</text>
        <text x="452" y="159" textAnchor="middle" fill={textMain} fontSize="11.5" fontWeight="700">VLAN</text>
        <text x="452" y="180" textAnchor="middle" fill={textSub} fontSize="9.5">Inbound :9419 (REST)</text>
        <text x="452" y="193" textAnchor="middle" fill={textSub} fontSize="9.5">or :9392 (Win PS)</text>

        {/* Arrow Firewall -> VBR Server */}
        <line x1="532" y1="158" x2="606" y2="158" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#vbr-arrow-indigo)" />

        {/* Veeam Backup Server */}
        <rect x="614" y="96" width="590" height="124" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.8" />
        <text x="630" y="117" fill={accentEmerald} fontSize="10" fontWeight="700">VEEAM BACKUP SERVER (CONTROL PLANE · 192.0.2.120)</text>
        <text x="630" y="135" fill={textMain} fontSize="13" fontWeight="700">VBR-PROD-01.corp.local — Hardened Linux VSA (v13+) or Windows VBR</text>

        {/* 3 Control Plane Sub-boxes */}
        <rect x="630" y="146" width="178" height="62" rx="6" fill="#ecfdf5" stroke="#a7f3d0" />
        <text x="640" y="164" fill={textMain} fontSize="10.5" fontWeight="700">REST API Service (:9419)</text>
        <text x="640" y="179" fill={textSub} fontSize="9.5">/api/oauth2/token &amp; logout</text>
        <text x="640" y="194" fill={textSub} fontSize="9.5">20 GET /api/v1/* endpoints</text>

        <rect x="818" y="146" width="178" height="62" rx="6" fill="#f8fafc" stroke={border} />
        <text x="828" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Configuration Database</text>
        <text x="828" y="179" fill={textSub} fontSize="9.5">PostgreSQL / MS SQL</text>
        <text x="828" y="194" fill={textSub} fontSize="9.5">Encrypted Config Backup</text>

        <rect x="1006" y="146" width="184" height="62" rx="6" fill="#fffbeb" stroke="#fde68a" />
        <text x="1016" y="164" fill={textMain} fontSize="10.5" fontWeight="700">Security &amp; Malware</text>
        <text x="1016" y="179" fill={textSub} fontSize="9.5">Security Analyzer Checks</text>
        <text x="1016" y="194" fill={accentAmber} fontSize="9.5">Ransomware Scan Events</text>

        {/* MIDDLE LANE — ORCHESTRATION & INFRASTRUCTURE */}
        <rect x="20" y="250" width="1200" height="142" rx="10" fill={laneMidBg} stroke={border} strokeWidth="1" />
        <text x="36" y="270" fill={textSub} fontSize="11" fontWeight="700" letterSpacing="0.6">
          MIDDLE — ORCHESTRATION &amp; INFRASTRUCTURE (DATA MOVERS — NEVER QUERIED DIRECTLY BY COLLECTOR)
        </text>

        {/* Managed Servers */}
        <rect x="36" y="284" width="350" height="94" rx="8" fill={cardBg} stroke={border} strokeWidth="1.2" />
        <text x="50" y="305" fill={textMain} fontSize="12" fontWeight="700">Managed Servers (Sources)</text>
        <text x="50" y="324" fill={textSub} fontSize="10.5">VMware vCenter / ESXi (198.51.100.10)</text>
        <text x="50" y="340" fill={textSub} fontSize="10.5">Hyper-V · Nutanix AHV · Proxmox VE · NAS</text>
        <text x="50" y="356" fill={textSub} fontSize="10.5">Physical Windows / Linux Agents · Entra ID</text>

        {/* Arrow Managed -> Proxies */}
        <line x1="386" y1="331" x2="452" y2="331" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#vbr-arrow-green)" />

        {/* Backup Proxies */}
        <rect x="460" y="284" width="330" height="94" rx="8" fill={cardBg} stroke={border} strokeWidth="1.2" />
        <text x="474" y="305" fill={textMain} fontSize="12" fontWeight="700">Backup Proxies (Data Movers)</text>
        <text x="474" y="324" fill={textSub} fontSize="10.5">PROXY-LNX-01.corp.local (HotAdd / Direct SAN)</text>
        <text x="474" y="340" fill={textSub} fontSize="10.5">Reads VM/agent blocks, compresses &amp; dedupes</text>
        <text x="474" y="356" fill={textSub} fontSize="10.5">Parallel task slots tracked via proxies.json</text>

        {/* Arrow Proxies -> Jobs & Sessions */}
        <line x1="790" y1="331" x2="854" y2="331" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#vbr-arrow-green)" />

        {/* Jobs & Sessions */}
        <rect x="862" y="284" width="342" height="94" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.4" />
        <text x="876" y="305" fill={textMain} fontSize="12" fontWeight="700">Backup Jobs &amp; Sessions</text>
        <text x="876" y="324" fill={textSub} fontSize="10.5">jobs.json + job_states.json (Schedules &amp; SLA)</text>
        <text x="876" y="340" fill={textSub} fontSize="10.5">sessions.json (createdAfterFilter 7–30 Days)</text>
        <text x="876" y="356" fill={accentEmerald} fontSize="10" fontWeight="600">Orchestrated by VBR Control Plane ↑</text>

        {/* Vertical control arrow VBR -> Jobs */}
        <line x1="1032" y1="220" x2="1032" y2="278" stroke={accentEmerald} strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#vbr-arrow-green)" />
        {/* Vertical data arrow Jobs -> Bottom Storage */}
        <line x1="1032" y1="378" x2="1032" y2="430" stroke={accentCyan} strokeWidth="2" markerEnd="url(#vbr-arrow-cyan)" />

        {/* BOTTOM LANE — STORAGE & PROTECTION DATA PLANE */}
        <rect x="20" y="408" width="1200" height="196" rx="10" fill={laneBotBg} stroke="#a5f3fc" strokeWidth="1" />
        <text x="36" y="428" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.6">
          BOTTOM — STORAGE &amp; PROTECTION DATA PLANE (SOBR TIERS, BACKUPS &amp; RESTORE POINTS)
        </text>

        {/* SOBR & Standalone Repositories */}
        <rect x="36" y="440" width="760" height="148" rx="8" fill={cardBg} stroke={accentCyan} strokeWidth="1.5" />
        <text x="52" y="460" fill={textMain} fontSize="12" fontWeight="700">
          Scale-Out Backup Repositories (SOBR) &amp; Standalone Repositories
        </text>
        <text x="52" y="476" fill={textSub} fontSize="10">
          Capacity metrics sourced from repositories/states (never double-count SOBR parent + child extents; S3 capacityGB = 0)
        </text>

        {/* Performance Tier */}
        <rect x="52" y="488" width="234" height="86" rx="6" fill="#ecfeff" stroke="#a5f3fc" />
        <text x="62" y="506" fill={accentCyan} fontSize="10.5" fontWeight="700">Performance Tier</text>
        <text x="62" y="522" fill={textMain} fontSize="10">Hardened Linux XFS Immutable</text>
        <text x="62" y="537" fill={textSub} fontSize="9.5">192.0.2.125 · 30d Lock</text>
        <text x="62" y="552" fill={textSub} fontSize="9.5">Windows ReFS / Dedupe Appliance</text>

        {/* Capacity Tier */}
        <rect x="298" y="488" width="234" height="86" rx="6" fill="#f0f9ff" stroke="#bae6fd" />
        <text x="308" y="506" fill={accentCyan} fontSize="10.5" fontWeight="700">Capacity Tier (Object Lock)</text>
        <text x="308" y="522" fill={textMain} fontSize="10">S3 Compatible / Azure Blob</text>
        <text x="308" y="537" fill={textSub} fontSize="9.5">Copy &amp; Move Policies · 60d Lock</text>
        <text x="308" y="552" fill={textSub} fontSize="9.5">capacityGB: 0 (unbounded)</text>

        {/* Archive Tier */}
        <rect x="544" y="488" width="236" height="86" rx="6" fill={cardSoft} stroke={border} />
        <text x="554" y="506" fill={textSub} fontSize="10.5" fontWeight="700">Archive Tier</text>
        <text x="554" y="522" fill={textMain} fontSize="10">Long-Term Cold Storage</text>
        <text x="554" y="537" fill={textSub} fontSize="9.5">AWS Glacier / Azure Archive</text>
        <text x="554" y="552" fill={textSub} fontSize="9.5">GFS Yearly Retention</text>

        {/* Arrow Repositories -> Backups / Restore Points */}
        <line x1="796" y1="514" x2="852" y2="514" stroke={accentCyan} strokeWidth="2" markerEnd="url(#vbr-arrow-cyan)" />

        {/* Backups -> Protected Objects -> Restore Points */}
        <rect x="860" y="440" width="344" height="148" rx="8" fill={cardBg} stroke={accentEmerald} strokeWidth="1.5" />
        <text x="876" y="460" fill={accentEmerald} fontSize="10.5" fontWeight="700">RECOVERY POSTURE &amp; CYBER RESILIENCE</text>
        <text x="876" y="480" fill={textMain} fontSize="11.5" fontWeight="700">Backups → Protected Objects → Restore Points</text>
        <text x="876" y="500" fill={textSub} fontSize="10">• backups.json &amp; backup_objects.json (Counts &amp; Platform)</text>
        <text x="876" y="518" fill={textSub} fontSize="10">• restore_points.json (Latest RPO creationTime)</text>
        <text x="876" y="536" fill={textSub} fontSize="10">• immutabilityExpirationDate (Ransomware Lock Proof)</text>
        <text x="876" y="554" fill={textSub} fontSize="10">• malwareStatus (Clean / Suspicious / Infected)</text>
        <text x="876" y="572" fill={accentAmber} fontSize="9.5" fontWeight="600">External Master DB: VBR v12 EOS Feb 2027 (KB2053)</text>
      </svg>
    );
  };

  const renderIbmFlashSystemSvg = () => {
    const bg = '#f8fafc';
    const cardBg = '#ffffff';
    const cardSoft = '#f1f5f9';
    const laneTopBg = 'rgba(238, 242, 255, 0.78)';
    const laneMidBg = 'rgba(241, 245, 249, 0.85)';
    const laneBotBg = 'rgba(236, 254, 255, 0.78)';
    const border = '#cbd5e1';
    const textMain = '#0f172a';
    const textSub = '#475569';
    const accentIndigo = '#4f46e5';
    const accentEmerald = '#059669';
    const accentCyan = '#0891b2';
    const accentSlate = '#334155';

    return (
      <svg
        viewBox="0 0 1240 620"
        className="w-full h-auto min-w-[780px] select-none rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70"
        role="img"
        aria-label="IBM FlashSystem and SAN Volume Controller Storage Virtualize Architecture"
      >
        <defs>
          <marker id="ibm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentIndigo} />
          </marker>
          <marker id="ibm-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentEmerald} />
          </marker>
          <marker id="ibm-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill={accentCyan} />
          </marker>
        </defs>

        <rect width="1240" height="620" rx="12" fill={bg} />

        <text x="28" y="30" fill={textMain} fontSize="15" fontWeight="700">
          IBM FlashSystem &amp; SAN Volume Controller ({view.tier.shortName ?? view.tier.name}) — Storage Virtualize
        </text>
        <text x="28" y="48" fill={textSub} fontSize="11.5">
          {view.version.label} · IBM-FS5300-01 (192.0.2.85 · Port 7443 POST-Only) · Monitor Role · &#123;&quot;bytes&quot;: true&#125;
        </text>

        {/* Top Control Plane */}
        <rect x="24" y="64" width="1192" height="142" rx="10" fill={laneTopBg} stroke={accentIndigo} strokeOpacity="0.35" strokeWidth="1.2" />
        <text x="40" y="84" fill={accentIndigo} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          1. CONTROL PLANE (HTTPS 7443 POST-ONLY · X-Auth-Token JWT | SSH TCP 22 svcinfo ls* -bytes -delim , · Monitor ROLE)
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ibm_collector')} onClick={() => setHoveredBlockId('ibm_collector')}>
          <rect x="44" y="96" width="286" height="96" rx="8" fill={cardBg} stroke={hoveredBlockId === 'ibm_collector' ? accentEmerald : accentIndigo} strokeWidth="1.8" />
          <text x="60" y="118" fill={textMain} fontSize="12" fontWeight="700">Collector Script (Python 7443 / Bash 22)</text>
          <text x="60" y="136" fill={textSub} fontSize="10.5">REST: collect_ibm_sv_api.py (POST Only!)</text>
          <text x="60" y="152" fill={textSub} fontSize="10.5">SSH: collect_ibm_sv_cli.sh (-delim ,)</text>
          <text x="60" y="174" fill={accentEmerald} fontSize="10" fontWeight="600">
            Re-auths automatically on 1-hr 403 expiry
          </text>
        </g>

        <line x1="330" y1="144" x2="438" y2="144" stroke={accentIndigo} strokeWidth="2" markerEnd="url(#ibm-arrow)" />
        <rect x="338" y="116" width="92" height="20" rx="4" fill={cardBg} />
        <text x="384" y="130" textAnchor="middle" fill={accentIndigo} fontSize="9.5" fontWeight="700">TCP 7443 / 22</text>
        <text x="384" y="160" textAnchor="middle" fill={textSub} fontSize="8.5">POST /rest/v1/auth</text>
        <text x="384" y="172" textAnchor="middle" fill={textSub} fontSize="8.5">X-Auth-Token JWT</text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ibm_cfg')} onClick={() => setHoveredBlockId('ibm_cfg')}>
          <rect x="444" y="98" width="286" height="92" rx="8" fill={cardBg} stroke={hoveredBlockId === 'ibm_cfg' ? accentIndigo : border} strokeWidth="1.6" />
          <text x="460" y="120" fill={textMain} fontSize="12.5" fontWeight="700">Cluster Config Node IP</text>
          <text x="460" y="138" fill={textSub} fontSize="10.5">https://192.0.2.85:7443/rest/explorer/</text>
          <text x="460" y="156" fill={accentCyan} fontSize="10" fontWeight="600">Role: Monitor (-disablerest no)</text>
          <text x="460" y="174" fill={textSub} fontSize="9.5">40 concurrent REST session cluster cap</text>
        </g>

        <line x1="730" y1="144" x2="788" y2="144" stroke={accentEmerald} strokeWidth="2" markerEnd="url(#ibm-arrow-green)" />
        <text x="759" y="134" textAnchor="middle" fill={accentEmerald} fontSize="9" fontWeight="700">POST</text>
        <text x="759" y="158" textAnchor="middle" fill={accentEmerald} fontSize="9" fontWeight="700">bytes:true</text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ibm_sv_engine')} onClick={() => setHoveredBlockId('ibm_sv_engine')}>
          <rect x="794" y="96" width="404" height="96" rx="8" fill={cardBg} stroke={hoveredBlockId === 'ibm_sv_engine' ? accentIndigo : accentEmerald} strokeWidth="1.8" />
          <text x="810" y="118" fill={textMain} fontSize="12.5" fontWeight="700">
            IBM Storage Virtualize 9.1 / 8.7 Engine
          </text>
          <rect x="810" y="128" width="244" height="30" rx="5" fill={cardSoft} stroke={border} strokeWidth="1" />
          <text x="820" y="147" fill={textMain} fontSize="10" fontWeight="600">
            23 POST /rest/v1/ls* + 24 svcinfo CSVs
          </text>
          <rect x="1062" y="128" width="124" height="30" rx="5" fill="#ecfdf5" stroke={accentEmerald} strokeWidth="1" />
          <text x="1124" y="141" textAnchor="middle" fill={accentEmerald} fontSize="9" fontWeight="700">9.1.0.8 / 9.1.3.4</text>
          <text x="1124" y="153" textAnchor="middle" fill={accentEmerald} fontSize="9" fontWeight="700">8.7.0.14 LTS</text>
          <text x="810" y="178" fill={textSub} fontSize="9.5">
            Unified OS across FlashSystem 5015–7600 / C200–C300 / SVC / Storwize
          </text>
        </g>

        <line x1="620" y1="206" x2="620" y2="254" stroke={accentIndigo} strokeWidth="1.8" strokeDasharray="5,3" markerEnd="url(#ibm-arrow)" />

        {/* Center Virtualization & Pool Core */}
        <rect x="24" y="232" width="1192" height="168" rx="10" fill={laneMidBg} stroke={border} strokeWidth="1.2" />
        <text x="40" y="252" fill={accentSlate} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          2. VIRTUALIZATION &amp; POOL CORE (ENCLOSURES / CANISTERS -&gt; FCM DRIVES &amp; DRAID / EXTERNAL MDISKS -&gt; PARENT &amp; CHILD POOLS)
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ibm_hw')} onClick={() => setHoveredBlockId('ibm_hw')}>
          <rect x="44" y="268" width="330" height="116" rx="8" fill={cardBg} stroke={hoveredBlockId === 'ibm_hw' ? accentIndigo : accentSlate} strokeWidth="1.6" />
          <text x="60" y="290" fill={textMain} fontSize="12" fontWeight="700">Enclosures &amp; Node Canisters (IO Groups)</text>
          <text x="60" y="308" fill={textSub} fontSize="10.5">Enc 1 (2072-4C4 · Serial 7826001) · io_grp0</text>
          <text x="60" y="328" fill={accentIndigo} fontSize="10" fontWeight="600">node1 (Config Node) + node2 · Dual PSUs</text>
          <text x="60" y="346" fill={textSub} fontSize="10">Works identically on SVC multi-node clusters</text>
          <text x="60" y="368" fill={textSub} fontSize="9.5">enclosures.json · nodes.json · canisters/psus</text>
        </g>

        <line x1="374" y1="326" x2="416" y2="326" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#ibm-arrow)" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ibm_mdisk')} onClick={() => setHoveredBlockId('ibm_mdisk')}>
          <rect x="422" y="268" width="368" height="116" rx="8" fill={cardBg} stroke={hoveredBlockId === 'ibm_mdisk' ? accentIndigo : border} strokeWidth="1.5" />
          <text x="438" y="290" fill={textMain} fontSize="12" fontWeight="700">FCM / SAS Drives -&gt; DRAID &amp; External MDisks</text>
          <text x="438" y="308" fill={textSub} fontSize="10.5">FlashCore Module 4 (tier0_flash) · draid6</text>
          <text x="438" y="328" fill={accentCyan} fontSize="10" fontWeight="600">mode=&quot;array&quot; (Internal) vs &quot;managed&quot; (Ext SVC!)</text>
          <text x="438" y="346" fill={textSub} fontSize="10">Raw Bytes via lsdrive/lsarray/lsmdisk</text>
          <text x="438" y="368" fill={textSub} fontSize="9.5">drives.json · arrays.json · mdisks.json</text>
        </g>

        <line x1="790" y1="326" x2="830" y2="326" stroke={accentEmerald} strokeWidth="1.8" markerEnd="url(#ibm-arrow-green)" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ibm_pool')} onClick={() => setHoveredBlockId('ibm_pool')}>
          <rect x="836" y="268" width="362" height="116" rx="8" fill={cardBg} stroke={hoveredBlockId === 'ibm_pool' ? accentIndigo : accentEmerald} strokeWidth="1.6" />
          <text x="852" y="290" fill={textMain} fontSize="12" fontWeight="700">Parent Pools -&gt; Optional Child Pools</text>
          <text x="852" y="308" fill={textSub} fontSize="10.5">Parent Pool 0 (32 TiB) -&gt; Child Pool 1 (4 TiB)</text>
          <text x="852" y="328" fill={accentEmerald} fontSize="10" fontWeight="600">Filter parent_mdisk_grp_id == &quot;&quot; (Dedupe!)</text>
          <text x="852" y="346" fill={textSub} fontSize="10">DRP Compression 3.05:1 · Dedupe 2.10:1 · Encrypt</text>
          <text x="852" y="368" fill={textSub} fontSize="9.5">pools.json (lsmdiskgrp) + system.json</text>
        </g>

        <line x1="250" y1="384" x2="250" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#ibm-arrow-cyan)" />
        <line x1="650" y1="384" x2="650" y2="458" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#ibm-arrow-cyan)" />
        <line x1="1030" y1="384" x2="1030" y2="458" stroke={accentIndigo} strokeWidth="1.8" markerEnd="url(#ibm-arrow)" />

        {/* Bottom Front-End Plane */}
        <rect x="24" y="422" width="1192" height="176" rx="10" fill={laneBotBg} stroke={accentCyan} strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="40" y="444" fill={accentCyan} fontSize="11" fontWeight="700" letterSpacing="0.06em">
          3. VDISKS, LUN MAPPING &amp; REPLICATION (VOLUMES + COPIES + SNAPSHOTS -&gt; FC / IP PORTS -&gt; FABRIC &amp; HOSTS -&gt; REPLICATION)
        </text>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ibm_vdisk')} onClick={() => setHoveredBlockId('ibm_vdisk')}>
          <rect x="44" y="462" width="388" height="118" rx="8" fill={cardBg} stroke={hoveredBlockId === 'ibm_vdisk' ? accentIndigo : accentCyan} strokeWidth="1.6" />
          <text x="60" y="486" fill={textMain} fontSize="12.5" fontWeight="700">Volumes (VDisks), Copies &amp; Safeguarded</text>
          <text x="60" y="504" fill={textSub} fontSize="10.5">VOL-VMFS-01 (4 TiB) · VOL-SQL-01 (2 Copies)</text>
          <text x="60" y="522" fill={accentCyan} fontSize="10" fontWeight="600">Actual Thin/Comp Usage in lsvdiskcopy</text>
          <text x="60" y="542" fill={textSub} fontSize="10">Safeguarded Snapshots + FlashCopy Maps</text>
          <text x="60" y="562" fill={textSub} fontSize="9.5">volumes.json · volume_copies.json · volume_snapshots.json</text>
        </g>

        <line x1="432" y1="521" x2="462" y2="521" stroke={accentCyan} strokeWidth="1.8" markerEnd="url(#ibm-arrow-cyan)" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ibm_front')} onClick={() => setHoveredBlockId('ibm_front')}>
          <rect x="468" y="462" width="424" height="118" rx="8" fill={cardBg} stroke={hoveredBlockId === 'ibm_front' ? accentIndigo : border} strokeWidth="1.5" />
          <text x="484" y="486" fill={textMain} fontSize="12.5" fontWeight="700">LUN Maps (SCSI_id) -&gt; FC/IP Ports -&gt; Fabric &amp; Hosts</text>
          <text x="484" y="504" fill={textSub} fontSize="10.5">HC-ESXI-PROD / ESXI-PROD-01 (SCSI_id 0 shared)</text>
          <text x="484" y="522" fill={accentIndigo} fontSize="10" fontWeight="600">Target FC 5005076810110001 &lt;- 21000024FF31D001</text>
          <text x="484" y="542" fill={textSub} fontSize="10">iSCSI / NVMe-TCP IP Port: 192.0.2.185 (VLAN 110)</text>
          <text x="484" y="562" fill={textSub} fontSize="9.5">host_vdisk_maps.json · fc_ports.json · ip_ports.json · fabric_logins.json</text>
        </g>

        <line x1="892" y1="521" x2="916" y2="521" stroke={accentIndigo} strokeWidth="1.6" />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredBlockId('ibm_repl')} onClick={() => setHoveredBlockId('ibm_repl')}>
          <rect x="922" y="462" width="276" height="118" rx="8" fill={cardBg} stroke={hoveredBlockId === 'ibm_repl' ? accentIndigo : border} strokeWidth="1.5" />
          <text x="938" y="486" fill={textMain} fontSize="12" fontWeight="700">Replication, Stats &amp; EOL</text>
          <text x="938" y="504" fill={textSub} fontSize="10.5">rcrel_vmfs_01 -&gt; IBM-FS5300-DR02</text>
          <text x="938" y="522" fill={accentEmerald} fontSize="10" fontWeight="600">Fixed=no Alerts + lssystemstats (30.5k IOPS)</text>
          <text x="938" y="542" fill={textSub} fontSize="10">8.4.0 EOS / 8.5 Legacy Cutoff Matrix</text>
          <text x="938" y="562" fill={textSub} fontSize="9.5">replication.json · event_log.json · licenses.json</text>
        </g>
      </svg>
    );
  };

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

          {subView === 'infra_2d' && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Active Scope: {view.activePermissions.selectedCount}/{view.activePermissions.totalCount} endpoints
            </span>
          )}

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
            {view.blueprint.id === 'windows-server' ? (
              renderWindowsServerSvg()
            ) : view.blueprint.id === 'dell-powerstore' ? (
              renderDellPowerStoreSvg()
            ) : view.blueprint.id === 'dell-powervault-me' ? (
              renderDellPowerVaultMeSvg()
            ) : view.blueprint.id === 'dell-unity-xt' ? (
              renderDellUnityXtSvg()
            ) : view.blueprint.id === 'ibm-flashsystem' ? (
              renderIbmFlashSystemSvg()
            ) : view.blueprint.id === 'servicenow-cmdb' ? (
              renderServiceNowCmdbSvg()
            ) : view.blueprint.id === 'microsoft-entra-id' ? (
              renderMicrosoftEntraIdSvg()
            ) : view.blueprint.id === 'aws-cloud-infrastructure' ? (
              renderAwsCloudSvg()
            ) : view.blueprint.id === 'microsoft-azure-cloud' ? (
              renderAzureCloudSvg()
            ) : view.blueprint.id === 'gcp-cloud-infrastructure' ? (
              renderGcpCloudSvg()
            ) : view.blueprint.id === 'fortinet-fortigate-fortios' ? (
              renderFortinetFortiGateSvg()
            ) : view.blueprint.id === 'f5-bigip-tmos' ? (
              renderF5BigIpSvg()
            ) : view.blueprint.id === 'microsoft-active-directory' ? (
              renderActiveDirectorySvg()
            ) : view.blueprint.id === 'palo-alto-panos' ? (
              renderPaloAltoPanOsSvg()
            ) : view.blueprint.id === 'hpe-aruba-cx-aoscx' ? (
              renderHpeArubaCxSvg()
            ) : view.blueprint.id === 'arista-7000-eos' ? (
              renderAristaEosSvg()
            ) : view.blueprint.id === 'microsoft-365-tenant' ? (
              renderMicrosoft365Svg()
            ) : view.blueprint.id === 'cisco-catalyst-9000-iosxe' ? (
              renderCiscoCatalystSvg()
            ) : view.blueprint.id === 'cisco-nexus-9000' ? (
              renderCiscoNexusSvg()
            ) : view.blueprint.id === 'cisco-mds-9000' ? (
              renderCiscoMdsSvg()
            ) : view.blueprint.id === 'ibm-aix-powervm' ? (
              renderIbmAixSvg()
            ) : view.blueprint.id === 'nutanix-aos-prism' ? (
              renderNutanixAosSvg()
            ) : view.blueprint.id === 'microsoft-hyperv' ? (
              renderMicrosoftHyperVSvg()
            ) : view.blueprint.id === 'commvault-commcell' ? (
              renderCommvaultSvg()
            ) : view.blueprint.id === 'dell-ppdm' ? (
              renderDellPpdmSvg()
            ) : view.blueprint.id === 'dell-powermax-vmax' ? (
              renderDellPowerMaxSvg()
            ) : view.blueprint.id === 'dell-powerscale-isilon' ? (
              renderDellPowerScaleSvg()
            ) : view.blueprint.id === 'proxmox-ve' ? (
              renderProxmoxVeSvg()
            ) : view.blueprint.id === 'dell-data-domain' ? (
              renderDellDataDomainSvg()
            ) : view.blueprint.id === 'veeam-vbr' ? (
              renderVeeamVbrSvg()
            ) : view.blueprint.id === 'netapp-ontap' ? (
              renderNetappOntapSvg()
            ) : view.blueprint.id === 'hpe-alletra-primera' ? (
              renderHpeAlletraPrimeraSvg()
            ) : view.blueprint.id === 'hpe-nimble-alletra6k' ? (
              renderHpeNimbleAlletra6kSvg()
            ) : view.blueprint.id === 'hpe-msa' ? (
              renderHpeMsaSvg()
            ) : view.blueprint.id === 'enterprise-linux' ? (
              renderEnterpriseLinuxSvg()
            ) : view.blueprint.id === 'server-bmc-redfish' ? (
              renderServerBmcRedfishSvg()
            ) : view.blueprint.id === 'vmware-vsphere' ? (
              renderVmwareVsphereSvg()
            ) : view.blueprint.id === 'brocade-san-switch' ? (
              renderBrocadeSanSvg()
            ) : view.blueprint.infraSwimlanes ? (
              renderGenericSwimlanesSvg(view.blueprint.infraSwimlanes)
            ) : view.blueprint.id !== 'pure-flasharray' ? (
              renderUniversalEnterpriseSvg()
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
                      strokeDasharray={edge.style === 'dashed' ? '6 4' : undefined}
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
              <label className="flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500">Line</span>
                <select
                  value={selectedEdge.style ?? 'solid'}
                  onChange={(e) =>
                    handleUpdateSelectedEdge({
                      style: e.target.value as 'solid' | 'dashed',
                    })
                  }
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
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
