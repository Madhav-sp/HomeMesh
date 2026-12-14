import { useEffect, useRef, useState } from "react";
import Sidebar from "../components/Sidebar";
import { useSidebar } from "../context/SidebarContext";
import { api } from "../api/client";
import {
  Cpu,
  Zap,
  Play,
  CheckCircle2,
  AlertCircle,
  Clock,
  Terminal,
  RefreshCw,
  Bot,
  Code2,
  Activity,
  Layers,
  XCircle,
  Server,
  Sparkles,
  BarChart3,
} from "lucide-react";

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

type PoolDevice = {
  id: string;
  name: string;
  status: string;
  compute_enabled: boolean;
  cpu_percent: number | null;
  cpu_cores: number | null;
  memory_percent: number | null;
  gpu_available: boolean;
  gpu_name: string | null;
  gpu_memory_mb: number | null;
  ai_runtime: string | null;
  ai_models: string[];
};

type ComputePool = {
  total_devices: number;
  online_devices: number;
  gpu_devices: number;
  ai_devices: number;
  total_cpu_cores: number;
  active_jobs: number;
  devices: PoolDevice[];
};

type ComputeJobItem = {
  id: string;
  target_device_id: string | null;
  target_device_name: string | null;
  execution_device_id: string | null;
  execution_device_name: string | null;
  job_type: string;
  payload: string | null;
  status: "queued" | "pending" | "running" | "completed" | "failed" | "cancelled";
  result: any;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
};

type DeviceOption = { id: string; name: string; status: string };

// ─────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────

const JOB_TYPES = [
  { value: "ping", label: "Ping — Latency Check", group: "System" },
  { value: "system_info", label: "System Info — Hardware Probe", group: "System" },
  { value: "prime_count", label: "Prime Sieve — CPU Benchmark", group: "Compute" },
  { value: "hash_calc", label: "Cryptographic Hash", group: "Compute" },
  { value: "file_hash", label: "File Hash", group: "Files" },
  { value: "file_size", label: "File Size", group: "Files" },
  { value: "image_metadata", label: "Image Metadata", group: "Images" },
  { value: "image_hash", label: "Image Hash", group: "Images" },
  { value: "image_resize", label: "Image Resize", group: "Images" },
  { value: "python_script", label: "🐍 Python Script (Sandbox)", group: "Advanced" },
  { value: "ai_inference", label: "🤖 Local AI Inference (Ollama)", group: "AI" },
];

// ─────────────────────────────────────────────────────────
// Helper components
// ─────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: ComputeJobItem["status"] }) {
  const map: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
    completed: {
      cls: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
      icon: <CheckCircle2 className="h-3 w-3" />,
      label: "Completed",
    },
    running: {
      cls: "bg-blue-500/10 border-blue-500/20 text-blue-400 animate-pulse",
      icon: <Zap className="h-3 w-3" />,
      label: "Running",
    },
    queued: {
      cls: "bg-amber-500/10 border-amber-500/20 text-amber-400",
      icon: <Clock className="h-3 w-3" />,
      label: "Queued",
    },
    pending: {
      cls: "bg-amber-500/10 border-amber-500/20 text-amber-400",
      icon: <Clock className="h-3 w-3" />,
      label: "Queued",
    },
    failed: {
      cls: "bg-red-500/10 border-red-500/20 text-red-400",
      icon: <AlertCircle className="h-3 w-3" />,
      label: "Failed",
    },
    cancelled: {
      cls: "bg-slate-700/40 border-slate-600/20 text-slate-400",
      icon: <XCircle className="h-3 w-3" />,
      label: "Cancelled",
    },
  };

  const cfg = map[status] || map.queued;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium ${cfg.cls}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

function formatResult(result: any): string {
  if (result === null || result === undefined) return "";
  if (typeof result === "string") return result;
  return JSON.stringify(result, null, 2);
}

function elapsedMs(start: string | null, end: string | null): string {
  if (!start) return "";
  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : Date.now();
  const diff = e - s;
  if (diff < 1000) return `${diff}ms`;
  return `${(diff / 1000).toFixed(1)}s`;
}

// ─────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────

