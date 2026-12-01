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
            {view.blueprint.id === 'windows-server' ? (
              renderWindowsServerSvg()
            ) : view.blueprint.id === 'vmware-vsphere' ? (
              renderVmwareVsphereSvg()
            ) : view.blueprint.id === 'brocade-san-switch' ? (
              renderBrocadeSanSvg()
            ) : view.blueprint.infraSwimlanes ? (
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
