import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  Smartphone,
  Download,
  Copy,
  Check,
  Wifi,
  Camera,
  Cpu,
  Power,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";

const STORAGE_KEYS = {
  deviceId: "homemesh_web_node_id",
  deviceToken: "homemesh_web_node_token",
  photos: "homemesh_web_node_photos",
};

type ReceivedTransfer = {
  id: string;
  file_name: string;
  file_size: number;
  url: string;
};

type SyncedPhoto = {
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  modified_at: string;
};

async function shaHex(algo: "SHA-256" | "SHA-512", text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest(algo, data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function runPrimeSieve(nRaw: number) {
  const n = Math.min(Math.max(Math.floor(nRaw || 100000), 2), 2000000);
  const start = performance.now();
  const sieve = new Uint8Array(n + 1).fill(1);
  sieve[0] = 0;
  sieve[1] = 0;
  for (let p = 2; p * p <= n; p++) {
    if (sieve[p]) {
      for (let m = p * p; m <= n; m += p) sieve[m] = 0;
    }
  }
  let count = 0;
  for (let i = 2; i <= n; i++) if (sieve[i]) count++;
  return {
    n,
    prime_count: count,
    elapsed_ms: Math.round((performance.now() - start) * 100) / 100,
  };
}

export default function JoinNode() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get("code") || "";
  const autoDownload = searchParams.get("download") === "1";

  const [pairingCode, setPairingCode] = useState(initialCode);
  const [deviceId, setDeviceId] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.deviceId) || ""
  );
  const [deviceToken, setDeviceToken] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.deviceToken) || ""
  );
  const [pairing, setPairing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [error, setError] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [receivedFiles, setReceivedFiles] = useState<ReceivedTransfer[]>([]);

  const cpuLoadRef = useRef<number>(6.5);
  const startedAtRef = useRef<number>(Date.now());
  const wakeLockRef = useRef<any>(null);

  const serverOrigin = window.location.origin;
  const apkUrl = "/downloads/homemesh-node.apk";

  function addLog(line: string) {
    const ts = new Date().toLocaleTimeString();
    setLogs((prev) => [`[${ts}] ${line}`, ...prev].slice(0, 80));
  }

  useEffect(() => {
    if (autoDownload) {
      const a = document.createElement("a");
      a.href = apkUrl;
      a.download = "homemesh-node.apk";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      addLog("Triggered homemesh-node.apk download.");
    }
  }, [autoDownload]);

  useEffect(() => {
    if (!deviceId || !deviceToken) return;

    let cancelled = false;

    async function requestWakeLock() {
      try {
        if ("wakeLock" in navigator) {
          wakeLockRef.current = await (navigator as any).wakeLock.request("screen");
          addLog("Screen wake lock active.");
        }
      } catch {
        // Best-effort only
      }
    }
    requestWakeLock();

    async function sendHeartbeat() {
      try {
        const cores = navigator.hardwareConcurrency || 4;
        const memGb = (navigator as any).deviceMemory || 4;
        const memTotal = Math.round(memGb * 1024 * 1024 * 1024);
        const memUsed = Math.round(memTotal * 0.42);

        let diskTotal = 64 * 1024 * 1024 * 1024;
        let diskUsed = 18 * 1024 * 1024 * 1024;
        if (navigator.storage?.estimate) {
          const est = await navigator.storage.estimate();
          if (est.quota && est.quota > 0) {
            diskTotal = Math.round(est.quota);
            diskUsed = Math.round(est.usage || 0);
          }
        }
        const diskPercent = Math.round((diskUsed / Math.max(diskTotal, 1)) * 1000) / 10;

        let batteryPercent: number | null = null;
        let isCharging: boolean | null = null;
        try {
          if ((navigator as any).getBattery) {
            const bat = await (navigator as any).getBattery();
            batteryPercent = Math.round(bat.level * 1000) / 10;
            isCharging = Boolean(bat.charging);
          }
        } catch {
          // Best-effort battery API
        }

        await axios.post(
          `/api/v1/devices/${deviceId}/heartbeat`,
          {
            cpu_percent: cpuLoadRef.current,
            memory_percent: 42.0,
            memory_used: memUsed,
            memory_total: memTotal,
            disk_percent: diskPercent,
            disk_used: diskUsed,
            disk_total: diskTotal,
            cpu_cores: cores,
            cpu_threads: cores,
            hostname: navigator.userAgent.includes("Android")
              ? "Android Web Node"
              : "Browser Node",
            platform: navigator.platform || "Web",
            uptime_seconds: Math.floor((Date.now() - startedAtRef.current) / 1000),
            gpu_available: false,
            battery_percent: batteryPercent,
            is_charging: isCharging,
          },
          { headers: { Authorization: `Bearer ${deviceToken}` } }
        );

        await axios.post(
          `/api/v1/devices/${deviceId}/storage`,
          {
            storage: [
              {
                mount_point: "/browser-sandbox",
                filesystem: "web-opfs",
                total_bytes: diskTotal,
                used_bytes: diskUsed,
                free_bytes: Math.max(diskTotal - diskUsed, 0),
                usage_percent: diskPercent,
              },
            ],
          },
          { headers: { Authorization: `Bearer ${deviceToken}` } }
        );

        if (!cancelled) {
          addLog(`Heartbeat OK | ${cores} cores | ${memGb} GB RAM`);
        }
      } catch (err: any) {
        if (!cancelled) {
          addLog(`Heartbeat error: ${err?.response?.data?.detail || err.message}`);
        }
      }
    }

    async function pollCompute() {
      try {
        const res = await axios.get("/api/v1/compute/jobs/pending", {
          headers: { Authorization: `Bearer ${deviceToken}` },
        });
        const jobs = Array.isArray(res.data) ? res.data : [];
        for (const job of jobs) {
          if (cancelled) break;
          addLog(`Claiming job: ${job.job_type}`);
          await axios.post(
            `/api/v1/compute/jobs/${job.id}/claim`,
            {},
            { headers: { Authorization: `Bearer ${deviceToken}` } }
          );

          cpuLoadRef.current = 48.0;
          let status = "completed";
          let result: any = null;
          let error_message: string | null = null;

          try {
            const payload = job.payload
              ? typeof job.payload === "string"
                ? JSON.parse(job.payload)
                : job.payload
              : {};

            if (job.job_type === "ping") {
              result = { pong: true, node: "Browser Web Node", timestamp: Date.now() / 1000 };
            } else if (job.job_type === "system_info") {
              result = {
                platform: navigator.platform || "Web",
                user_agent: navigator.userAgent,
                cpu_count_logical: navigator.hardwareConcurrency || 4,
                device_memory_gb: (navigator as any).deviceMemory || null,
              };
            } else if (job.job_type === "prime_count") {
              result = runPrimeSieve(Number(payload.n || 100000));
            } else if (job.job_type === "hash_calc") {
              const text = String(payload.text || "HomeMesh Web Compute");
              const algo = String(payload.algo || "sha256").toLowerCase();
              if (algo === "sha512") {
                result = { algo, input: text.slice(0, 200), hash: await shaHex("SHA-512", text) };
              } else if (algo === "sha256") {
                result = { algo, input: text.slice(0, 200), hash: await shaHex("SHA-256", text) };
              } else {
                status = "failed";
                error_message = `Algorithm ${algo} is not supported in browser WebCrypto.`;
              }
            } else {
              status = "failed";
              error_message = `Job type '${job.job_type}' requires Python or Android agent.`;
            }
          } catch (execErr: any) {
            status = "failed";
            error_message = execErr?.message || "Execution error";
          }

          cpuLoadRef.current = 6.5;
          await axios.post(
            `/api/v1/compute/jobs/${job.id}/complete`,
            { status, result, error_message },
            { headers: { Authorization: `Bearer ${deviceToken}` } }
          );
          addLog(`Job finished: ${job.job_type} (${status})`);
        }
      } catch (err: any) {
        if (!cancelled) {
          addLog(`Compute poll error: ${err?.response?.data?.detail || err.message}`);
        }
      }
    }

    async function pollTransfers() {
      try {
        const res = await axios.get("/api/v1/transfers/pending", {
          headers: { Authorization: `Bearer ${deviceToken}` },
        });
        const pending = Array.isArray(res.data) ? res.data : [];
        for (const transfer of pending) {
          if (cancelled) break;
          addLog(`Receiving transfer: ${transfer.file_name}`);
          const fileRes = await axios.get(`/api/v1/transfers/${transfer.id}/download`, {
            headers: { Authorization: `Bearer ${deviceToken}` },
            responseType: "blob",
          });
          const blobUrl = URL.createObjectURL(fileRes.data);
          await axios.post(
            `/api/v1/transfers/${transfer.id}/complete`,
            {},
            { headers: { Authorization: `Bearer ${deviceToken}` } }
          );
          if (!cancelled) {
            setReceivedFiles((prev) => [
              {
                id: transfer.id,
                file_name: transfer.file_name,
                file_size: transfer.file_size,
                url: blobUrl,
              },
              ...prev.filter((item) => item.id !== transfer.id),
            ]);
          }
          addLog(`Transfer completed: ${transfer.file_name}`);
        }

        const shardRes = await axios.get("/api/v1/mesh/ghost/shards/pending", {
          headers: { Authorization: `Bearer ${deviceToken}` },
        });
        const pendingShards = Array.isArray(shardRes.data) ? shardRes.data : [];
        for (const shard of pendingShards) {
          if (cancelled) break;
          await axios.get(`/api/v1/mesh/ghost/shards/${shard.id}/download`, {
            headers: { Authorization: `Bearer ${deviceToken}` },
            responseType: "arraybuffer",
          });
          addLog(`Ghost Shard #${shard.shard_index} synced (${shard.shard_size} B)`);
        }
      } catch (err: any) {
        if (!cancelled) {
          addLog(`Transfer poll error: ${err?.response?.data?.detail || err.message}`);
        }
      }
    }

    sendHeartbeat();
    pollTransfers();
    const hbTimer = setInterval(sendHeartbeat, 10000);
    const computeTimer = setInterval(pollCompute, 5000);
    const transferTimer = setInterval(pollTransfers, 5000);

    return () => {
      cancelled = true;
      clearInterval(hbTimer);
      clearInterval(computeTimer);
      clearInterval(transferTimer);
      if (wakeLockRef.current?.release) {
        wakeLockRef.current.release().catch(() => {});
      }
    };
  }, [deviceId, deviceToken]);

  async function handlePair(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!pairingCode.trim()) {
      setError("Enter the 6-digit pairing code from the dashboard.");
      return;
    }

    setPairing(true);
    try {
      const isAndroid = /Android/i.test(navigator.userAgent);
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      const osLabel = isAndroid ? "Android Web" : isIOS ? "iOS Web" : navigator.platform || "Browser";

      const res = await axios.post("/api/v1/devices/pair", {
        pairing_code: pairingCode.trim(),
        hostname: isAndroid ? "Phone Browser Node" : isIOS ? "iPhone Node" : "Browser Node",
        os: osLabel,
        agent_version: "1.0.0-web",
      });

      const id = res.data.device_id;
      const token = res.data.device_token;
      localStorage.setItem(STORAGE_KEYS.deviceId, id);
      localStorage.setItem(STORAGE_KEYS.deviceToken, token);
      localStorage.setItem(STORAGE_KEYS.photos, "[]");
      setDeviceId(id);
      setDeviceToken(token);
      addLog(`Paired device ${id}`);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Pairing failed. Check code and try again.");
    } finally {
      setPairing(false);
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0 || !deviceId || !deviceToken) return;

    setUploading(true);
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEYS.photos) || "[]";
      const existing: SyncedPhoto[] = JSON.parse(existingRaw);

      for (const file of Array.from(files)) {
        const cleanName = file.name || `photo_${Date.now()}.jpg`;
        const virtualPath = `/browser/photos/${Date.now()}_${cleanName}`;
        const mimeType = file.type === "image/jpg" ? "image/jpeg" : file.type || "image/jpeg";

        const meta: SyncedPhoto = {
          file_name: cleanName,
          file_path: virtualPath,
          file_size: file.size,
          mime_type: mimeType,
          modified_at: new Date().toISOString(),
        };
        existing.push(meta);

        await axios.post(
          `/api/v1/devices/${deviceId}/photos`,
          { photos: existing },
          { headers: { Authorization: `Bearer ${deviceToken}` } }
        );

        const form = new FormData();
        form.append("file_path", virtualPath);
        form.append("file", file);

        await axios.post(`/api/v1/devices/${deviceId}/photos/upload`, form, {
          headers: {
            Authorization: `Bearer ${deviceToken}`,
            "Content-Type": "multipart/form-data",
          },
        });
        addLog(`Uploaded photo: ${cleanName}`);
      }

      localStorage.setItem(STORAGE_KEYS.photos, JSON.stringify(existing));
    } catch (err: any) {
      addLog(`Photo upload failed: ${err?.response?.data?.detail || err.message}`);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function disconnectNode() {
    localStorage.removeItem(STORAGE_KEYS.deviceId);
    localStorage.removeItem(STORAGE_KEYS.deviceToken);
    localStorage.removeItem(STORAGE_KEYS.photos);
    setDeviceId("");
    setDeviceToken("");
    addLog("Disconnected node from this browser.");
  }

  function copyOrigin() {
    navigator.clipboard?.writeText(serverOrigin);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Join HomeMesh</h1>
              <p className="text-xs text-zinc-400">
                Connect your phone via APK or instant browser node
              </p>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard
          </Link>
        </div>

        {/* Android APK Download Card */}
        <div className="rounded-xl border border-white/10 bg-[#0d0d10] p-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Download className="h-4 w-4 text-emerald-400" />
                Android Phone APK (Background Node)
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Install on Android to keep telemetry, compute, and photo uploads running in background.
              </p>
            </div>

            <a
              href={apkUrl}
              download="homemesh-node.apk"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-black hover:bg-emerald-400 transition-colors"
            >
              <Download className="h-4 w-4" />
              Download APK
            </a>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-[#070709] px-3 py-2">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Server URL for APK
              </p>
              <p className="truncate font-mono text-xs text-zinc-200">{serverOrigin}</p>
            </div>
            <button
              onClick={copyOrigin}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 hover:text-white"
            >
              {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedUrl ? "Copied" : "Copy"}
            </button>
          </div>
        </div>

        {/* Instant Browser Node Card */}
        <div className="rounded-xl border border-white/10 bg-[#0d0d10] p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Wifi className="h-4 w-4 text-sky-400" />
              Instant Browser Node (Zero Install)
            </h2>
            {deviceId && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                Online
              </span>
            )}
          </div>

          {!deviceId ? (
            <form onSubmit={handlePair} className="mt-4 space-y-3">
              <p className="text-xs text-zinc-400">
                Enter the 6-digit pairing code generated on your Dashboard to run this device directly from the browser.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pairingCode}
                  onChange={(e) => setPairingCode(e.target.value)}
                  placeholder="Enter 6-digit pairing code"
                  className="flex-1 rounded-lg border border-white/10 bg-[#070709] px-3.5 py-2.5 font-mono text-sm tracking-widest text-white placeholder-zinc-500 focus:border-emerald-500/50 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={pairing}
                  className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
                >
                  {pairing ? "Pairing..." : "Pair & Join"}
                </button>
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
            </form>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg border border-white/5 bg-[#070709] p-3 text-xs text-zinc-300">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Device ID</span>
                  <span className="font-mono text-zinc-200">{deviceId}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-zinc-400 flex items-center gap-1">
                    <Cpu className="h-3.5 w-3.5" /> Compute Worker
                  </span>
                  <span className="text-emerald-400">Active (ping, system_info, prime_count, hash_calc)</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200">
                  <Camera className="h-4 w-4" />
                  {uploading ? "Uploading..." : "Snap / Upload Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    capture="environment"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>

                <button
                  onClick={disconnectNode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20"
                >
                  <Power className="h-3.5 w-3.5" />
                  Disconnect
                </button>
              </div>

              {receivedFiles.length > 0 && (
                <div className="rounded-lg border border-white/5 bg-[#070709] p-3 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Received Files ({receivedFiles.length})
                  </p>
                  <div className="space-y-1.5">
                    {receivedFiles.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-md border border-white/5 bg-[#0a0a0e] px-2.5 py-1.5 text-xs"
                      >
                        <span className="truncate text-zinc-200">{item.file_name}</span>
                        <a
                          href={item.url}
                          download={item.file_name}
                          className="shrink-0 rounded bg-white px-2.5 py-1 text-[11px] font-semibold text-black hover:bg-zinc-200"
                        >
                          Save
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {logs.length > 0 && (
            <div className="mt-4 rounded-lg border border-white/5 bg-[#050507] p-3 font-mono text-[11px] text-zinc-300 max-h-52 overflow-y-auto space-y-1">
              {logs.map((l, idx) => (
                <div key={idx}>{l}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
