import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { useSidebar } from "../context/SidebarContext";
import { api } from "../api/client";
import {
  ArrowRightLeft,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  RefreshCw,
  Filter,
  Download,
  Eye,
  X,
  Lock,
} from "lucide-react";

type DeviceOption = {
  id: string;
  name: string;
};

type TransferItem = {
  id: string;
  file_name: string;
  file_size: number;
  mime_type: string | null;
  target_device_id: string;
  target_device_name: string;
  status: "pending" | "transferring" | "completed" | "failed";
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
};

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function Files() {
  const { open } = useSidebar();
  const [devices, setDevices] = useState<DeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [transfers, setTransfers] = useState<TransferItem[]>([]);
  const [vaultFiles, setVaultFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string>("");
  const [previewMime, setPreviewMime] = useState<string>("");

  async function handleViewTransfer(item: TransferItem) {
    try {
      const res = await api.get(`/api/v1/transfers/${item.id}/file`, {
        responseType: "blob",
      });
      const mime = item.mime_type || res.data.type || "application/octet-stream";
      const blobUrl = URL.createObjectURL(res.data);
      if (mime.startsWith("image/") || mime === "application/pdf") {
        setPreviewUrl(blobUrl);
        setPreviewName(item.file_name);
        setPreviewMime(mime);
      } else {
        window.open(blobUrl, "_blank");
      }
    } catch (err) {
      console.error("Failed to open transfer file", err);
    }
  }

  async function handleDownloadTransfer(item: TransferItem) {
    try {
      const res = await api.get(`/api/v1/transfers/${item.id}/file`, {
        responseType: "blob",
      });
      const blobUrl = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = item.file_name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Failed to download transfer file", err);
    }
  }

  useEffect(() => {
    async function loadDevices() {
      try {
        const res = await api.get("/api/v1/devices");
        setDevices(res.data);
      } catch (err) {
        console.error("Failed to load devices", err);
      }
    }
    loadDevices();
  }, []);

  useEffect(() => {
    async function loadTransfers() {
      setLoading(true);
      try {
        const url = selectedDeviceId
          ? `/api/v1/transfers?device_id=${selectedDeviceId}`
          : "/api/v1/transfers";
        const [res, vaultRes] = await Promise.all([
          api.get(url),
          api.get("/api/v1/mesh/ghost").catch(() => ({ data: [] })),
        ]);
        setTransfers(res.data);
        setVaultFiles(Array.isArray(vaultRes.data) ? vaultRes.data : []);
      } catch (err) {
        console.error("Failed to load transfers", err);
      } finally {
        setLoading(false);
      }
    }
    loadTransfers();
    const interval = setInterval(loadTransfers, 5000);
    return () => clearInterval(interval);
  }, [selectedDeviceId]);

  const getStatusBadge = (status: TransferItem["status"]) => {
    switch (status) {
      case "completed":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            Completed
          </span>
        );
      case "transferring":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 border border-zinc-700 px-2.5 py-1 text-[11px] font-medium text-zinc-300 animate-pulse">
            <RefreshCw className="h-3 w-3 animate-spin text-zinc-300" />
            Transferring
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-400">
            <Clock className="h-3 w-3" />
            Pending Agent
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-red-500/10 border border-red-500/20 px-2.5 py-1 text-[11px] font-medium text-red-400">
            <AlertCircle className="h-3 w-3" />
            Failed
          </span>
        );
    }
  };

  return (
    <div className="page-bg flex min-h-screen text-zinc-100">
      <Sidebar />

      <main
        className={`flex-1 p-6 md:p-10 transition-all duration-300 ease-in-out ${
          open ? "md:ml-64" : "md:ml-0 pl-14 md:pl-16"
        }`}
      >
        <div className="mx-auto max-w-7xl animate-fadeIn">
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Transfers</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Device Transfers</h1>
              <p className="mt-1 text-xs text-zinc-400">
                Track and manage files transferred to connected HomeMesh devices.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-zinc-400" />
                <select
                  value={selectedDeviceId}
                  onChange={(e) => setSelectedDeviceId(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-zinc-500"
                >
                  <option value="">All Target Devices</option>
                  {devices.map((device) => (
                    <option key={device.id} value={device.id}>
                      {device.name}
                    </option>
                  ))}
                </select>
              </div>

              <Link
                to="/upload"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 shadow-sm"
              >
                <Plus className="h-4 w-4 text-black" />
                Transfer New File
              </Link>
            </div>
          </div>

          {/* Transfers Table / List */}
          {loading ? (
            <div className="mt-8 flex h-64 items-center justify-center rounded-xl glass-card">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <RefreshCw className="h-4 w-4 animate-spin text-zinc-400" />
                Loading transfer logs...
              </div>
            </div>
          ) : transfers.length === 0 ? (
            <div className="mt-8 rounded-xl glass-card p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#09090b] text-zinc-400 border border-zinc-800">
                <ArrowRightLeft className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">No File Transfers Found</h3>
              <p className="mt-1 text-xs text-zinc-400 max-w-sm mx-auto">
                No files have been sent to devices yet. Click "Transfer New File" to send a file to an agent.
              </p>
              <Link
                to="/upload"
                className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 transition-colors"
              >
                <Plus className="h-4 w-4 text-black" />
                Upload File to Device
              </Link>
            </div>
          ) : (
            <div className="mt-8 overflow-hidden rounded-xl glass-card shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-zinc-300">
                  <thead className="border-b border-zinc-800 bg-[#070709] text-[11px] uppercase tracking-wider text-zinc-400">
                    <tr>
                      <th className="px-5 py-3.5 font-semibold">File Name</th>
                      <th className="px-5 py-3.5 font-semibold">Target Device</th>
                      <th className="px-5 py-3.5 font-semibold">Size</th>
                      <th className="px-5 py-3.5 font-semibold">Status</th>
                      <th className="px-5 py-3.5 font-semibold">Date Created</th>
                      <th className="px-5 py-3.5 font-semibold text-right">File</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {transfers.map((item) => (
                      <tr key={item.id} className="hover:bg-zinc-900/40 transition-colors">
                        <td className="px-5 py-3.5 font-medium text-white">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-7 w-7 items-center justify-center rounded bg-[#070709] text-zinc-300 border border-zinc-800">
                              <FileText className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate max-w-xs text-xs font-semibold text-white">{item.file_name}</p>
                              {item.error_message && (
                                <p className="text-[11px] text-red-400">{item.error_message}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-zinc-300 font-medium">
                          {item.target_device_name}
                        </td>
                        <td className="px-5 py-3.5 text-zinc-400 whitespace-nowrap">
                          {formatBytes(item.file_size)}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          {getStatusBadge(item.status)}
                        </td>
                        <td className="px-5 py-3.5 text-zinc-400 whitespace-nowrap">
                          {new Date(item.created_at).toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleViewTransfer(item)}
                              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#09090b] px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800"
                            >
                              <Eye className="h-3 w-3" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadTransfer(item)}
                              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#09090b] px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800"
                            >
                              <Download className="h-3 w-3" />
                              Save
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {vaultFiles.length > 0 && (
            <section className="mt-10">
              <div className="mb-3 flex items-center gap-2">
                <Lock className="h-4 w-4 text-emerald-400" />
                <h2 className="text-base font-semibold text-white">Private Vault Files</h2>
                <span className="text-xs text-zinc-400">
                  · Safely split across multiple devices
                </span>
              </div>
              <div className="overflow-hidden rounded-xl glass-card divide-y divide-zinc-800/60">
                {vaultFiles.map((vf) => (
                  <div
                    key={vf.id}
                    className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{vf.file_name}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {formatBytes(vf.file_size)} · {vf.available_shards} of {vf.total_n} devices online
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await api.get(`/api/v1/mesh/ghost/${vf.id}/reconstruct`, {
                            responseType: "blob",
                          });
                          const url = URL.createObjectURL(res.data);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = vf.file_name;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          URL.revokeObjectURL(url);
                        } catch (err) {
                          console.error("Vault restore failed", err);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-[11px] font-semibold text-black hover:bg-zinc-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {previewUrl && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
              <div className="relative max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-xl border border-white/10 bg-[#0d0d10] p-4 shadow-2xl">
                <div className="mb-3 flex items-center justify-between gap-4">
                  <p className="truncate text-sm font-semibold text-white">{previewName}</p>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(previewUrl);
                      setPreviewUrl(null);
                    }}
                    className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {previewMime.startsWith("image/") ? (
                  <img
                    src={previewUrl}
                    alt={previewName}
                    className="mx-auto max-h-[75vh] rounded-lg object-contain"
                  />
                ) : (
                  <iframe
                    src={previewUrl}
                    title={previewName}
                    className="h-[75vh] w-full rounded-lg bg-white"
                  />
                )}
              </div>
            </div>
          )}

          {vaultFiles.length > 0 && (
            <section className="mt-10">
              <div className="mb-3 flex items-center gap-2">
                <Lock className="h-4 w-4 text-emerald-400" />
                <h2 className="text-base font-semibold text-white">Private Vault Files</h2>
                <span className="text-xs text-zinc-400">
                  · Safely split across multiple devices
                </span>
              </div>
              <div className="overflow-hidden rounded-xl glass-card divide-y divide-zinc-800/60">
                {vaultFiles.map((vf) => (
                  <div
                    key={vf.id}
                    className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{vf.file_name}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {formatBytes(vf.file_size)} · {vf.available_shards} of {vf.total_n} devices online
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await api.get(`/api/v1/mesh/ghost/${vf.id}/reconstruct`, {
                            responseType: "blob",
                          });
                          const url = URL.createObjectURL(res.data);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = vf.file_name;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          URL.revokeObjectURL(url);
                        } catch (err) {
                          console.error("Vault restore failed", err);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-[11px] font-semibold text-black hover:bg-zinc-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}


