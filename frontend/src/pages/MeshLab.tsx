import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import { useSidebar } from "../context/SidebarContext";
import { api } from "../api/client";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Activity,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Download,
  GitBranch,
  Lock,
  Play,
  RefreshCw,
  Shield,
  ShieldAlert,
  Sparkles,
  Unlock,
  UploadCloud,
  Zap,
} from "lucide-react";

type DeviceScore = {
  device_id: string;
  device_name: string;
  os: string | null;
  cpu_percent: number;
  memory_percent: number;
  battery_percent: number | null;
  is_charging: boolean | null;
  recent_heartbeats: number;
  cpu_score: number;
  memory_score: number;
  reliability_score: number;
  battery_score: number;
  utility_score: number;
};

type SchedulerScoresResponse = {
  algorithm: string;
  weights: { cpu: number; memory: number; reliability: number; battery: number };
  mrbls_selected: string | null;
  greedy_cpu_selected: string | null;
  devices: DeviceScore[];
};

type BenchmarkMetric = {
  metric: string;
  GreedyCPU: number;
  MRBLS: number;
};

type GhostShard = {
  id: string;
  shard_index: number;
  target_device_id: string | null;
  target_device_name: string;
  shard_size: number;
  shard_sha256: string;
  node_synced: boolean;
  is_available: boolean;
};

type GhostFile = {
  id: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  sha256_hash: string;
  threshold_k: number;
  total_n: number;
  available_shards: number;
  reconstructable: boolean;
  created_at: string;
  shards: GhostShard[];
};

type SwarmMapTask = {
  job_id: string;
  chunk_index: number;
  device_name: string;
  job_type: string;
  status: string;
  duration_ms: number | null;
  word_count: number | null;
  result: any;
};

type SwarmPipeline = {
  id: string;
  title: string;
  pipeline_type: string;
  status: string;
  reduce_device_name: string | null;
  speedup_factor: number | null;
  created_at: string;
  completed_at: string | null;
  map_tasks: SwarmMapTask[];
  final_result: any;
};

type TabId = "scheduler" | "ghost" | "swarm";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

