import { useEffect, useState } from "react";
import {
  Server,
  HardDrive,
  Network,
  Globe,
  Plus,
  Trash2,
  Power,
  Upload,
  Download,
  Lock,
  Unlock,
  CheckCircle2,
  Info,
  X,
  ArrowUpRight,
  Database,
  ShieldCheck,
  Move,
  ClipboardCheck,
  Sparkles,
} from "lucide-react";
import { LAB_CHALLENGES } from "../../data/labChallenges";
import { VmWorkshopPanel, type VmWorkshopUpdatePayload } from "../lab/VmWorkshopPanel";
import { VM_WORKSHOP_ID } from "../../data/vmWorkshop";
import type {
  CanvasBlock,
  DeployedSite,
  LabBubbluContext,
  LabState,
  StorageBucket,
  StorageFile,
  VirtualNetwork,
  VirtualServer,
} from "../../types/cloudverse";

interface VirtualLabViewProps {
  lab: LabState;
  completedLabIds: string[];
  labScores: Record<string, number>;
  completedLessonIds: string[];
  bubbluVoiceEnabled: boolean;
  onUpdateLab: (updater: (prev: LabState) => LabState, feedbackMessage: string, xpGain?: number) => void;
  onCompleteLabChallenge: (labId: string, score: number, xp: number) => void;
  onOpenLesson: (courseId: string, lessonId: string) => void;
  onSaveWorkshopResult: (payload: VmWorkshopUpdatePayload) => void;
  onLabContextChange?: (ctx: LabBubbluContext) => void;
}

type LabTab = "workshop" | "challenges" | "builder" | "servers" | "storage" | "network" | "deploy";

const REGIONS = ["Asia South (Mumbai)", "US East (Virginia)", "Europe West (Frankfurt)", "Asia East (Singapore)"];

const PALETTE: { type: CanvasBlock["type"]; label: string; desc: string }[] = [
  { type: "internet", label: "Internet", desc: "Public visitors" },
  { type: "firewall", label: "Firewall", desc: "HTTP/HTTPS rules" },
  { type: "vm", label: "Virtual Server", desc: "Ubuntu Linux VM" },
  { type: "storage", label: "Storage Bucket", desc: "Files & backups" },
  { type: "database", label: "Database", desc: "SQL / NoSQL" },
  { type: "cdn", label: "Global CDN", desc: "Fast edge cache" },
];

