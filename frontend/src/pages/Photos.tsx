import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import { useSidebar } from "../context/SidebarContext";
import { api } from "../api/client";
import {
  Image,
  Download,
  Trash2,
  X,
  Filter,
  HardDrive,
  Calendar,
  RefreshCw,
  Shield,
  ShieldCheck,
  Copy,
} from "lucide-react";

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

type DeviceOption = {
  id: string;
  name: string;
};

type ReplicaInfo = {
  id: string;
  device_id: string;
  device_name: string;
  device_status: string;
  status: string;
};

type PhotoItem = {
  id: string;
  device_id: string;
  device_name: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string | null;
  modified_at: string | null;
  created_at: string;
  uploaded: boolean;
  image_url: string | null;
  protected: boolean;
  replicas: ReplicaInfo[];
};

// ─────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────

function PhotoImage({
  imageUrl,
  fileName,
}: {
  imageUrl: string;
  fileName: string;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let objectUrl: string | null = null;
    const loadImage = async () => {
      try {
        const response = await api.get(imageUrl, { responseType: "blob" });
        objectUrl = URL.createObjectURL(response.data);
        setSrc(objectUrl);
      } catch (error) {
        console.error("Failed to load image:", error);
      } finally {
        setLoading(false);
      }
    };
    loadImage();
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageUrl]);

  if (loading)
    return (
      <div className="flex h-48 w-full items-center justify-center bg-black">
        <RefreshCw className="h-5 w-5 animate-spin text-zinc-500" />
      </div>
    );

  if (!src)
    return (
      <div className="flex h-48 w-full items-center justify-center bg-black text-zinc-600">
        <Image className="h-10 w-10" />
      </div>
    );

  return (
    <img
      src={src}
      alt={fileName}
      className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105"
    />
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// ─────────────────────────────────────────────────────────
// Protect Modal
// ─────────────────────────────────────────────────────────

function ProtectModal({
  photo,
  devices,
  onClose,
  onProtected,
}: {
  photo: PhotoItem;
  devices: DeviceOption[];
  onClose: () => void;
  onProtected: () => void;
}) {
  const eligibleDevices = devices.filter((d) => d.id !== photo.device_id);
  const [selectedDeviceId, setSelectedDeviceId] = useState(
    eligibleDevices[0]?.id || ""
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleProtect() {
    if (!selectedDeviceId) {
      setError("Please select a replica device.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.post(`/api/v1/photos/${photo.id}/protect`, {
        replica_device_id: selectedDeviceId,
      });
      onProtected();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to protect photo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#0d0d10] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <Shield className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Protect Photo</h3>
            <p className="text-[11px] text-zinc-400">Create a replica on another device</p>
          </div>
          <button
            onClick={onClose}
            className="ml-auto rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 rounded-lg bg-[#070709] border border-zinc-800 p-3 text-xs">
          <p className="text-zinc-200 font-medium truncate">{photo.file_name}</p>
          <div className="mt-1 flex items-center gap-3 text-zinc-400">
            <span className="flex items-center gap-1">
              <HardDrive className="h-3 w-3 text-zinc-300" />
              Primary: {photo.device_name}
            </span>
            <span>{formatBytes(photo.file_size)}</span>
          </div>
        </div>

        {eligibleDevices.length === 0 ? (
          <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-400">
            No other devices available for replication.
            Add another device to enable photo protection.
          </div>
        ) : (
          <>
            <div className="mb-4">
              <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                Replica Device
              </label>
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#070709] px-3.5 py-2 text-xs text-zinc-100 outline-none focus:border-zinc-500"
              >
                {eligibleDevices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p className="mb-3 rounded-lg bg-red-500/10 border border-red-500/20 p-2.5 text-xs text-red-400">
                {error}
              </p>
            )}

            <div className="flex gap-2">
              <button
                onClick={handleProtect}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50 transition-colors"
              >
                {loading ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-black" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {loading ? "Creating replica…" : "Create Replica"}
              </button>
              <button
                onClick={onClose}
                className="rounded-lg border border-zinc-800 bg-[#070709] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────

export default function Photos() {
  const { open } = useSidebar();
  const [devices, setDevices] = useState<DeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoItem | null>(null);
  const [protectPhoto, setProtectPhoto] = useState<PhotoItem | null>(null);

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

  async function loadPhotos() {
    setLoading(true);
    try {
      const url = selectedDeviceId
        ? `/api/v1/photos?device_id=${selectedDeviceId}`
        : "/api/v1/photos";
      const res = await api.get(url);
      setPhotos(res.data);
    } catch (err) {
      console.error("Failed to load photos", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPhotos();
  }, [selectedDeviceId]);

  async function handleDownload(photo: PhotoItem, event: React.MouseEvent) {
    event.stopPropagation();
    try {
      const response = await api.get(`/api/v1/photos/${photo.id}/download`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", photo.file_name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download failed", err);
      alert("Failed to download photo file.");
    }
  }

  async function handleDelete(photoId: string, event: React.MouseEvent) {
    event.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this photo record?")) return;
    try {
      await api.delete(`/api/v1/photos/${photoId}`);
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      if (selectedPhoto?.id === photoId) setSelectedPhoto(null);
    } catch (err) {
      console.error("Delete failed", err);
      alert("Failed to delete photo.");
    }
  }

  const protectedCount = photos.filter((p) => p.protected).length;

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
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Photos</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Photo Gallery</h1>
              <p className="mt-1 text-xs text-zinc-400">
                Photos collected from your HomeMesh devices. {protectedCount > 0 && (
                  <span className="text-emerald-400 font-medium">{protectedCount} protected</span>
                )}
              </p>
            </div>

            {/* Filter */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-zinc-400" />
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-zinc-500"
              >
                <option value="">All Devices</option>
                {devices.map((device) => (
                  <option key={device.id} value={device.id}>
                    {device.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Grid */}
          {loading ? (
            <div className="flex h-64 items-center justify-center rounded-xl glass-card">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <RefreshCw className="h-4 w-4 animate-spin text-zinc-400" />
                Loading photos...
              </div>
            </div>
          ) : photos.length === 0 ? (
            <div className="rounded-xl glass-card p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#09090b] text-zinc-400 border border-zinc-800">
                <Image className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">No Photos Found</h3>
              <p className="mt-1 text-xs text-zinc-400 max-w-sm mx-auto">
                {selectedDeviceId
                  ? "No photos found on the selected device."
                  : "No photos scanned yet from any connected HomeMesh agent."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  onClick={() => {
                    if (photo.uploaded && photo.image_url) setSelectedPhoto(photo);
                  }}
                  className="group relative flex flex-col overflow-hidden rounded-xl glass-card glass-card-hover"
                >
                  {/* Image */}
                  <div className="relative overflow-hidden cursor-pointer">
                    {photo.uploaded && photo.image_url ? (
                      <PhotoImage imageUrl={photo.image_url} fileName={photo.file_name} />
                    ) : (
                      <div className="flex h-48 w-full flex-col items-center justify-center bg-black text-zinc-600">
                        <Image className="h-8 w-8 opacity-40" />
                        <span className="mt-2 text-[11px]">Pending upload</span>
                      </div>
                    )}

                    {/* Device badge */}
                    <span className="absolute top-2 left-2 flex items-center gap-1 rounded bg-black/80 px-2 py-0.5 text-[10px] font-medium text-zinc-300 backdrop-blur-sm border border-white/10">
                      <HardDrive className="h-3 w-3 text-zinc-400" />
                      {photo.device_name}
                    </span>

                    {/* Protected badge */}
                    {photo.protected && (
                      <span className="absolute top-2 right-2 flex items-center gap-1 rounded bg-black/80 px-2 py-0.5 text-[10px] font-medium text-emerald-400 backdrop-blur-sm border border-emerald-500/30">
                        <ShieldCheck className="h-3 w-3" />
                        {photo.replicas.length} replica{photo.replicas.length !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex flex-1 flex-col p-3.5">
                    <p
                      className="truncate text-xs font-semibold text-white group-hover:text-zinc-200 transition-colors"
                      title={photo.file_name}
                    >
                      {photo.file_name}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-400">
                      <span>{formatBytes(photo.file_size)}</span>
                      {photo.modified_at && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-zinc-500" />
                          {new Date(photo.modified_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {/* Replica devices */}
                    {photo.replicas.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {photo.replicas.map((r) => (
                          <span
                            key={r.id}
                            className="inline-flex items-center gap-1 rounded-md bg-zinc-900 border border-white/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400"
                          >
                            <ShieldCheck className="h-2.5 w-2.5" />
                            {r.device_name}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-white/5 pt-2.5">
                      {photo.uploaded ? (
                        <button
                          onClick={(e) => handleDownload(photo, e)}
                          className="flex items-center gap-1 rounded-md border border-white/10 bg-[#070709] px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </button>
                      ) : (
                        <span className="text-[11px] text-zinc-500">Scanning...</span>
                      )}

                      <div className="flex items-center gap-1">
                        {/* Protect button */}
                        {photo.uploaded && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setProtectPhoto(photo);
                            }}
                            title={photo.protected ? "Manage replicas" : "Protect photo"}
                            className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                              photo.protected
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                                : "border-white/10 bg-[#070709] text-zinc-400 hover:bg-zinc-800 hover:text-white"
                            }`}
                          >
                            <Shield className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {/* Delete */}
                        <button
                          onClick={(e) => handleDelete(photo.id, e)}
                          className="rounded-md border border-red-500/20 bg-red-500/10 p-1 text-[11px] text-red-400 transition-colors hover:bg-red-500/20"
                          title="Delete photo record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Fullscreen Photo Modal */}
      {selectedPhoto && selectedPhoto.image_url && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-6 backdrop-blur-sm"
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setSelectedPhoto(null)}
            className="absolute right-6 top-6 z-10 rounded-lg bg-zinc-900 border border-zinc-800 p-2 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            <X className="h-6 w-6" />
          </button>

          <div
            className="relative flex max-h-[90vh] max-w-[90vw] flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <PhotoImage imageUrl={selectedPhoto.image_url} fileName={selectedPhoto.file_name} />

            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-zinc-300 bg-[#09090b]/90 border border-zinc-800 px-4 py-2 rounded-lg">
              <span className="font-semibold text-white">{selectedPhoto.file_name}</span>
              <span>·</span>
              <span className="flex items-center gap-1">
                <HardDrive className="h-3 w-3 text-zinc-400" />
                {selectedPhoto.device_name}
              </span>
              <span>·</span>
              <span>{formatBytes(selectedPhoto.file_size)}</span>
              {selectedPhoto.protected && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-1 text-emerald-400">
                    <ShieldCheck className="h-3 w-3" />
                    Protected ({selectedPhoto.replicas.length} replica{selectedPhoto.replicas.length !== 1 ? "s" : ""})
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Protect Modal */}
      {protectPhoto && (
        <ProtectModal
          photo={protectPhoto}
          devices={devices}
          onClose={() => setProtectPhoto(null)}
          onProtected={loadPhotos}
        />
      )}
    </div>
  );
}

