import { useEffect, useState } from "react";
import { api } from "../api/client";
import Sidebar from "../components/Sidebar";
import { useSidebar } from "../context/SidebarContext";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
  Send,
  Download,
  Lock,
  Radio,
  Laptop,
  ShieldCheck,
} from "lucide-react";

type Device = {
  id: string;
  name: string;
  hostname: string | null;
  os: string | null;
  status: string;
};

type Transfer = {
  id: string;
  file_name: string;
  file_size: number;
  target_device_id: string;
  target_device_name: string;
  status: string;
  created_at?: string;
};

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.floor(
    Math.log(bytes) / Math.log(1024)
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(1)} ${
    units[index]
  }`;
}

export default function Upload() {
  const { open } = useSidebar();
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDevice, setSelectedDevice] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [vaultFiles, setVaultFiles] = useState<any[]>([]);
  const [deliveryMode, setDeliveryMode] = useState<"single" | "all" | "vault">("single");

  const [loadingDevices, setLoadingDevices] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [loadingTransfers, setLoadingTransfers] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadDevices() {
    try {
      setLoadingDevices(true);
      setError("");

      const response = await api.get(
        "/api/v1/devices"
      );

      const deviceList: Device[] = response.data;

      setDevices(deviceList);

      const firstOnline = deviceList.find(
        (device) => device.status === "online"
      );

      setSelectedDevice((prev) => {
        if (prev && deviceList.some((d) => d.id === prev)) {
          return prev;
        }
        return firstOnline ? firstOnline.id : "";
      });
    } catch (err) {
      console.error(err);
      setError("Unable to load devices.");
    } finally {
      setLoadingDevices(false);
    }
  }

  async function loadTransfers() {
    try {
      setLoadingTransfers(true);

      const [txRes, vaultRes] = await Promise.all([
        api.get("/api/v1/transfers"),
        api.get("/api/v1/mesh/ghost").catch(() => ({ data: [] })),
      ]);

      setTransfers(txRes.data);
      setVaultFiles(Array.isArray(vaultRes.data) ? vaultRes.data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTransfers(false);
    }
  }

  useEffect(() => {
    loadDevices();
    loadTransfers();

    const interval = window.setInterval(() => {
      loadTransfers();
      loadDevices();
    }, 5000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile =
      event.target.files?.[0] || null;

    setFile(selectedFile);
    setError("");
    setSuccess("");
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files?.[0] || null;
    if (droppedFile) {
      setFile(droppedFile);
      setError("");
      setSuccess("");
    }
  }

  async function handleUpload(
    event: React.FormEvent
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!file) {
      setError("Please select a file.");
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setError("File must be smaller than 100 MB.");
      return;
    }

    try {
      setUploading(true);

      if (deliveryMode === "vault") {
        if (file.size > 10 * 1024 * 1024) {
          setError("Private Vault Mode supports files up to 10 MB.");
          return;
        }
        const vaultForm = new FormData();
        vaultForm.append("file", file);
        vaultForm.append("threshold_k", "2");
        vaultForm.append("total_n", "3");
        const res = await api.post("/api/v1/mesh/ghost/upload", vaultForm, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccess(
          `"${res.data.file_name}" protected safely across ${res.data.total_n} mesh devices.`
        );
      } else if (deliveryMode === "all") {
        const onlineList = devices.filter((d) => d.status === "online");
        if (onlineList.length === 0) {
          setError("No online devices available right now.");
          return;
        }
        await Promise.all(
          onlineList.map((dev) => {
            const fd = new FormData();
            fd.append("device_id", dev.id);
            fd.append("file", file);
            return api.post("/api/v1/transfers", fd, {
              headers: { "Content-Type": "multipart/form-data" },
            });
          })
        );
        setSuccess(
          `"${file.name}" broadcast to all ${onlineList.length} online devices.`
        );
      } else {
        if (!selectedDevice) {
          setError("Please select a target device.");
          return;
        }

        const targetDevice = devices.find(
          (device) => device.id === selectedDevice
        );

        if (!targetDevice) {
          setError("Selected device was not found.");
          return;
        }

        if (targetDevice.status !== "online") {
          setError("The selected device is offline.");
          return;
        }

        const formData = new FormData();
        formData.append("device_id", selectedDevice);
        formData.append("file", file);

        const response = await api.post(
          "/api/v1/transfers",
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );

        setSuccess(
          `"${response.data.file_name}" queued for delivery to ${targetDevice.name}.`
        );
      }

      setFile(null);

      const input = document.getElementById(
        "photo-upload"
      ) as HTMLInputElement | null;

      if (input) {
        input.value = "";
      }

      await loadTransfers();
    } catch (err: any) {
      console.error(err);

      const message =
        err?.response?.data?.detail ||
        "Upload failed.";

      setError(message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDownloadFile(transfer: Transfer) {
    try {
      const res = await api.get(`/api/v1/transfers/${transfer.id}/file`, {
        responseType: "blob",
      });
      const blobUrl = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = transfer.file_name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Failed to download transfer", err);
    }
  }

  async function handleDownloadVault(vf: any) {
    try {
      const res = await api.get(`/api/v1/mesh/ghost/${vf.id}/reconstruct`, {
        responseType: "blob",
      });
      const blobUrl = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = vf.file_name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Unable to restore file right now.");
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case "completed":
        return (
          <span className="flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            Completed
          </span>
        );
      case "transferring":
        return (
          <span className="flex items-center gap-1 rounded-md bg-zinc-800 border border-zinc-700 px-2.5 py-1 text-[11px] font-medium text-zinc-300 animate-pulse">
            <RefreshCw className="h-3 w-3 animate-spin text-zinc-300" />
            Transferring
          </span>
        );
      case "pending":
        return (
          <span className="flex items-center gap-1 rounded-md bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-400">
            <Clock className="h-3 w-3" />
            Pending Agent
          </span>
        );
      case "failed":
        return (
          <span className="flex items-center gap-1 rounded-md bg-red-500/10 border border-red-500/20 px-2.5 py-1 text-[11px] font-medium text-red-400">
            <AlertCircle className="h-3 w-3" />
            Failed
          </span>
        );
      default:
        return (
          <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-[11px] text-zinc-400">
            {status}
          </span>
        );
    }
  }

  return (
    <div className="page-bg flex min-h-screen text-zinc-100">
      <Sidebar />

      <main
        className={`flex-1 p-6 md:p-10 transition-all duration-300 ease-in-out ${
          open ? "md:ml-64" : "md:ml-0 pl-14 md:pl-16"
        }`}
      >
        <div className="relative z-10 mx-auto max-w-4xl animate-fadeIn">
          {/* HEADER */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Direct Delivery</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Transfer File to Device
            </h1>

            <p className="mt-1 text-xs text-zinc-400">
              Directly push files from your browser to a target device agent.
            </p>
          </div>

          {/* UPLOAD CARD */}
          <form
            onSubmit={handleUpload}
            className="mt-8 glass-card rounded-xl p-6 md:p-8"
          >
            {/* FILE DROP ZONE */}
            <div>
              <label
                htmlFor="photo-upload"
                className="text-xs font-medium uppercase tracking-wider text-zinc-400"
              >
                1. Select File
              </label>

              <div
                className={`mt-2.5 rounded-xl border-2 border-dashed p-8 text-center transition-all duration-200 ${
                  dragOver
                    ? "border-zinc-500 bg-zinc-900/50"
                    : "border-white/10 bg-[#070709] hover:border-white/20"
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[#0d0d10] text-zinc-300 border border-white/5">
                  <UploadCloud className="h-5 w-5" />
                </div>

                <p className="text-xs text-zinc-400">
                  Drag & drop your file here, or
                </p>

                <label
                  htmlFor="photo-upload"
                  className="mt-2 inline-block cursor-pointer rounded-lg bg-zinc-850 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 hover:text-white border border-white/10"
                >
                  Browse Files
                </label>

                <input
                  id="photo-upload"
                  type="file"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {file && (
                  <div className="mt-4 inline-flex items-center gap-3 rounded-lg bg-black border border-white/5 px-4 py-2.5 text-left">
                    <FileText className="h-5 w-5 text-zinc-300 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white max-w-xs">
                        {file.name}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {formatBytes(file.size)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* DELIVERY MODE */}
            <div className="mt-6">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                2. Delivery &amp; Protection Mode
              </p>

              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setDeliveryMode("single")}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    deliveryMode === "single"
                      ? "border-white/40 bg-white/10 text-white"
                      : "border-white/10 bg-[#070709] text-zinc-400 hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Laptop className="h-3.5 w-3.5 text-zinc-300" />
                    Single Device
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Send directly to one chosen device.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryMode("all")}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    deliveryMode === "all"
                      ? "border-sky-400/50 bg-sky-500/10 text-white"
                      : "border-white/10 bg-[#070709] text-zinc-400 hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Radio className="h-3.5 w-3.5 text-sky-400" />
                    Send to All Devices
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Instant drop to every online phone &amp; PC.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryMode("vault")}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    deliveryMode === "vault"
                      ? "border-emerald-400/50 bg-emerald-500/10 text-white"
                      : "border-white/10 bg-[#070709] text-zinc-400 hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Lock className="h-3.5 w-3.5 text-emerald-400" />
                    Private Vault
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Splits file across devices; safe even if one is lost.
                  </p>
                </button>
              </div>
            </div>

            {/* DEVICE (for Single Device mode) */}
            {deliveryMode === "single" && (
            <div className="mt-5">
              <label
                htmlFor="target-device"
                className="text-xs font-medium uppercase tracking-wider text-zinc-400"
              >
                3. Target Device
              </label>

              {loadingDevices ? (
                <div className="mt-2 flex h-10 items-center rounded-lg border border-white/5 bg-[#070709] px-3.5 text-xs text-zinc-400">
                  <RefreshCw className="mr-2 h-3.5 w-3.5 animate-spin text-zinc-400" />
                  Loading available devices...
                </div>
              ) : (
                <select
                  id="target-device"
                  value={selectedDevice}
                  onChange={(event) =>
                    setSelectedDevice(
                      event.target.value
                    )
                  }
                  className="mt-2 w-full rounded-lg border border-white/10 bg-[#070709] px-3.5 py-2.5 text-xs text-zinc-100 outline-none transition focus:border-zinc-500"
                >
                  <option value="">
                    Select a device
                  </option>

                  {devices.map((device) => (
                    <option
                      key={device.id}
                      value={device.id}
                      disabled={
                        device.status !== "online"
                      }
                    >
                      {device.name}{" "}
                      {device.status === "online"
                        ? "(Online)"
                        : `(${device.status})`}
                    </option>
                  ))}
                </select>
              )}
            </div>
            )}

            {/* ERROR */}
            {error && (
              <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400 animate-fadeIn">
                {error}
              </div>
            )}

            {/* SUCCESS */}
            {success && (
              <div className="mt-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400 animate-fadeIn">
                {success}
              </div>
            )}

            {/* BUTTON */}
            <button
              type="submit"
              disabled={
                uploading ||
                !file ||
                (deliveryMode === "single" && !selectedDevice)
              }
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black shadow-sm transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {uploading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin text-black" />
                  {deliveryMode === "vault" ? "Securing in Vault..." : "Sending File..."}
                </>
              ) : (
                <>
                  {deliveryMode === "vault" ? <Lock className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                  {deliveryMode === "vault"
                    ? "Protect File in Private Vault"
                    : deliveryMode === "all"
                    ? "Send to All Online Devices"
                    : "Send File to Device Agent"}
                </>
              )}
            </button>

          </form>

          {/* TRANSFERS */}
          <section className="mt-10 animate-fadeIn">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-white">
                  Transfer Activity
                </h2>

                <p className="mt-0.5 text-xs text-zinc-400">
                  Recent files sent across your HomeMesh nodes
                </p>
              </div>

              {loadingTransfers && (
                <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-zinc-400" />
                  Refreshing
                </div>
              )}
            </div>

            <div className="mt-4 glass-card overflow-hidden rounded-xl">
              {transfers.length === 0 ? (
                <div className="p-8 text-center">
                  <FileText className="mx-auto h-8 w-8 text-zinc-600" />
                  <p className="mt-2 text-xs text-zinc-400">
                    No active file transfers found.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-800/80">
                  {transfers.map((transfer) => (
                    <div
                      key={transfer.id}
                      className="flex flex-col gap-3 p-4 transition hover:bg-zinc-900/40 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#070709] border border-zinc-800 text-zinc-300">
                          <FileText className="h-4 w-4 text-zinc-300" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-white">
                            {transfer.file_name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-400">
                            {formatBytes(transfer.file_size)}
                            {" · "}
                            Target: {transfer.target_device_name || "Unknown device"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {getStatusBadge(transfer.status)}
                        <button
                          type="button"
                          onClick={() => handleDownloadFile(transfer)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#09090b] px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800"
                        >
                          <Download className="h-3 w-3" />
                          View / Save
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {vaultFiles.length > 0 && (
            <section className="mt-8 animate-fadeIn">
              <h2 className="text-base font-semibold tracking-tight text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Private Vault Files
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Split across your devices—automatically restored whenever you download.
              </p>
              <div className="mt-3 glass-card overflow-hidden rounded-xl divide-y divide-zinc-800/80">
                {vaultFiles.map((vf) => (
                  <div
                    key={vf.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{vf.file_name}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {formatBytes(vf.file_size)} · Protected across {vf.total_n} devices ({vf.available_shards} ready)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadVault(vf)}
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