export function VirtualLabView({
  lab,
  completedLabIds,
  labScores,
  completedLessonIds,
  bubbluVoiceEnabled,
  onUpdateLab,
  onCompleteLabChallenge,
  onOpenLesson,
  onSaveWorkshopResult,
  onLabContextChange,
}: VirtualLabViewProps) {
  const [tab, setTab] = useState<LabTab>("workshop");
  const [notice, setNotice] = useState<string | null>(null);
  const [checkResult, setCheckResult] = useState<Record<string, { passed: boolean; score: number; feedback: string }>>({});

  useEffect(() => {
    if (!onLabContextChange || tab === "workshop") return;
    onLabContextChange({
      tab: tab === "challenges" ? "Guided Labs" : tab === "builder" ? "Drag & Drop Builder" : tab.charAt(0).toUpperCase() + tab.slice(1),
      serverCount: lab.servers.length,
      bucketCount: lab.buckets.length,
      networkCount: lab.networks.length,
      instanceSummary:
        lab.servers.length > 0
          ? lab.servers.slice(0, 3).map((s) => `${s.name} (${s.status}, ${s.os}, ${s.size})`).join("; ")
          : "No servers in sandbox yet.",
    });
  }, [onLabContextChange, tab, lab.servers, lab.buckets.length, lab.networks.length]);

  // Server form
  const [vmName, setVmName] = useState("web-server-02");
  const [vmRegion, setVmRegion] = useState(REGIONS[0]);
  const [vmSize, setVmSize] = useState<VirtualServer["size"]>("Small (1 CPU, 1 GB)");
  const [vmOs, setVmOs] = useState<VirtualServer["os"]>("Ubuntu Linux");

  // Storage form
  const [bucketName, setBucketName] = useState("student-notes-bucket");
  const [bucketVis, setBucketVis] = useState<StorageBucket["visibility"]>("Private");
  const [uploadBucketId, setUploadBucketId] = useState(lab.buckets[0]?.id || "");
  const [fileName, setFileName] = useState("about.html");
  const [fileKind, setFileKind] = useState<StorageFile["kind"]>("HTML");

  // Network form
  const [netName, setNetName] = useState("project-vpc");
  const [netCidr, setNetCidr] = useState("10.1.0.0/16");

  // Deploy form
  const [siteName, setSiteName] = useState("My Cloud Portfolio");
  const [siteTemplate, setSiteTemplate] = useState<DeployedSite["template"]>("Student Portfolio");
  const [siteBucketId, setSiteBucketId] = useState(lab.buckets[0]?.id || "");
  const [siteServerId, setSiteServerId] = useState(lab.servers[0]?.id || "");
  const [previewSite, setPreviewSite] = useState<DeployedSite | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 4000);
  };

  const handleCheckChallenge = (labId: string) => {
    const def = LAB_CHALLENGES.find((l) => l.id === labId);
    if (!def) return;
    const res = def.validate(lab, lab.canvasBlocks);
    setCheckResult((prev) => ({ ...prev, [labId]: res }));
    if (res.passed) {
      onCompleteLabChallenge(labId, res.score, def.xp);
      flash(`${def.title} passed with score ${res.score}/100! (+${def.xp} XP)`);
    } else {
      flash(`Score: ${res.score}/100 — ${res.feedback}`);
    }
  };

  // Drag-and-Drop Builder helpers
  const addCanvasBlock = (type: CanvasBlock["type"], label: string, x?: number, y?: number) => {
    const count = lab.canvasBlocks.length;
    const newBlock: CanvasBlock = {
      uid: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      label,
      x: x ?? Math.min(82, 16 + ((count * 21) % 68)),
      y: y ?? (count % 2 === 0 ? 34 : 66),
    };
    onUpdateLab(
      (prev) => ({ ...prev, canvasBlocks: [...prev.canvasBlocks, newBlock] }),
      `Placed ${label} on your cloud canvas!`,
      5
    );
  };

  const removeCanvasBlock = (uid: string) => {
    onUpdateLab(
      (prev) => ({ ...prev, canvasBlocks: prev.canvasBlocks.filter((b) => b.uid !== uid) }),
      "Removed block from canvas.",
      0
    );
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData("text/plain");
    if (!raw) return;
    const item = PALETTE.find((p) => p.type === raw);
    if (!item) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(18, Math.min(84, ((e.clientY - rect.top) / rect.height) * 100));
    addCanvasBlock(item.type, item.label, x, y);
  };

  const renderBlockIcon = (type: CanvasBlock["type"]) => {
    switch (type) {
      case "internet": return <Globe className="w-4 h-4 text-[#38BDF8]" />;
      case "firewall": return <ShieldCheck className="w-4 h-4 text-[#34D399]" />;
      case "vm": return <Server className="w-4 h-4 text-[#A78BFA]" />;
      case "storage": return <HardDrive className="w-4 h-4 text-[#22D3EE]" />;
      case "database": return <Database className="w-4 h-4 text-[#FDE047]" />;
      case "cdn": return <Network className="w-4 h-4 text-[#C4B5FD]" />;
    }
  };

  const handleCreateServer = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = vmName.trim() || `cloud-vm-${lab.servers.length + 1}`;
    const id = `vm-${Date.now()}`;
    const newServer: VirtualServer = {
      id,
      name: clean,
      region: vmRegion,
      size: vmSize,
      os: vmOs,
      status: "Running",
      ipAddress: `10.0.1.${15 + lab.servers.length * 7}`,
      connectedNetworkId: lab.networks[0]?.id || null,
      createdAt: "Just now",
    };
    onUpdateLab(
      (prev) => ({
        ...prev,
        servers: [newServer, ...prev.servers],
        connections: prev.networks[0]
          ? [...prev.connections, { fromId: id, toId: prev.networks[0].id }]
          : prev.connections,
      }),
      `Yayyy! Launched simulated server "${clean}"! (+35 XP)`,
      35
    );
    setVmName(`web-server-0${lab.servers.length + 2}`);
    flash(`Created simulated VM "${clean}" in ${vmRegion}.`);
  };

  const toggleServerPower = (id: string) => {
    onUpdateLab((prev) => ({
      ...prev,
      servers: prev.servers.map((s) =>
        s.id === id ? { ...s, status: s.status === "Running" ? "Stopped" : "Running" } : s
      ),
    }), "Updated virtual server power state.", 0);
  };

  const deleteServer = (id: string) => {
    onUpdateLab((prev) => ({
      ...prev,
      servers: prev.servers.filter((s) => s.id !== id),
      connections: prev.connections.filter((c) => c.fromId !== id && c.toId !== id),
    }), "Cleaned up practice server.", 0);
  };

  const assignServerNetwork = (serverId: string, networkId: string | null) => {
    onUpdateLab((prev) => ({
      ...prev,
      servers: prev.servers.map((s) => (s.id === serverId ? { ...s, connectedNetworkId: networkId } : s)),
      connections: [
        ...prev.connections.filter((c) => c.fromId !== serverId),
        ...(networkId ? [{ fromId: serverId, toId: networkId }] : []),
      ],
    }), "Connected your server to the virtual network! (+20 XP)", 20);
  };

  const handleCreateBucket = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = bucketName.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-") || `bucket-${Date.now()}`;
    const id = `bkt-${Date.now()}`;
    onUpdateLab((prev) => ({
      ...prev,
      buckets: [{ id, name: clean, region: REGIONS[0], visibility: bucketVis, files: [] }, ...prev.buckets],
    }), `Created cloud storage bucket "${clean}"! (+30 XP)`, 30);
    setUploadBucketId(id);
    setSiteBucketId(id);
    setBucketName(`cloud-folder-${lab.buckets.length + 2}`);
  };

  const toggleBucketVisibility = (bucketId: string) => {
    onUpdateLab((prev) => ({
      ...prev,
      buckets: prev.buckets.map((b) =>
        b.id === bucketId ? { ...b, visibility: b.visibility === "Private" ? "Public Read" : "Private" } : b
      ),
    }), "Updated bucket access permission.", 10);
  };

  const handleUploadFile = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = uploadBucketId || lab.buckets[0]?.id;
    if (!targetId) {
      flash("Create a bucket first before uploading files.");
      return;
    }
    const cleanName = fileName.trim() || "sample-file.txt";
    const file: StorageFile = {
      id: `f-${Date.now()}`,
      name: cleanName,
      sizeLabel: fileKind === "Image" ? "1.4 MB" : fileKind === "Document" ? "420 KB" : "6.8 KB",
      kind: fileKind,
      uploadedAt: "Just now",
    };
    onUpdateLab((prev) => ({
      ...prev,
      buckets: prev.buckets.map((b) => (b.id === targetId ? { ...b, files: [file, ...b.files] } : b)),
    }), `Uploaded "${cleanName}" to simulated cloud storage! (+25 XP)`, 25);
  };

  const handleDownloadSimulatedFile = (file: StorageFile) => {
    const content = `Simulated CloudVerse Storage File\nName: ${file.name}\nType: ${file.kind}\nSize: ${file.sizeLabel}\nNote: Downloaded from local simulation.`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name.endsWith(".html") ? file.name : `${file.name}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    flash(`Downloaded simulated file "${file.name}".`);
  };

  const handleCreateNetwork = (e: React.FormEvent) => {
    e.preventDefault();
    const newNet: VirtualNetwork = {
      id: `net-${Date.now()}`,
      name: netName.trim() || `vpc-${lab.networks.length + 1}`,
      cidr: netCidr.trim() || "10.2.0.0/16",
      firewallHttp: true,
      firewallHttps: true,
      firewallSsh: false,
    };
    onUpdateLab((prev) => ({ ...prev, networks: [newNet, ...prev.networks] }), `Created VPC network "${newNet.name}"! (+30 XP)`, 30);
  };

  const toggleFirewallRule = (netId: string, field: "firewallHttp" | "firewallHttps" | "firewallSsh") => {
    onUpdateLab((prev) => ({
      ...prev,
      networks: prev.networks.map((n) => (n.id === netId ? { ...n, [field]: !n[field] } : n)),
    }), "Updated firewall security rule! (+10 XP)", 10);
  };

  const handleDeploySite = (e: React.FormEvent) => {
    e.preventDefault();
    const bucket = lab.buckets.find((b) => b.id === (siteBucketId || lab.buckets[0]?.id));
    if (!bucket) {
      flash("Please create a storage bucket first.");
      return;
    }
    const slug = (siteName.trim() || "my-site").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const newSite: DeployedSite = {
      id: `site-${Date.now()}`,
      name: siteName.trim() || "My Cloud Portfolio",
      template: siteTemplate,
      bucketId: bucket.id,
      serverId: siteServerId || null,
      url: `https://${slug}.sim.cloudverse.local`,
      status: "Live (Simulated)",
      deployedAt: "Just now",
    };
    onUpdateLab((prev) => ({ ...prev, sites: [newSite, ...prev.sites] }), `Woohoo! Deployed "${newSite.name}"! (+60 XP)`, 60);
    setPreviewSite(newSite);
  };

  const totalFiles = lab.buckets.reduce((s, b) => s + b.files.length, 0);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Virtual Cloud Lab</h1>
          <p className="text-[14px] text-[#94A3B8] mt-1">
            Hands-on structured labs, drag-and-drop architecture builder, VMs, storage, networking, and deployments.
          </p>
        </div>

        <div className="inline-flex items-start gap-2.5 rounded-xl bg-[#141A33] border border-[#38BDF8]/30 px-4 py-2.5 text-[12.5px] text-[#CBD5E1] shrink-0">
          <Info className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
          <span>
            <strong className="text-white font-semibold">Safe Simulation Mode:</strong> Practice real cloud workflows safely in your browser — zero cloud charges.
          </span>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-[#0D2B24] border border-[#34D399]/40 px-4 py-2.5 flex items-center gap-2.5 text-[13px] text-[#E2E8F0]">
          <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0E1326] border border-[#1F2847] overflow-x-auto max-w-full w-fit">
        {(
          [
            { id: "workshop", label: "VM Workshop", icon: Sparkles },
            { id: "challenges", label: `Guided Labs (${completedLabIds.length}/${LAB_CHALLENGES.length})`, icon: ClipboardCheck },
            { id: "builder", label: "Drag & Drop Builder", icon: Move },
            { id: "servers", label: `Servers (${lab.servers.length})`, icon: Server },
            { id: "storage", label: `Storage (${totalFiles})`, icon: HardDrive },
            { id: "network", label: `Network (${lab.networks.length})`, icon: Lock },
            { id: "deploy", label: `Deploy (${lab.sites.length})`, icon: Globe },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              tab === id ? "bg-[#8B5CF6] text-white" : "text-[#94A3B8] hover:text-white"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* MENTOR-LED 3-MODE VM WORKSHOP */}
      {tab === "workshop" && (
        <VmWorkshopPanel
          completedLessonIds={completedLessonIds}
          existingRecord={lab.workshopResults?.[VM_WORKSHOP_ID]}
          bubbluVoiceEnabled={bubbluVoiceEnabled}
          onOpenLesson={onOpenLesson}
          onSaveWorkshopResult={onSaveWorkshopResult}
          onContextChange={onLabContextChange}
        />
      )}

      {/* STRUCTURED 7-PART LAB CHALLENGES */}
      {tab === "challenges" && (
        <div className="space-y-4">
          {LAB_CHALLENGES.map((ch) => {
            const passed = completedLabIds.includes(ch.id);
            const score = labScores[ch.id] ?? checkResult[ch.id]?.score ?? 0;
            const liveRes = checkResult[ch.id];
            return (
              <section key={ch.id} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-[12px] text-[#7DD3FC]">
                      {ch.difficulty} · +{ch.xp} XP · Status: <span className={passed ? "text-[#34D399] font-semibold" : "text-[#FBBF24]"}>{passed ? "Completed" : "In Progress"}</span>
                    </p>
                    <h2 className="font-display text-xl font-bold text-white mt-1">{ch.title}</h2>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11.5px] text-[#94A3B8]">Score</p>
                    <p className="font-mono text-xl font-bold text-[#7DD3FC] tabular-nums">{score}/100</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13.5px]">
                  <div className="space-y-2">
                    <p><strong className="text-white">1. Objective:</strong> <span className="text-[#CBD5E1]">{ch.objective}</span></p>
                    <p><strong className="text-white">2. Explanation:</strong> <span className="text-[#94A3B8]">{ch.explanation}</span></p>
                    <p><strong className="text-white">5. Expected Result:</strong> <span className="text-[#CBD5E1]">{ch.expectedResult}</span></p>
                  </div>
                  <div className="rounded-xl bg-[#0B0F1F] border border-[#1F2847] p-4">
                    <p className="text-[12.5px] font-semibold text-[#C4B5FD] mb-2">3. Step-by-Step Instructions</p>
                    <ol className="list-decimal pl-4 space-y-1 text-[13px] text-[#CBD5E1]">
                      {ch.instructions.map((ins, i) => <li key={i}>{ins}</li>)}
                    </ol>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCheckChallenge(ch.id)}
                    className="px-4 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13px] font-semibold transition-colors"
                  >
                    Check Lab Result
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab(ch.mode === "canvas" ? "builder" : ch.id.includes("vm") ? "servers" : ch.id.includes("storage") ? "storage" : ch.id.includes("network") ? "network" : "deploy")}
                    className="px-4 py-2 rounded-xl bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[13px] text-[#7DD3FC] transition-colors"
                  >
                    Go to Interactive Task
                  </button>
                  {liveRes && (
                    <span className={`text-[13px] ${liveRes.passed ? "text-[#34D399]" : "text-[#FDE047]"}`}>
                      {liveRes.feedback}
                    </span>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* DRAG-AND-DROP VISUAL BUILDER */}
      {tab === "builder" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-4 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold text-white">Cloud Components</h2>
            <p className="text-[12.5px] text-[#94A3B8]">
              Drag blocks onto the dark canvas — or click any card to place it instantly.
            </p>
            <div className="space-y-2">
              {PALETTE.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", item.type)}
                  onClick={() => addCanvasBlock(item.type, item.label)}
                  className="w-full text-left rounded-xl bg-[#0B0F1F] hover:bg-[#172042] border border-[#1F2847] hover:border-[#A78BFA]/50 p-3 flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {renderBlockIcon(item.type)}
                    <div>
                      <p className="text-[13.5px] font-semibold text-white">{item.label}</p>
                      <p className="text-[11.5px] text-[#94A3B8]">{item.desc}</p>
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-[#7DD3FC]" />
                </button>
              ))}
            </div>
            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => handleCheckChallenge("lab-5-drag-drop-arch")}
                className="flex-1 px-3 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[12.5px] font-semibold"
              >
                Verify Architecture
              </button>
              <button
                type="button"
                onClick={() => onUpdateLab((prev) => ({ ...prev, canvasBlocks: [] }), "Cleared canvas.", 0)}
                className="px-3 py-2 rounded-xl bg-[#141B34] border border-[#242E52] text-[12.5px] text-[#94A3B8] hover:text-white"
              >
                Clear
              </button>
            </div>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleCanvasDrop}
            className="lg:col-span-8 relative min-h-[380px] rounded-2xl border-2 border-dashed border-[#2E3A66] bg-[#080C1B] overflow-hidden p-4"
          >
            <p className="text-[12px] text-[#7DD3FC] absolute top-3 left-4 pointer-events-none">
              Visual Architecture Canvas ({lab.canvasBlocks.length} blocks placed)
            </p>

            {/* Connecting SVG lines between consecutive placed blocks */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              {lab.canvasBlocks.slice(1).map((blk, i) => {
                const prev = lab.canvasBlocks[i];
                return (
                  <line
                    key={`${prev.uid}-${blk.uid}`}
                    x1={prev.x}
                    y1={prev.y}
                    x2={blk.x}
                    y2={blk.y}
                    stroke="#38BDF8"
                    strokeWidth="0.6"
                    strokeDasharray="2 1.5"
                    opacity="0.7"
                  />
                );
              })}
            </svg>

            {lab.canvasBlocks.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[14px] text-[#64748B]">
                Drop or click components on the left to sketch your cloud architecture
              </div>
            ) : (
              lab.canvasBlocks.map((blk) => (
                <div
                  key={blk.uid}
                  style={{ left: `${blk.x}%`, top: `${blk.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-xl bg-[#141B34] border border-[#A78BFA]/55 px-3.5 py-2.5 shadow-[0_0_24px_rgba(167,139,250,0.2)] flex items-center gap-2.5"
                >
                  {renderBlockIcon(blk.type)}
                  <span className="text-[12.5px] font-semibold text-white whitespace-nowrap">{blk.label}</span>
                  <button
                    type="button"
                    onClick={() => removeCanvasBlock(blk.uid)}
                    aria-label={`Remove ${blk.label}`}
                    className="text-[#64748B] hover:text-[#FB7185]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SERVERS TAB */}
      {tab === "servers" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleCreateServer} className="lg:col-span-4 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">Create Virtual Server</h2>
            <label className="block space-y-1.5 text-[12.5px] text-[#CBD5E1]">
              Server Name
              <input value={vmName} onChange={(e) => setVmName(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
            </label>
            <label className="block space-y-1.5 text-[12.5px] text-[#CBD5E1]">
              Region
              <select value={vmRegion} onChange={(e) => setVmRegion(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white">
                {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
            <label className="block space-y-1.5 text-[12.5px] text-[#CBD5E1]">
              CPU & RAM Allocation
              <select value={vmSize} onChange={(e) => setVmSize(e.target.value as VirtualServer["size"])} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white">
                <option value="Small (1 CPU, 1 GB)">Small (1 CPU, 1 GB)</option>
                <option value="Medium (2 CPU, 4 GB)">Medium (2 CPU, 4 GB)</option>
                <option value="Large (4 CPU, 8 GB)">Large (4 CPU, 8 GB)</option>
              </select>
            </label>
            <label className="block space-y-1.5 text-[12.5px] text-[#CBD5E1]">
              Operating System
              <select value={vmOs} onChange={(e) => setVmOs(e.target.value as VirtualServer["os"])} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white">
                <option value="Ubuntu Linux">Ubuntu Linux</option>
                <option value="Debian">Debian</option>
                <option value="Alpine Linux">Alpine Linux</option>
              </select>
            </label>
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13.5px] font-semibold">
              <Plus className="w-4 h-4" /> Launch Server (+35 XP)
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {lab.servers.map((vm) => (
              <div key={vm.id} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15.5px] font-semibold text-white">{vm.name}</h3>
                    <span className={`text-[12px] font-medium ${vm.status === "Running" ? "text-[#34D399]" : "text-[#FBBF24]"}`}>· {vm.status}</span>
                  </div>
                  <p className="text-[12.5px] text-[#94A3B8]">
                    {vm.os} · {vm.size} · {vm.region} · <span className="font-mono text-[#7DD3FC]">{vm.ipAddress}</span>
                  </p>
                  <div className="pt-1 flex items-center gap-2 text-[12px] text-[#CBD5E1]">
                    <span>Network:</span>
                    <select value={vm.connectedNetworkId || ""} onChange={(e) => assignServerNetwork(vm.id, e.target.value || null)} className="rounded-lg bg-[#0B0F1F] border border-[#242E52] px-2 py-1 text-[12px] text-white">
                      <option value="">Not connected</option>
                      {lab.networks.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => toggleServerPower(vm.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141B34] hover:bg-[#1E274A] border border-[#242E52] text-[12px] text-white">
                    <Power className="w-3.5 h-3.5" /> {vm.status === "Running" ? "Stop" : "Start"}
                  </button>
                  <button type="button" onClick={() => deleteServer(vm.id)} aria-label={`Delete ${vm.name}`} className="p-2 rounded-lg bg-[#141B34] hover:bg-[#2C1620] border border-[#242E52] text-[#94A3B8] hover:text-[#FB7185]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STORAGE TAB */}
      {tab === "storage" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-4">
            <form onSubmit={handleCreateBucket} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-3.5">
              <h2 className="font-display text-lg font-semibold text-white">Create Bucket</h2>
              <input value={bucketName} onChange={(e) => setBucketName(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
              <select value={bucketVis} onChange={(e) => setBucketVis(e.target.value as StorageBucket["visibility"])} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white">
                <option value="Private">Private (Recommended)</option>
                <option value="Public Read">Public Read (Websites)</option>
              </select>
              <button type="submit" className="w-full px-4 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13.5px] font-semibold">
                Create Bucket (+30 XP)
              </button>
            </form>

            <form onSubmit={handleUploadFile} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-3.5">
              <h2 className="font-display text-lg font-semibold text-white">Upload File</h2>
              <select value={uploadBucketId || lab.buckets[0]?.id || ""} onChange={(e) => setUploadBucketId(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white">
                {lab.buckets.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <input value={fileName} onChange={(e) => setFileName(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
              <select value={fileKind} onChange={(e) => setFileKind(e.target.value as StorageFile["kind"])} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white">
                <option value="HTML">HTML</option>
                <option value="Image">Image</option>
                <option value="Document">Document</option>
                <option value="Config">Config</option>
              </select>
              <button type="submit" className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070914] text-[13.5px] font-semibold">
                <Upload className="w-4 h-4" /> Upload File (+25 XP)
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {lab.buckets.map((bucket) => (
              <div key={bucket.id} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-mono text-[15px] font-semibold text-white">{bucket.name}</h3>
                    <p className="text-[12px] text-[#94A3B8] tabular-nums">{bucket.region} · {bucket.files.length} files</p>
                  </div>
                  <button type="button" onClick={() => toggleBucketVisibility(bucket.id)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141B34] border border-[#242E52] text-[12px] text-[#7DD3FC]">
                    {bucket.visibility === "Public Read" ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    {bucket.visibility}
                  </button>
                </div>
                <div className="divide-y divide-[#1A223D]">
                  {bucket.files.map((f) => (
                    <div key={f.id} className="py-2.5 flex items-center justify-between gap-3 text-[13px]">
                      <div>
                        <span className="font-mono text-[#E2E8F0]">{f.name}</span>
                        <span className="text-[#64748B] ml-2">· {f.kind} · {f.sizeLabel}</span>
                      </div>
                      <button type="button" onClick={() => handleDownloadSimulatedFile(f)} className="inline-flex items-center gap-1 text-[12px] text-[#7DD3FC] hover:text-white">
                        <Download className="w-3.5 h-3.5" /> Download
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* NETWORK TAB */}
      {tab === "network" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleCreateNetwork} className="lg:col-span-4 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">Create VPC Network</h2>
            <input value={netName} onChange={(e) => setNetName(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
            <input value={netCidr} onChange={(e) => setNetCidr(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 font-mono text-[13px] text-[#7DD3FC]" />
            <button type="submit" className="w-full px-4 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13.5px] font-semibold">
              Create Network (+30 XP)
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {lab.networks.map((net) => (
              <div key={net.id} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-4">
                <div>
                  <h3 className="font-display text-[17px] font-semibold text-white">{net.name}</h3>
                  <p className="text-[12.5px] font-mono text-[#7DD3FC]">{net.cidr}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { field: "firewallHttp", label: "HTTP (80)", desc: "Basic web" },
                      { field: "firewallHttps", label: "HTTPS (443)", desc: "Encrypted web" },
                      { field: "firewallSsh", label: "SSH (22)", desc: "Admin login" },
                    ] as const
                  ).map((r) => {
                    const open = net[r.field];
                    return (
                      <button
                        key={r.field}
                        type="button"
                        onClick={() => toggleFirewallRule(net.id, r.field)}
                        className={`text-left rounded-xl p-3.5 border transition-colors ${open ? "bg-[#12262A] border-[#22D3EE]/50" : "bg-[#0B0F1F] border-[#1F2847]"}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[13px] font-semibold text-white">{r.label}</span>
                          <span className={`text-[11.5px] font-medium ${open ? "text-[#34D399]" : "text-[#94A3B8]"}`}>
                            {open ? "Allowed" : "Blocked"}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#94A3B8] mt-1">{r.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DEPLOY TAB */}
      {tab === "deploy" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleDeploySite} className="lg:col-span-5 rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">Deploy Sample Website</h2>
            <input value={siteName} onChange={(e) => setSiteName(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white" />
            <select value={siteTemplate} onChange={(e) => setSiteTemplate(e.target.value as DeployedSite["template"])} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white">
              <option value="Student Portfolio">Student Portfolio</option>
              <option value="Cloud Cafe Landing">Cloud Cafe Landing</option>
              <option value="Study Notes Hub">Study Notes Hub</option>
            </select>
            <select value={siteBucketId || lab.buckets[0]?.id || ""} onChange={(e) => setSiteBucketId(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white">
              {lab.buckets.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.visibility})</option>)}
            </select>
            <select value={siteServerId} onChange={(e) => setSiteServerId(e.target.value)} className="w-full rounded-xl bg-[#0B0F1F] border border-[#242E52] px-3 py-2 text-[13.5px] text-white">
              <option value="">Static bucket only</option>
              {lab.servers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <button type="submit" className="w-full px-4 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13.5px] font-semibold">
              Deploy Website (+60 XP)
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {lab.sites.length === 0 ? (
              <div className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-8 text-center text-[#94A3B8]">
                No simulated websites deployed yet. Launch one on the left!
              </div>
            ) : (
              lab.sites.map((site) => (
                <div key={site.id} className="rounded-2xl bg-[#0E1326] border border-[#1F2847] p-5 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-[15.5px] font-semibold text-white">{site.name}</h3>
                    <p className="font-mono text-[12px] text-[#7DD3FC] mt-0.5">{site.url}</p>
                    <p className="text-[12px] text-[#94A3B8] mt-1">{site.template} · {site.status}</p>
                  </div>
                  <button type="button" onClick={() => setPreviewSite(site)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#141B34] border border-[#2E3A66] text-[13px] text-white">
                    Preview <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {previewSite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-[#0E1326] border border-[#2E3A66] overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 bg-[#0B0F1F] border-b border-[#1F2847]">
              <span className="font-mono text-[12px] text-[#7DD3FC] truncate">{previewSite.url}</span>
              <button type="button" onClick={() => setPreviewSite(null)} className="p-1 text-[#94A3B8] hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-8 text-center space-y-3">
              <p className="text-[12px] text-[#C4B5FD]">Simulated Cloud Hosting · {previewSite.template}</p>
              <h3 className="font-display text-2xl font-bold text-white">{previewSite.name}</h3>
              <p className="text-[14px] text-[#CBD5E1]">Delivered via simulated object storage + HTTPS rules.</p>
              <button type="button" onClick={() => setPreviewSite(null)} className="mt-2 px-5 py-2 rounded-xl bg-[#8B5CF6] text-white text-[13px] font-semibold">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