export default function Compute() {
  const { open } = useSidebar();
  const [pool, setPool] = useState<ComputePool | null>(null);
  const [devices, setDevices] = useState<DeviceOption[]>([]);
  const [jobs, setJobs] = useState<ComputeJobItem[]>([]);
  const [turboRuns, setTurboRuns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState<"create" | "pool" | "history">("create");

  // Form state
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("auto");
  const [jobType, setJobType] = useState<string>("ping");
  const [requireGpu, setRequireGpu] = useState(false);
  const [requireAi, setRequireAi] = useState(false);

  // Job-type specific params
  const [primeN, setPrimeN] = useState(100000);
  const [hashText, setHashText] = useState("HomeMesh Distributed Compute");
  const [hashAlgo, setHashAlgo] = useState("sha256");
  const [filePath, setFilePath] = useState("");
  const [pythonScript, setPythonScript] = useState(
    'import platform, os\nprint(platform.platform())\nprint(f"CPU cores: {os.cpu_count()}")\nprint("Hello from HomeMesh Compute!")'
  );
  const [aiModel, setAiModel] = useState("llama3");
  const [aiPrompt, setAiPrompt] = useState(
    "Explain what a distributed personal cloud is in 5 bullet points."
  );
  const [imgWidth, setImgWidth] = useState(800);
  const [imgHeight, setImgHeight] = useState(600);

  const scriptRef = useRef<HTMLTextAreaElement>(null);

  // ── Load pool + devices + jobs ──────────────────────────

  async function loadPool() {
    try {
      const res = await api.get("/api/v1/compute/pool");
      setPool(res.data);
      setDevices(
        res.data.devices.map((d: PoolDevice) => ({
          id: d.id,
          name: d.name,
          status: d.status,
        }))
      );
    } catch (err) {
      console.error("Failed to load compute pool", err);
    }
  }

  async function loadJobs() {
    try {
      const [res, swarmRes] = await Promise.all([
        api.get("/api/v1/compute/jobs"),
        api.get("/api/v1/mesh/swarm").catch(() => ({ data: [] })),
      ]);
      setJobs(res.data);
      setTurboRuns(Array.isArray(swarmRes.data) ? swarmRes.data : []);
    } catch (err) {
      console.error("Failed to load compute jobs", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPool();
    loadJobs();
    const interval = setInterval(() => {
      loadPool();
      loadJobs();
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // ── Build payload ───────────────────────────────────────

  function buildPayload(): Record<string, any> {
    switch (jobType) {
      case "prime_count":
        return { n: primeN };
      case "hash_calc":
        return { text: hashText, algo: hashAlgo };
      case "file_hash":
      case "file_size":
      case "image_metadata":
      case "image_hash":
        return { file_path: filePath };
      case "image_resize":
        return { file_path: filePath, width: imgWidth, height: imgHeight };
      case "python_script":
        return { script: pythonScript, timeout: 30 };
      case "ai_inference":
        return { model: aiModel, prompt: aiPrompt };
      default:
        return {};
    }
  }

  // ── Submit job ──────────────────────────────────────────

  async function handleDispatchJob(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (selectedDeviceId === "all_parallel") {
        await api.post("/api/v1/mesh/swarm/run", {
          title:
            jobType === "prime_count"
              ? `Parallel Prime Sweep (${primeN.toLocaleString()})`
              : "Parallel Mesh Workload",
          input_text:
            jobType === "hash_calc"
              ? hashText
              : "HomeMesh parallel multi-device compute execution across connected phones and laptops.",
          pipeline_type: jobType === "prime_count" ? "prime_sweep" : "text_analytics",
        });
        await loadJobs();
        setTab("history");
        return;
      }

      const body: any = {
        job_type: jobType,
        payload: buildPayload(),
        require_gpu: requireGpu,
        require_ai: requireAi || jobType === "ai_inference",
      };

      if (selectedDeviceId !== "auto") {
        body.target_device_id = selectedDeviceId;
      }

      await api.post("/api/v1/compute/jobs", body);
      await loadJobs();
      setTab("history");
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to submit compute job.");
    } finally {
      setSubmitting(false);
    }
  }

  // ── GPU model list (from pool) ───────────────────────────

  const aiModelsAvailable = Array.from(
    new Set(
      (pool?.devices || [])
        .flatMap((d) => d.ai_models || [])
        .filter(Boolean)
    )
  );

  // ─────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────

  return (
    <div className="page-bg flex min-h-screen text-zinc-100">
      <Sidebar />

      <main
        className={`flex-1 p-6 md:p-10 transition-all duration-300 ease-in-out ${
          open ? "md:ml-64" : "md:ml-0 pl-14 md:pl-16"
        }`}
      >
        <div className="mx-auto max-w-7xl animate-fadeIn">

          {/* ── Header ── */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Distributed Compute</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              HomeMesh Compute
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Dispatch jobs across your personal device mesh — CPU, GPU, and Local AI.
            </p>
          </div>

          {/* ── Pool Summary Cards ── */}
          {pool && (
            <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Devices", value: pool.total_devices, icon: Server, color: "text-zinc-200" },
                { label: "Online", value: pool.online_devices, icon: Activity, color: "text-emerald-400" },
                { label: "CPU Cores", value: pool.total_cpu_cores, icon: Cpu, color: "text-zinc-300" },
                { label: "GPU Devices", value: pool.gpu_devices, icon: Zap, color: "text-amber-300" },
                { label: "AI Devices", value: pool.ai_devices, icon: Bot, color: "text-purple-300" },
                { label: "Active Jobs", value: pool.active_jobs, icon: BarChart3, color: "text-zinc-400" },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.label} className="glass-card glass-card-hover rounded-xl p-3.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">{card.label}</p>
                      <Icon className={`h-3.5 w-3.5 ${card.color}`} />
                    </div>
                    <p className="mt-2 text-xl font-bold text-white">{card.value}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Tabs ── */}
          <div className="mb-6 flex gap-1 rounded-xl border border-zinc-800 bg-[#0d0d10] p-1 w-fit shadow-md">
            {[
              { key: "create", label: "Create Job", icon: Play },
              { key: "pool", label: "Device Pool", icon: Layers },
              { key: "history", label: "Job History", icon: Terminal },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key as any)}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-all ${
                  tab === key
                    ? "bg-white text-black font-semibold shadow-md"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* ════════════════════════════════════════════════
              TAB: CREATE JOB
          ════════════════════════════════════════════════ */}
          {tab === "create" && (
            <div className="glass-card rounded-xl p-6">
              <div className="flex items-center gap-2 mb-1">
                <Cpu className="h-5 w-5 text-zinc-300" />
                <h2 className="text-base font-semibold text-white">Dispatch Compute Job</h2>
              </div>
              <p className="mb-6 text-xs text-zinc-400">Select a job type and target device, then dispatch.</p>

              <form onSubmit={handleDispatchJob} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  {/* Device */}
                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1.5">
                      Target Device
                    </label>
                    <select
                      value={selectedDeviceId}
                      onChange={(e) => setSelectedDeviceId(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-[#070709] px-3.5 py-2 text-xs text-zinc-100 outline-none focus:border-zinc-500"
                    >
                      <option value="auto">⚡ Smart Auto-Select (Load, Battery &amp; Health)</option>
                      <option value="all_parallel">🚀 Run Across All Devices (Turbo Parallel)</option>
                      {devices.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} — {d.status}
                        </option>
                      ))}
                    </select>
                    {selectedDeviceId === "auto" && (
                      <div className="mt-3 flex flex-wrap gap-3">
                        <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={requireGpu}
                            onChange={(e) => setRequireGpu(e.target.checked)}
                            className="rounded border-zinc-700 bg-zinc-900"
                          />
                          Require GPU
                        </label>
                        <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={requireAi}
                            onChange={(e) => setRequireAi(e.target.checked)}
                            className="rounded border-zinc-700 bg-zinc-900"
                          />
                          Require AI Runtime
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Job Type */}
                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1.5">
                      Job Type
                    </label>
                    <select
                      value={jobType}
                      onChange={(e) => setJobType(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-[#070709] px-3.5 py-2 text-xs text-zinc-100 outline-none focus:border-zinc-500"
                    >
                      {["System", "Compute", "Files", "Images", "Advanced", "AI"].map((group) => (
                        <optgroup key={group} label={group}>
                          {JOB_TYPES.filter((t) => t.group === group).map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>

                {/* ── Dynamic params ── */}
                {jobType === "prime_count" && (
                  <div className="rounded-lg border border-zinc-800 bg-[#070709] p-4">
                    <label className="text-xs font-medium text-zinc-300">Count primes up to N:</label>
                    <input
                      type="number"
                      value={primeN}
                      onChange={(e) => setPrimeN(Number(e.target.value))}
                      min={100}
                      max={10000000}
                      className="mt-1.5 w-full max-w-xs rounded-md border border-zinc-800 bg-black px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-zinc-500"
                    />
                  </div>
                )}

                {jobType === "hash_calc" && (
                  <div className="grid gap-4 rounded-lg border border-zinc-800 bg-[#070709] p-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-zinc-300">Input Text:</label>
                      <input
                        type="text"
                        value={hashText}
                        onChange={(e) => setHashText(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-zinc-800 bg-black px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-zinc-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-zinc-300">Algorithm:</label>
                      <select
                        value={hashAlgo}
                        onChange={(e) => setHashAlgo(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-zinc-800 bg-black px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-zinc-500"
                      >
                        <option value="sha256">SHA-256</option>
                        <option value="sha512">SHA-512</option>
                        <option value="md5">MD5</option>
                      </select>
                    </div>
                  </div>
                )}

                {["file_hash", "file_size", "image_metadata", "image_hash"].includes(jobType) && (
                  <div className="rounded-lg border border-zinc-800 bg-[#070709] p-4">
                    <label className="text-xs font-medium text-zinc-300">
                      File Path (on target device):
                    </label>
                    <input
                      type="text"
                      value={filePath}
                      onChange={(e) => setFilePath(e.target.value)}
                      placeholder="/home/user/photo.jpg or C:\Users\user\photo.jpg"
                      className="mt-1.5 w-full rounded-md border border-zinc-800 bg-black px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-zinc-500 font-mono"
                    />
                  </div>
                )}

                {jobType === "image_resize" && (
                  <div className="rounded-lg border border-zinc-800 bg-[#070709] p-4 space-y-3">
                    <div>
                      <label className="text-xs font-medium text-zinc-300">File Path (on target device):</label>
                      <input
                        type="text"
                        value={filePath}
                        onChange={(e) => setFilePath(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-zinc-800 bg-black px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-zinc-500 font-mono"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-zinc-300">Width (px):</label>
                        <input
                          type="number"
                          value={imgWidth}
                          onChange={(e) => setImgWidth(Number(e.target.value))}
                          className="mt-1.5 w-full rounded-md border border-zinc-800 bg-black px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-zinc-500"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-zinc-300">Height (px):</label>
                        <input
                          type="number"
                          value={imgHeight}
                          onChange={(e) => setImgHeight(Number(e.target.value))}
                          className="mt-1.5 w-full rounded-md border border-zinc-800 bg-black px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-zinc-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Python Script */}
                {jobType === "python_script" && (
                  <div className="rounded-lg border border-zinc-800 bg-[#050507] p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <Code2 className="h-4 w-4 text-zinc-200" />
                      <label className="text-xs font-semibold text-zinc-200">Python Script (Sandboxed)</label>
                      <span className="ml-auto rounded bg-zinc-800/80 border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-300">
                        30s timeout · Isolated env
                      </span>
                    </div>
                    <textarea
                      ref={scriptRef}
                      value={pythonScript}
                      onChange={(e) => setPythonScript(e.target.value)}
                      rows={10}
                      className="w-full resize-y rounded-md border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-xs text-emerald-400 outline-none focus:border-zinc-500 leading-relaxed"
                      placeholder="# Your Python script here..."
                      spellCheck={false}
                    />
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[
                        {
                          label: "System Info",
                          script:
                            'import platform, os, sys\nprint(f"OS: {platform.platform()}")\nprint(f"Python: {sys.version}")\nprint(f"CPU cores: {os.cpu_count()}")',
                        },
                        {
                          label: "Math Demo",
                          script:
                            "import math, time\nstart = time.time()\nresult = sum(math.sqrt(i) for i in range(1, 100001))\nprint(f\"Result: {result:.2f}\")\nprint(f\"Time: {time.time() - start:.3f}s\")",
                        },
                        {
                          label: "Hello World",
                          script: 'print("Hello from HomeMesh Compute!")\nprint("Your private cloud is working.")',
                        },
                      ].map((t) => (
                        <button
                          key={t.label}
                          type="button"
                          onClick={() => setPythonScript(t.script)}
                          className="rounded-md border border-zinc-800 bg-[#0d0d10] px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 transition-colors"
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI Inference */}
                {jobType === "ai_inference" && (
                  <div className="rounded-lg border border-white/10 bg-[#050507] p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <Bot className="h-4 w-4 text-purple-400" />
                      <label className="text-xs font-semibold text-purple-300">Local AI Inference (Ollama)</label>
                      <span className="ml-auto rounded bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 text-[10px] text-purple-300">
                        {aiModelsAvailable.length > 0 ? `${aiModelsAvailable.length} models detected` : "Runs locally"}
                      </span>
                    </div>

                    {/* How-to guide when Ollama isn't running */}
                    {aiModelsAvailable.length === 0 && (
                      <div className="mb-4 rounded-lg border border-white/5 bg-[#09090b] p-3 text-xs">
                        <div className="flex items-center gap-1.5 font-medium text-zinc-300 mb-1.5">
                          <Bot className="h-3.5 w-3.5 text-purple-400" />
                          <span>How to enable Local AI with Ollama:</span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mb-2">
                          HomeMesh connects directly to Ollama running on your devices. To get started:
                        </p>
                        <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-zinc-400">
                          <li>
                            Install Ollama: <code className="rounded bg-black px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 border border-white/5">winget install Ollama.Ollama</code> or download from <a href="https://ollama.com" target="_blank" rel="noreferrer" className="text-zinc-200 underline hover:text-white">ollama.com</a>
                          </li>
                          <li>
                            Pull & start any model: <code className="rounded bg-black px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 border border-white/5">ollama run llama3</code>
                          </li>
                          <li>
                            HomeMesh device agent will automatically detect Ollama and populate available models within 10 seconds!
                          </li>
                        </ol>
                      </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-zinc-300">Model:</label>
                        {aiModelsAvailable.length > 0 ? (
                          <select
                            value={aiModel}
                            onChange={(e) => setAiModel(e.target.value)}
                            className="mt-1.5 w-full rounded-md border border-white/10 bg-[#09090b] px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-zinc-500"
                          >
                            {aiModelsAvailable.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={aiModel}
                            onChange={(e) => setAiModel(e.target.value)}
                            placeholder="e.g. llama3, qwen2.5, gemma2"
                            className="mt-1.5 w-full rounded-md border border-white/10 bg-[#09090b] px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-zinc-500 font-mono"
                          />
                        )}
                      </div>
                    </div>
                    <div className="mt-3">
                      <label className="text-xs font-medium text-zinc-300">Prompt:</label>
                      <textarea
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        rows={4}
                        className="mt-1.5 w-full resize-y rounded-md border border-white/10 bg-[#09090b] px-3 py-2 text-xs text-zinc-100 outline-none focus:border-zinc-500 leading-relaxed"
                        placeholder="Enter your prompt..."
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[
                        "Explain what HomeMesh is in 5 bullet points.",
                        "What is a distributed personal cloud?",
                        "Write a haiku about computers.",
                      ].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setAiPrompt(p)}
                          className="rounded-md border border-white/5 bg-[#0d0d10] px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 transition-colors"
                        >
                          {p.slice(0, 40)}…
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-black" />
                      Dispatching...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-black" />
                      Dispatch Job
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ════════════════════════════════════════════════
              TAB: DEVICE POOL
          ════════════════════════════════════════════════ */}
          {tab === "pool" && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">Compute Pool</h2>
                <p className="mt-0.5 text-xs text-zinc-400">All devices and their compute capabilities</p>
              </div>

              {!pool ? (
                <div className="flex h-48 items-center justify-center rounded-xl glass-card">
                  <RefreshCw className="h-5 w-5 animate-spin text-zinc-400" />
                </div>
              ) : pool.devices.length === 0 ? (
                <div className="rounded-xl glass-card p-12 text-center">
                  <Server className="mx-auto h-8 w-8 text-zinc-600" />
                  <p className="mt-3 text-sm text-zinc-400">No devices registered.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {pool.devices.map((d) => (
                    <div
                      key={d.id}
                      className="glass-card glass-card-hover rounded-xl p-5"
                    >
                      {/* Device name & status */}
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Server className="h-4 w-4 text-zinc-300" />
                          <span className="text-sm font-semibold text-white">{d.name}</span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                            d.status === "online"
                              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                              : d.status === "offline"
                              ? "border-red-500/20 bg-red-500/10 text-red-400"
                              : "border-amber-500/20 bg-amber-500/10 text-amber-400"
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${d.status === "online" ? "bg-emerald-400 animate-pulse" : d.status === "offline" ? "bg-red-400" : "bg-amber-400"}`} />
                          {d.status.toUpperCase()}
                        </span>
                      </div>

                      {/* Metrics */}
                      <div className="space-y-1.5">
                        {d.cpu_percent !== null && (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-zinc-400 flex items-center gap-1"><Cpu className="h-3 w-3" /> CPU</span>
                            <span className="font-mono text-white">{d.cpu_percent?.toFixed(1)}%</span>
                          </div>
                        )}
                        {d.memory_percent !== null && (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-zinc-400">RAM</span>
                            <span className="font-mono text-white">{d.memory_percent?.toFixed(1)}%</span>
                          </div>
                        )}
                        {d.cpu_cores && (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-zinc-400">Cores</span>
                            <span className="font-mono text-white">{d.cpu_cores}</span>
                          </div>
                        )}
                      </div>

                      {/* Capability badges */}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {d.gpu_available && (
                          <span className="flex items-center gap-1 rounded-md bg-zinc-800 border border-zinc-700 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                            <Zap className="h-3 w-3" />
                            {d.gpu_name || "GPU"}
                            {d.gpu_memory_mb && ` · ${Math.round(d.gpu_memory_mb / 1024)}GB`}
                          </span>
                        )}
                        {d.ai_runtime && (
                          <span className="flex items-center gap-1 rounded-md bg-zinc-800 border border-zinc-700 px-2 py-0.5 text-[10px] font-medium text-purple-300">
                            <Bot className="h-3 w-3" />
                            {d.ai_runtime}
                          </span>
                        )}
                        {d.ai_models && d.ai_models.length > 0 && (
                          <span className="flex items-center gap-1 rounded-md bg-zinc-800 border border-zinc-700 px-2 py-0.5 text-[10px] font-medium text-purple-300">
                            <Sparkles className="h-3 w-3" />
                            {d.ai_models.slice(0, 2).join(", ")}
                            {d.ai_models.length > 2 && ` +${d.ai_models.length - 2}`}
                          </span>
                        )}
                        {d.compute_enabled && (
                          <span className="flex items-center gap-1 rounded-md bg-zinc-800 border border-zinc-700 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                            <Cpu className="h-3 w-3" />
                            Compute
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ════════════════════════════════════════════════
              TAB: JOB HISTORY
          ════════════════════════════════════════════════ */}
          {tab === "history" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-white">Execution History</h2>
                  <p className="mt-0.5 text-xs text-zinc-400">Real-time compute results — auto-refreshing</p>
                </div>
                <span className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live
                </span>
              </div>

              {turboRuns.length > 0 && (
                <div className="space-y-2.5">
                  {turboRuns.slice(0, 3).map((run) => (
                    <div
                      key={run.id}
                      className="glass-card rounded-xl p-4 border-emerald-500/20 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Zap className="h-4 w-4 text-amber-400" />
                          <span className="text-xs font-semibold text-white">{run.title}</span>
                        </div>
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          {run.status === "completed"
                            ? `Completed${run.speedup_factor ? ` · ${run.speedup_factor}x faster` : ""}`
                            : "Running across devices..."}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        Split into {run.map_tasks?.length || 0} parallel parts across{" "}
                        {Array.from(new Set((run.map_tasks || []).map((t: any) => t.device_name))).join(", ")}
                      </p>
                      {run.final_result?.total_primes_counted && (
                        <p className="text-xs font-mono text-emerald-300">
                          Total Primes Found: {run.final_result.total_primes_counted.toLocaleString()}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {loading ? (
                <div className="flex h-48 items-center justify-center rounded-xl glass-card">
                  <RefreshCw className="h-5 w-5 animate-spin text-zinc-400" />
                </div>
              ) : jobs.length === 0 ? (
                <div className="rounded-xl glass-card p-12 text-center">
                  <Terminal className="mx-auto h-8 w-8 text-zinc-600" />
                  <p className="mt-3 text-sm text-zinc-400">No compute jobs dispatched yet.</p>
                  <button
                    onClick={() => setTab("create")}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 transition-colors"
                  >
                    <Play className="h-3.5 w-3.5 fill-black" />
                    Create First Job
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {jobs.map((job) => (
                    <div
                      key={job.id}
                      className="glass-card glass-card-hover rounded-xl p-4"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#070709] text-zinc-200 border border-white/5 flex-shrink-0">
                            {job.job_type === "ai_inference" ? (
                              <Bot className="h-4 w-4 text-purple-400" />
                            ) : job.job_type === "python_script" ? (
                              <Code2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <Cpu className="h-4 w-4 text-zinc-300" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-xs font-semibold text-white">
                              <span className="font-mono text-zinc-200">{job.job_type}</span>
                            </h3>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {job.execution_device_name
                                ? `Ran on: ${job.execution_device_name}`
                                : job.target_device_name
                                ? `Target: ${job.target_device_name}`
                                : "Auto-scheduled"}
                              {" · "}
                              {new Date(job.created_at).toLocaleTimeString()}
                              {job.started_at && (
                                <> · {elapsedMs(job.started_at, job.completed_at)}</>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={job.status} />
                        </div>
                      </div>

                      {/* Result */}
                      {job.result && (
                        <div className="mt-3 rounded-lg bg-[#050507] p-3 border border-white/5">
                          <p className="mb-1.5 text-[10px] uppercase font-medium tracking-wider text-zinc-500">
                            Output
                          </p>
                          {job.job_type === "ai_inference" && typeof job.result === "object" && job.result?.response ? (
                            <div className="text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
                              {job.result.response}
                              {job.result.execution_time_ms && (
                                <p className="mt-2 text-[10px] text-zinc-500">
                                  ⏱ {(job.result.execution_time_ms / 1000).toFixed(2)}s · {job.result.model}
                                </p>
                              )}
                            </div>
                          ) : job.job_type === "python_script" && typeof job.result === "object" ? (
                            <div>
                              <pre className="overflow-x-auto font-mono text-emerald-400 text-xs leading-relaxed whitespace-pre-wrap">
                                {job.result.stdout || "(no output)"}
                              </pre>
                              {job.result.stderr && (
                                <pre className="mt-1 overflow-x-auto font-mono text-red-400 text-xs leading-relaxed whitespace-pre-wrap">
                                  {job.result.stderr}
                                </pre>
                              )}
                              <p className="mt-1 text-[10px] text-zinc-500">
                                exit {job.result.exit_code} · {(job.result.execution_time_ms / 1000).toFixed(2)}s
                              </p>
                            </div>
                          ) : (
                            <pre className="overflow-x-auto font-mono text-emerald-400 text-xs leading-relaxed">
                              {formatResult(job.result)}
                            </pre>
                          )}
                        </div>
                      )}

                      {job.error_message && !job.result && (
                        <div className="mt-3 rounded-lg bg-red-500/10 border border-red-500/20 p-3">
                          <p className="text-xs font-semibold text-red-400">Execution Error</p>
                          <p className="mt-0.5 text-xs text-red-300 font-mono text-[11px]">{job.error_message}</p>
                          {job.job_type === "ai_inference" && (
                            <p className="mt-2 text-[11px] text-zinc-400">
                              Tip: Start Ollama with <code className="text-zinc-200 font-mono">ollama run llama3</code> or <code className="text-zinc-200 font-mono">ollama serve</code>. HomeMesh connects via <code className="text-zinc-200 font-mono">http://localhost:11434</code>.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
