import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import DeviceCard from "../components/DeviceCard";
import Sidebar from "../components/Sidebar";
import { useSidebar } from "../context/SidebarContext";
import CreateDeviceModal from "../components/CreateDeviceModal";
import AddDeviceModal from "../components/AddDeviceModal";
import {
  Server,
  AlertTriangle,
  Plus,
  UploadCloud,
  Laptop,
  RefreshCw,
  Database,
  Image,
  Bot,
  Activity,
  Sparkles,
  Shield,
  GitBranch,
  ArrowUpRight,
} from "lucide-react";

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

type Device = {
  id: string;
  name: string;
  hostname: string | null;
  os: string | null;
  status: string;
  last_seen: string | null;
  compute_enabled?: boolean;
  server_enabled?: boolean;
  latest_metrics?: {
    cpu_percent: number | null;
    memory_percent: number | null;
    disk_percent: number | null;
    disk_total: number | null;
    gpu_available?: boolean;
    gpu_name?: string | null;
    ai_runtime?: string | null;
    ai_models?: string[] | null;
  } | null;
};

// ─────────────────────────────────────────────────────────
// Network Mesh Visualization
// ─────────────────────────────────────────────────────────

function NetworkMesh({ devices }: { devices: Device[] }) {
  if (devices.length === 0) return null;

  // Position devices in a horizontal row under the hub
  const hubX = 260;
  const hubY = 52;
  const deviceY = 160;
  const totalWidth = 520;
  const spacing = totalWidth / Math.max(devices.length, 1);
  const startX = spacing / 2;

  return (
    <div className="mb-8 overflow-hidden rounded-xl border border-zinc-850 bg-[#070709] px-4 pt-4 pb-5 shadow-lg">
      <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        Your HomeMesh Network
      </p>
      <div className="overflow-x-auto">
        <svg
          width={Math.max(520, devices.length * 130)}
          height={230}
          className="mx-auto block"
          style={{ minWidth: 320 }}
        >
          {/* Hub node */}
          <defs>
            <radialGradient id="hubGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3f3f46" />
              <stop offset="100%" stopColor="#18181b" />
            </radialGradient>
          </defs>

          {/* Lines from hub to each device */}
          {devices.map((_, i) => {
            const dx = startX + i * spacing;
            return (
              <line
                key={i}
                x1={hubX}
                y1={hubY + 22}
                x2={dx}
                y2={deviceY - 20}
                stroke="#27272a"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            );
          })}

          {/* Hub */}
          <circle cx={hubX} cy={hubY} r={22} fill="url(#hubGrad)" stroke="#52525b" strokeWidth="1.5" />
          <text x={hubX} y={hubY + 4} textAnchor="middle" fontSize="9" fontWeight="bold" fill="white">
            HomeMesh
          </text>
          <text x={hubX} y={hubY + 35} textAnchor="middle" fontSize="8" fill="#a1a1aa">
            Cloud Hub
          </text>

          {/* Devices */}
          {devices.map((device, i) => {
            const dx = startX + i * spacing;
            const online = device.status === "online";
            const hasGpu = device.latest_metrics?.gpu_available;
            const hasAi = !!device.latest_metrics?.ai_runtime;

            const circleColor = online
              ? device.status === "online"
                ? "#10b981"
                : "#f59e0b"
              : "#ef4444";

            return (
              <g key={device.id}>
                {/* Device circle */}
                <circle
                  cx={dx}
                  cy={deviceY}
                  r={20}
                  fill={online ? "#1e3a4a" : "#2a1f1f"}
                  stroke={circleColor}
                  strokeWidth={1.5}
                />

                {/* Status dot */}
                <circle
                  cx={dx + 14}
                  cy={deviceY - 14}
                  r={5}
                  fill={online ? "#10b981" : device.status === "pending" ? "#f59e0b" : "#ef4444"}
                />
                {online && (
                  <circle
                    cx={dx + 14}
                    cy={deviceY - 14}
                    r={7}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth={1}
                    opacity={0.4}
                  />
                )}

                {/* GPU badge */}
                {hasGpu && (
                  <rect x={dx - 8} y={deviceY + 22} width={16} height={10} rx={3} fill="#78350f" />
                )}
                {hasGpu && (
                  <text x={dx} y={deviceY + 30} textAnchor="middle" fontSize="6" fill="#fbbf24" fontWeight="bold">
                    GPU
                  </text>
                )}

                {/* AI badge */}
                {hasAi && (
                  <rect x={hasGpu ? dx + 12 : dx - 8} y={deviceY + 22} width={16} height={10} rx={3} fill="#4a1d96" />
                )}
                {hasAi && (
                  <text x={hasGpu ? dx + 20 : dx} y={deviceY + 30} textAnchor="middle" fontSize="6" fill="#c084fc" fontWeight="bold">
                    AI
                  </text>
                )}

                {/* Device name */}
                <text
                  x={dx}
                  y={deviceY + 44}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="600"
                  fill="white"
                >
                  {device.name.slice(0, 12)}
                </text>

                {/* Status text */}
                <text
                  x={dx}
                  y={deviceY + 56}
                  textAnchor="middle"
                  fontSize="7.5"
                  fill={online ? "#10b981" : device.status === "pending" ? "#f59e0b" : "#ef4444"}
                >
                  {device.status.toUpperCase()}
                </text>

                {/* CPU % */}
                {device.latest_metrics?.cpu_percent != null && (
                  <text x={dx} y={deviceY + 67} textAnchor="middle" fontSize="7" fill="#64748b">
                    CPU {device.latest_metrics.cpu_percent.toFixed(0)}%
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// ─────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────

export default function Dashboard() {
  const { open } = useSidebar();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [photoCount, setPhotoCount] = useState<number | null>(null);

  const [showCreateDevice, setShowCreateDevice] = useState(false);
  const [pairingDeviceId, setPairingDeviceId] = useState<string | null>(null);

  async function loadDevices() {
    try {
      const response = await api.get("/api/v1/devices");
      setDevices(response.data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Unable to load devices.");
    } finally {
      setLoading(false);
    }
  }

  async function loadPhotoCount() {
    try {
      const res = await api.get("/api/v1/photos");
      setPhotoCount(res.data.length);
    } catch {
      setPhotoCount(null);
    }
  }

  useEffect(() => {
    loadDevices();
    loadPhotoCount();
    const interval = window.setInterval(() => {
      loadDevices();
    }, 10_000);
    return () => window.clearInterval(interval);
  }, []);

  function handleDeviceCreated(deviceId: string) {
    setShowCreateDevice(false);
    loadDevices();
    setPairingDeviceId(deviceId);
  }

  // ── Stats ───────────────────────────────────────────────

  const totalDevices = devices.length;
  const onlineDevices = devices.filter((d) => d.status === "online").length;
  const offlineDevices = devices.filter((d) => d.status === "offline").length;
  const pendingDevices = devices.filter((d) => d.status === "pending").length;

  const alertCount = devices.filter((d) => {
    const cpu = d.latest_metrics?.cpu_percent;
    const memory = d.latest_metrics?.memory_percent;
    const disk = d.latest_metrics?.disk_percent;
    return (
      (cpu != null && cpu >= 80) ||
      (memory != null && memory >= 80) ||
      (disk != null && disk >= 90)
    );
  }).length;

  // Total storage across all online devices
  const totalStorageBytes = devices.reduce((acc, d) => {
    const disk = d.latest_metrics?.disk_total;
    return acc + (disk || 0);
  }, 0);

  const gpuDevices = devices.filter(
    (d) => d.status === "online" && d.latest_metrics?.gpu_available
  ).length;

  const aiDevices = devices.filter(
    (d) => d.status === "online" && d.latest_metrics?.ai_runtime
  ).length;

  // ── Summary cards ────────────────────────────────────────

  const summaryCards = [
    {
      label: "Total Devices",
      value: `${onlineDevices} / ${totalDevices}`,
      description: `${offlineDevices} offline · ${pendingDevices} pending`,
      icon: Server,
      iconColor: "text-zinc-200",
      borderColor: "border-zinc-800",
      subColor: "text-zinc-400",
    },
    {
      label: "Storage",
      value: totalStorageBytes > 0 ? formatBytes(totalStorageBytes) : "—",
      description: "Total across all devices",
      icon: Database,
      iconColor: "text-emerald-400",
      borderColor: "border-emerald-500/20",
      subColor: "text-zinc-400",
    },
    {
      label: "Photos",
      value: photoCount != null ? photoCount.toString() : "—",
      description: "Synced to HomeMesh",
      icon: Image,
      iconColor: "text-zinc-300",
      borderColor: "border-zinc-800",
      subColor: "text-zinc-400",
    },
    {
      label: "GPU Compute",
      value: gpuDevices.toString(),
      description: "GPU-enabled online devices",
      icon: Activity,
      iconColor: "text-amber-300",
      borderColor: "border-amber-500/20",
      subColor: "text-zinc-400",
    },
    {
      label: "Local AI",
      value: aiDevices.toString(),
      description: "Devices with Ollama / AI runtime",
      icon: Bot,
      iconColor: "text-purple-300",
      borderColor: "border-purple-500/20",
      subColor: "text-zinc-400",
    },
    {
      label: "Alerts",
      value: alertCount.toString(),
      description: "High resource usage",
      icon: AlertTriangle,
      iconColor: "text-rose-400",
      borderColor: "border-rose-500/20",
      subColor: "text-zinc-400",
    },
  ];

  return (
    <div className="page-bg flex min-h-screen text-zinc-100">
      <Sidebar />

      <main
        className={`flex-1 px-6 py-8 md:px-10 transition-all duration-300 ease-in-out ${
          open ? "md:ml-64" : "md:ml-0 pl-14 md:pl-16"
        }`}
      >
        <div className="relative z-10 mx-auto max-w-6xl animate-fadeIn">

          {/* Header */}
          <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  HomeMesh Cloud
                </span>
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
                Personal Cloud Dashboard
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                Your computers. Your cloud. Your control.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/join"
                className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 shadow-sm"
              >
                <Sparkles className="h-4 w-4" />
                Connect Phone
              </Link>

              <Link
                to="/upload"
                className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#0d0d10] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white shadow-sm"
              >
                <UploadCloud className="h-4 w-4 text-zinc-400" />
                Upload File
              </Link>

              <button
                onClick={() => setShowCreateDevice(true)}
                className="flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black shadow-md transition-colors hover:bg-zinc-200"
              >
                <Plus className="h-4 w-4" />
                Add Device
              </button>
            </div>
          </header>

          {/* Loading */}
          {loading && (
            <div className="flex h-40 items-center justify-center rounded-xl border border-zinc-850 bg-[#070709]">
              <div className="flex items-center gap-2.5 text-xs text-zinc-400">
                <RefreshCw className="h-4 w-4 animate-spin text-zinc-200" />
                Loading HomeMesh...
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-400 animate-fadeIn">
              {error}
            </div>
          )}

          {!loading && !error && (
            <>
              {/* Quick Actions Strip */}
              <div className="mb-6 grid gap-3 sm:grid-cols-3">
                <Link
                  to="/upload"
                  className="glass-card glass-card-hover group rounded-xl p-4 flex items-center justify-between transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/20 bg-sky-500/10 text-sky-400">
                      <Shield className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">Drop &amp; Protect Files</p>
                      <p className="text-[11px] text-zinc-400">Send to all devices or Private Vault</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-zinc-500 group-hover:text-white transition-colors" />
                </Link>

                <Link
                  to="/compute"
                  className="glass-card glass-card-hover group rounded-xl p-4 flex items-center justify-between transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">Smart Mesh Compute</p>
                      <p className="text-[11px] text-zinc-400">Auto-picks fastest healthy device</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-zinc-500 group-hover:text-white transition-colors" />
                </Link>

                <Link
                  to="/join"
                  className="glass-card glass-card-hover group rounded-xl p-4 flex items-center justify-between transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400">
                      <GitBranch className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">Join Phone or Laptop</p>
                      <p className="text-[11px] text-zinc-400">1-tap Android APK or browser node</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-zinc-500 group-hover:text-white transition-colors" />
                </Link>
              </div>

              {/* Summary Cards */}
              <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {summaryCards.map((card) => {
                  const IconComp = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="glass-card glass-card-hover rounded-xl p-4 transition-all duration-200"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          {card.label}
                        </p>
                        <IconComp className={`h-4 w-4 ${card.iconColor}`} />
                      </div>
                      <p className="mt-2 text-xl font-bold tracking-tight text-white">
                        {card.value}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-400">
                        {card.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Network Mesh */}
              {devices.length > 0 && <NetworkMesh devices={devices} />}

              {/* No Devices */}
              {devices.length === 0 && (
                <div className="glass-card rounded-xl border-dashed border-zinc-800 p-12 text-center animate-slideUp">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 border border-zinc-700">
                    <Laptop className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-white">
                    No devices in your HomeMesh yet
                  </h2>
                  <p className="mt-1.5 text-xs text-zinc-400 max-w-sm mx-auto">
                    Add a device and run the HomeMesh Agent to start building your personal cloud.
                  </p>
                  <button
                    onClick={() => setShowCreateDevice(true)}
                    className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 transition-colors shadow-md"
                  >
                    <Plus className="h-4 w-4" />
                    Add Your First Device
                  </button>
                </div>
              )}

              {/* Devices Grid */}
              {devices.length > 0 && (
                <section className="animate-fadeIn">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-semibold tracking-tight text-white">
                        Device Mesh
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Real-time status, health, and capability monitors
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      Auto-refreshing (10s)
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {devices.map((device) => (
                      <DeviceCard key={device.id} device={device} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>

      {showCreateDevice && (
        <CreateDeviceModal
          onClose={() => setShowCreateDevice(false)}
          onDeviceCreated={handleDeviceCreated}
        />
      )}

      {pairingDeviceId && (
        <AddDeviceModal
          deviceId={pairingDeviceId}
          onClose={() => {
            setPairingDeviceId(null);
            loadDevices();
          }}
        />
      )}
    </div>
  );
}