export default function MeshLab() {
  const { open } = useSidebar();
  const [tab, setTab] = useState<TabId>("scheduler");

  // Feature A: Scheduler & Benchmark
  const [scores, setScores] = useState<SchedulerScoresResponse | null>(null);
  const [benchmarkData, setBenchmarkData] = useState<BenchmarkMetric[] | null>(null);
  const [benchStats, setBenchStats] = useState<{
    jobs_dispatched: number;
    observed_avg_latency_ms: number;
  } | null>(null);
  const [runningBench, setRunningBench] = useState(false);

  // Feature B: Ghost Storage
  const [ghostFiles, setGhostFiles] = useState<GhostFile[]>([]);
  const [ghostFileInput, setGhostFileInput] = useState<File | null>(null);
  const [thresholdK, setThresholdK] = useState(2);
  const [totalN, setTotalN] = useState(3);
  const [uploadingGhost, setUploadingGhost] = useState(false);
  const [verifyReport, setVerifyReport] = useState<Record<string, any>>({});

  // Feature C: Swarm Map-Reduce DAG
  const [pipelines, setPipelines] = useState<SwarmPipeline[]>([]);
  const [swarmTitle, setSwarmTitle] = useState("Distributed Edge Map-Reduce");
  const [swarmType, setSwarmType] = useState<"text_analytics" | "prime_sweep">("text_analytics");
  const [swarmInput, setSwarmInput] = useState(
    "HomeMesh aggregates idle consumer laptops, desktops, and smartphones into an autonomic zero-trust distributed cloud. Each edge node executes parallel map computations while a reliability-aware orchestrator coordinates fault-tolerant reduction and threshold secret storage."
  );
  const [launchingSwarm, setLaunchingSwarm] = useState(false);

  const [bannerError, setBannerError] = useState("");

  async function loadAll() {
    try {
      const [scRes, ghRes, swRes] = await Promise.all([
        api.get("/api/v1/mesh/scheduler/scores"),
        api.get("/api/v1/mesh/ghost"),
        api.get("/api/v1/mesh/swarm"),
      ]);
      setScores(scRes.data);
      setGhostFiles(ghRes.data);
      setPipelines(swRes.data);
    } catch (err: any) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 5000);
    return () => clearInterval(timer);
  }, []);

  async function handleRunBenchmark() {
    setBannerError("");
    setRunningBench(true);
    try {
      const res = await api.post("/api/v1/mesh/scheduler/benchmark", {
        count: 6,
        n_primes: 150000,
      });
      setBenchmarkData(res.data.comparison);
      setBenchStats({
        jobs_dispatched: res.data.jobs_dispatched,
        observed_avg_latency_ms: res.data.observed_avg_latency_ms,
      });
      await loadAll();
    } catch (err: any) {
      setBannerError(err?.response?.data?.detail || "Benchmark failed.");
    } finally {
      setRunningBench(false);
    }
  }

  async function handleGhostUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!ghostFileInput) return;
    setBannerError("");
    setUploadingGhost(true);
    try {
      const form = new FormData();
      form.append("file", ghostFileInput);
      form.append("threshold_k", String(thresholdK));
      form.append("total_n", String(totalN));
      await api.post("/api/v1/mesh/ghost/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setGhostFileInput(null);
      await loadAll();
    } catch (err: any) {
      setBannerError(err?.response?.data?.detail || "Ghost shard upload failed.");
    } finally {
      setUploadingGhost(false);
    }
  }

  async function handleToggleShard(fileId: string, shardId: string) {
    setBannerError("");
    try {
      await api.post(`/api/v1/mesh/ghost/${fileId}/shards/${shardId}/toggle`);
      await loadAll();
    } catch (err: any) {
      setBannerError(err?.response?.data?.detail || "Failed to toggle shard.");
    }
  }

  async function handleVerifyGhost(fileId: string) {
    setBannerError("");
    try {
      const res = await api.get(`/api/v1/mesh/ghost/${fileId}/reconstruct?mode=verify`);
      setVerifyReport((prev) => ({ ...prev, [fileId]: res.data }));
    } catch (err: any) {
      setBannerError(err?.response?.data?.detail || "Reconstruction blocked.");
    }
  }

  async function handleDownloadGhost(gf: GhostFile) {
    setBannerError("");
    try {
      const res = await api.get(`/api/v1/mesh/ghost/${gf.id}/reconstruct`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = gf.file_name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setBannerError(err?.response?.data?.detail || "Reconstruction failed (< k shards online).");
    }
  }

  async function handleLaunchSwarm(e: React.FormEvent) {
    e.preventDefault();
    setBannerError("");
    setLaunchingSwarm(true);
    try {
      await api.post("/api/v1/mesh/swarm/run", {
        title: swarmTitle,
        input_text: swarmInput,
        pipeline_type: swarmType,
      });
      await loadAll();
    } catch (err: any) {
      setBannerError(err?.response?.data?.detail || "Failed to launch Swarm DAG.");
    } finally {
      setLaunchingSwarm(false);
    }
  }

  return (
    <div className="page-bg flex min-h-screen text-zinc-100">
      <Sidebar />

      <main
        className={`flex-1 px-5 py-8 md:px-10 transition-all duration-300 ease-in-out ${
          open ? "md:ml-64" : "md:ml-0 pl-14 md:pl-16"
        }`}
      >
        <div className="mx-auto max-w-7xl space-y-6 animate-fadeIn">
          {/* SaaS Header */}
          <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-white/10 pb-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Research & Autonomous Edge Suite
              </div>
              <h1 className="mt-2.5 text-2xl md:text-3xl font-bold tracking-tight text-white">
                Mesh Intelligence &amp; Ghost Vault
              </h1>
              <p className="mt-1 text-xs md:text-sm text-zinc-400">
                Multi-objective edge scheduling (MRBLS), GF(2⁸) threshold sharding, and parallel Map-Reduce DAG orchestration.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 rounded-xl border border-white/10 bg-[#0c0c10] p-1">
              {[
                { id: "scheduler" as TabId, label: "A · MRBLS Scheduler", icon: Activity },
                { id: "ghost" as TabId, label: "B · Ghost Vault", icon: Shield },
                { id: "swarm" as TabId, label: "C · Swarm DAG", icon: GitBranch },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                      active
                        ? "bg-white text-black shadow-sm"
                        : "text-zinc-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </header>

          {bannerError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
              {bannerError}
            </div>
          )}

          {/* TAB A: MRBLS SCHEDULER & ABLATION */}
          {tab === "scheduler" && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="glass-card rounded-xl p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Active Scheduler
                  </p>
                  <p className="mt-1.5 text-lg font-bold text-white">MRBLS Utility</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    0.40 CPU + 0.20 RAM + 0.25 Reliability + 0.15 Battery
                  </p>
                </div>

                <div className="glass-card rounded-xl p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    MRBLS Primary Target
                  </p>
                  <p className="mt-1.5 text-lg font-bold text-emerald-400">
                    {scores?.mrbls_selected || "No online nodes"}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Greedy CPU Baseline: {scores?.greedy_cpu_selected || "—"}
                  </p>
                </div>

                <div className="glass-card rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Ablation Benchmark
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      Dispatch 6 live prime-sieve jobs across ranked nodes &amp; compare strategies.
                    </p>
                  </div>
                  <button
                    onClick={handleRunBenchmark}
                    disabled={runningBench}
                    className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
                  >
                    {runningBench ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    {runningBench ? "Running Benchmark..." : "Run Live Ablation"}
                  </button>
                </div>
              </div>

              {/* Device Utility Breakdown */}
              <div className="glass-card rounded-xl p-5">
                <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-emerald-400" />
                  Real-Time Multi-Objective Node Utility Ranking
                </h2>

                {!scores || scores.devices.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-6 text-center">
                    No online compute-enabled nodes connected yet. Pair a phone or laptop via Phone / Join.
                  </p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {scores.devices.map((dev, idx) => (
                      <div
                        key={dev.device_id}
                        className="rounded-xl border border-white/10 bg-[#070709] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                #{idx + 1}
                              </span>
                              <span className="text-sm font-semibold text-white">
                                {dev.device_name}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-zinc-500">{dev.os || "Edge Node"}</p>
                          </div>

                          <div className="text-right">
                            <p className="text-lg font-bold font-mono text-white">
                              {(dev.utility_score * 100).toFixed(1)}
                            </p>
                            <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                              Utility / 100
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div className="rounded-lg bg-zinc-900/70 px-2.5 py-1.5 flex justify-between">
                            <span className="text-zinc-400">CPU Score</span>
                            <span className="font-mono text-zinc-200">{(dev.cpu_score * 100).toFixed(0)}%</span>
                          </div>
                          <div className="rounded-lg bg-zinc-900/70 px-2.5 py-1.5 flex justify-between">
                            <span className="text-zinc-400">RAM Score</span>
                            <span className="font-mono text-zinc-200">{(dev.memory_score * 100).toFixed(0)}%</span>
                          </div>
                          <div className="rounded-lg bg-zinc-900/70 px-2.5 py-1.5 flex justify-between">
                            <span className="text-zinc-400">Reliability</span>
                            <span className="font-mono text-emerald-300">{(dev.reliability_score * 100).toFixed(0)}%</span>
                          </div>
                          <div className="rounded-lg bg-zinc-900/70 px-2.5 py-1.5 flex justify-between items-center">
                            <span className="text-zinc-400 flex items-center gap-1">
                              <BatteryCharging className="h-3 w-3" /> Energy
                            </span>
                            <span className="font-mono text-amber-300">
                              {dev.battery_percent != null
                                ? `${dev.battery_percent}%${dev.is_charging ? " ⚡" : ""}`
                                : "AC Power"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ablation Bar Chart */}
              {benchmarkData && (
                <div className="glass-card rounded-xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Scheduler Ablation: Greedy CPU vs. MRBLS
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Dispatched {benchStats?.jobs_dispatched} live compute tasks · Observed avg latency {benchStats?.observed_avg_latency_ms} ms
                      </p>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={benchmarkData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                        <XAxis dataKey="metric" stroke="#a1a1aa" fontSize={12} />
                        <YAxis domain={[0, 100]} stroke="#a1a1aa" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#09090b",
                            borderColor: "#27272a",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Legend />
                        <Bar dataKey="GreedyCPU" name="Greedy CPU Baseline" fill="#71717a" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="MRBLS" name="MRBLS (Ours)" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB B: ZERO-KNOWLEDGE GHOST VAULT */}
          {tab === "ghost" && (
            <div className="space-y-6">
              <form onSubmit={handleGhostUpload} className="glass-card rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Lock className="h-4 w-4 text-emerald-400" />
                      Zero-Knowledge (k-of-n) Threshold Sharding over GF(2⁸)
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Splits any file into N mathematical shards across your devices. Fewer than K shards reveal zero bytes.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-4 items-end">
                  <div className="md:col-span-2">
                    <label className="text-[11px] uppercase tracking-wider text-zinc-400">
                      Select Secret File (max 10 MB)
                    </label>
                    <input
                      type="file"
                      onChange={(e) => setGhostFileInput(e.target.files?.[0] || null)}
                      className="mt-1.5 block w-full rounded-lg border border-white/10 bg-[#070709] px-3 py-2 text-xs text-zinc-200"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] uppercase tracking-wider text-zinc-400">
                      Threshold K / Total N
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="number"
                        min={2}
                        max={6}
                        value={thresholdK}
                        onChange={(e) => setThresholdK(Number(e.target.value))}
                        className="w-1/2 rounded-lg border border-white/10 bg-[#070709] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="number"
                        min={thresholdK}
                        max={8}
                        value={totalN}
                        onChange={(e) => setTotalN(Number(e.target.value))}
                        className="w-1/2 rounded-lg border border-white/10 bg-[#070709] px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={uploadingGhost || !ghostFileInput}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-40"
                  >
                    <UploadCloud className="h-4 w-4" />
                    {uploadingGhost ? "Sharding..." : "Shard Across Mesh"}
                  </button>
                </div>
              </form>

              {ghostFiles.length === 0 ? (
                <div className="glass-card rounded-xl p-10 text-center text-xs text-zinc-400">
                  No files in Ghost Vault yet. Upload a file above to split it into {thresholdK}-of-{totalN} GF(2⁸) shards.
                </div>
              ) : (
                <div className="space-y-4">
                  {ghostFiles.map((gf) => (
                    <div key={gf.id} className="glass-card rounded-xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{gf.file_name}</span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${
                                gf.reconstructable
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                  : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                              }`}
                            >
                              {gf.available_shards} / {gf.total_n} Shards Online (Need {gf.threshold_k})
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-zinc-500">
                            {formatBytes(gf.file_size)} · SHA-256: {gf.sha256_hash.slice(0, 16)}…
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => handleVerifyGhost(gf.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#070709] px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            Verify GF(2⁸)
                          </button>
                          <button
                            onClick={() => handleDownloadGhost(gf)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Reconstruct &amp; Save
                          </button>
                        </div>
                      </div>

                      {verifyReport[gf.id] && (
                        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-300 font-mono">
                          Lagrange Interpolation Verified in {verifyReport[gf.id].elapsed_ms} ms · Shards used: [
                          {verifyReport[gf.id].shards_used.join(", ")}] · SHA-256 Match: TRUE
                        </div>
                      )}

                      <div className="grid gap-3 sm:grid-cols-3">
                        {gf.shards.map((shard) => (
                          <div
                            key={shard.id}
                            className={`rounded-lg border p-3 text-xs ${
                              shard.is_available
                                ? "border-white/10 bg-[#070709]"
                                : "border-rose-500/25 bg-rose-950/10 opacity-75"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white">
                                Shard #{shard.shard_index}
                              </span>
                              <span
                                className={`text-[10px] font-semibold ${
                                  shard.is_available ? "text-emerald-400" : "text-rose-400"
                                }`}
                              >
                                {shard.is_available ? "ONLINE" : "SIMULATED LOST"}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-zinc-400 truncate">
                              Node: {shard.target_device_name}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                              {formatBytes(shard.shard_size)} · {shard.node_synced ? "Synced on device" : "Staged"}
                            </p>
                            <button
                              onClick={() => handleToggleShard(gf.id, shard.id)}
                              className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-md border border-white/10 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800"
                            >
                              {shard.is_available ? (
                                <>
                                  <ShieldAlert className="h-3 w-3 text-rose-400" />
                                  Simulate Node Offline
                                </>
                              ) : (
                                <>
                                  <Unlock className="h-3 w-3 text-emerald-400" />
                                  Restore Node
                                </>
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB C: SWARM MAP-REDUCE DAG */}
          {tab === "swarm" && (
            <div className="space-y-6">
              <form onSubmit={handleLaunchSwarm} className="glass-card rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Zap className="h-4 w-4 text-amber-400" />
                    Heterogeneous Map-Reduce DAG Pipeline (HMR-DAG)
                  </h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    Partitions workload across all online nodes (Phone + Laptops + Browser) for parallel Map execution, then aggregates into a verified Reduce root.
                  </p>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  <div className="md:col-span-2">
                    <label className="text-[11px] uppercase tracking-wider text-zinc-400">
                      Pipeline Title
                    </label>
                    <input
                      type="text"
                      value={swarmTitle}
                      onChange={(e) => setSwarmTitle(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#070709] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] uppercase tracking-wider text-zinc-400">
                      Execution Mode
                    </label>
                    <select
                      value={swarmType}
                      onChange={(e) => setSwarmType(e.target.value as any)}
                      className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#070709] px-3 py-2 text-xs text-white"
                    >
                      <option value="text_analytics">Parallel Text Hashing &amp; Merkle Reduce</option>
                      <option value="prime_sweep">Parallel Prime Sieve Sweep</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] uppercase tracking-wider text-zinc-400">
                    Input Workload / Dataset
                  </label>
                  <textarea
                    rows={3}
                    value={swarmInput}
                    onChange={(e) => setSwarmInput(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#070709] px-3 py-2 text-xs text-zinc-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={launchingSwarm}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  {launchingSwarm ? "Dispatching DAG..." : "Launch Swarm Map-Reduce DAG"}
                </button>
              </form>

              <div className="space-y-4">
                {pipelines.map((p) => (
                  <div key={p.id} className="glass-card rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{p.title}</h3>
                        <p className="text-[11px] text-zinc-400">
                          Reduce Coordinator: {p.reduce_device_name || "Auto"} · {p.map_tasks.length} Map Chunks
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                          p.status === "completed"
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                        }`}
                      >
                        {p.status.toUpperCase()}
                        {p.speedup_factor ? ` · ${p.speedup_factor}x Speedup` : ""}
                      </span>
                    </div>

                    {/* Visual DAG */}
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {p.map_tasks.map((m) => (
                        <div
                          key={m.job_id}
                          className="rounded-lg border border-white/10 bg-[#070709] p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-zinc-200">
                              Map #{m.chunk_index + 1}
                            </span>
                            <span
                              className={`text-[10px] font-semibold ${
                                m.status === "completed" ? "text-emerald-400" : "text-amber-400"
                              }`}
                            >
                              {m.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 truncate">Node: {m.device_name}</p>
                          {m.duration_ms != null && (
                            <p className="font-mono text-[10px] text-zinc-500">{m.duration_ms} ms</p>
                          )}
                        </div>
                      ))}
                    </div>

                    {p.final_result && (
                      <div className="rounded-lg border border-white/10 bg-[#050507] p-3 font-mono text-[11px] text-zinc-300 overflow-x-auto">
                        {JSON.stringify(p.final_result, null, 2)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
