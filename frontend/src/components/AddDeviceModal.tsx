import { useState } from "react";
import { api } from "../api/client";
import { X, Key, ShieldCheck, Copy, Check, Download } from "lucide-react";

type Props = {
  deviceId: string;
  onClose: () => void;
};

export default function AddDeviceModal({
  deviceId,
  onClose,
}: Props) {
  const [code, setCode] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyText(key: string, value: string) {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  async function generateCode() {
    setLoading(true);
    setError("");

    try {
      const response = await api.post(
        `/api/v1/devices/${deviceId}/pairing-code`
      );

      setCode(response.data.code);
      setExpiresAt(response.data.expires_at);
    } catch (err: any) {
      console.error(err);

      setError(
        err.response?.data?.detail ||
        "Unable to generate pairing code."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#0d0d10] p-6 text-zinc-100 shadow-2xl animate-fadeIn">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#070709] text-zinc-300 border border-white/5">
              <Key className="h-4 w-4" />
            </div>
            <h2 className="text-lg font-semibold text-white">
              Pair Device
            </h2>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-xs text-zinc-400">
          Generate a pairing code and enter it in your HomeMesh Agent to connect this machine securely.
        </p>

        {!code && (
          <button
            onClick={generateCode}
            disabled={loading}
            className="mt-6 w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-zinc-200 disabled:opacity-50 transition-colors"
          >
            {loading ? "Generating Code..." : "Generate Pairing Code"}
          </button>
        )}

        {code && (
          <div className="mt-6 rounded-lg border border-white/10 bg-[#070709] p-5 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs uppercase tracking-wider text-zinc-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Pairing Code
            </div>

            <p className="mt-3 text-4xl font-extrabold tracking-[0.3em] font-mono text-white">
              {code}
            </p>

            {expiresAt && (
              <p className="mt-3 text-[11px] text-zinc-400">
                Expires: {new Date(expiresAt).toLocaleString()}
              </p>
            )}

            <div className="mt-4 rounded-lg bg-[#050507] p-3 text-left border border-white/5 space-y-2.5">
              <p className="text-[11px] text-zinc-400">
                Enter this code into your HomeMesh Agent CLI, Android APK, or open the phone join link:
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyText("join", `${window.location.origin}/join?code=${code}`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  {copiedKey === "join" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedKey === "join" ? "Copied Join Link" : "Copy Phone Join Link"}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      "apk",
                      `${window.location.origin}/join?code=${code}&download=1`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  {copiedKey === "apk" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Download className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                  {copiedKey === "apk" ? "Copied APK Link" : "Copy APK Auto-Download Link"}
                </button>

                <a
                  href="/downloads/homemesh-node.apk"
                  download="homemesh-node.apk"
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-2.5 py-1.5 text-[11px] font-semibold text-black hover:bg-emerald-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download APK
                </a>
              </div>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 text-xs font-medium text-red-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
