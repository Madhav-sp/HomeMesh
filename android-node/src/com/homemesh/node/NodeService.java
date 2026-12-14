package com.homemesh.node;

import android.app.ActivityManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.StatFs;
import android.os.SystemClock;
import android.provider.MediaStore;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.atomic.AtomicBoolean;

public class NodeService extends Service {
    public static final String PREFS_NAME = "homemesh_node_prefs";
    public static final String ACTION_LOG = "com.homemesh.node.LOG";
    public static final String EXTRA_LOG = "log_line";
    private static final String CHANNEL_ID = "homemesh_node_channel";

    private final AtomicBoolean running = new AtomicBoolean(false);
    private PowerManager.WakeLock wakeLock;
    private Thread heartbeatThread;
    private Thread computeThread;
    private Thread transferThread;
    private double simulatedCpuLoad = 8.0;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "HomeMesh::NodeWakeLock");
            wakeLock.acquire(6 * 60 * 60 * 1000L);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification notification = buildNotification("Connected & polling mesh...");
        startForeground(101, notification);

        if (running.compareAndSet(false, true)) {
            startWorkers();
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running.set(false);
        if (heartbeatThread != null) heartbeatThread.interrupt();
        if (computeThread != null) computeThread.interrupt();
        if (transferThread != null) transferThread.interrupt();
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {}
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void startWorkers() {
        heartbeatThread = new Thread(() -> {
            log("Heartbeat loop started.");
            while (running.get()) {
                try {
                    SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
                    String baseUrl = prefs.getString("server_url", "");
                    String deviceId = prefs.getString("device_id", "");
                    String deviceToken = prefs.getString("device_token", "");

                    if (baseUrl.isEmpty() || deviceId.isEmpty() || deviceToken.isEmpty()) {
                        Thread.sleep(5000);
                        continue;
                    }

                    ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                    ActivityManager.MemoryInfo memInfo = new ActivityManager.MemoryInfo();
                    if (am != null) {
                        am.getMemoryInfo(memInfo);
                    }
                    long memTotal = Math.max(memInfo.totalMem, 1L);
                    long memAvail = Math.max(memInfo.availMem, 0L);
                    long memUsed = Math.max(memTotal - memAvail, 0L);
                    double memPct = Math.round((memUsed * 1000.0 / memTotal)) / 10.0;

                    StatFs statFs = new StatFs(Environment.getDataDirectory().getPath());
                    long diskTotal = Math.max(statFs.getTotalBytes(), 1L);
                    long diskFree = Math.max(statFs.getAvailableBytes(), 0L);
                    long diskUsed = Math.max(diskTotal - diskFree, 0L);
                    double diskPct = Math.round((diskUsed * 1000.0 / diskTotal)) / 10.0;

                    int cores = Runtime.getRuntime().availableProcessors();
                    String model = (Build.MANUFACTURER + " " + Build.MODEL).trim();
                    String osName = "Android " + Build.VERSION.RELEASE;
                    long uptimeSec = SystemClock.elapsedRealtime() / 1000L;

                    JSONObject hb = new JSONObject();
                    hb.put("cpu_percent", simulatedCpuLoad);
                    hb.put("memory_percent", memPct);
                    hb.put("memory_used", memUsed);
                    hb.put("memory_total", memTotal);
                    hb.put("disk_percent", diskPct);
                    hb.put("disk_used", diskUsed);
                    hb.put("disk_total", diskTotal);
                    hb.put("cpu_cores", cores);
                    hb.put("cpu_threads", cores);
                    hb.put("hostname", model);
                    hb.put("platform", osName);
                    hb.put("uptime_seconds", uptimeSec);
                    hb.put("gpu_available", false);

                    Intent batIntent = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                    if (batIntent != null) {
                        int level = batIntent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                        int scale = batIntent.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
                        int status = batIntent.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
                        if (level >= 0 && scale > 0) {
                            double batPct = Math.round((level * 1000.0) / scale) / 10.0;
                            hb.put("battery_percent", batPct);
                        }
                        boolean charging = status == BatteryManager.BATTERY_STATUS_CHARGING
                                || status == BatteryManager.BATTERY_STATUS_FULL;
                        hb.put("is_charging", charging);
                    }

                    HttpHelper.requestJson(
                            "POST",
                            baseUrl + "/api/v1/devices/" + deviceId + "/heartbeat",
                            deviceToken,
                            hb.toString()
                    );

                    JSONObject part = new JSONObject();
                    part.put("mount_point", "/data");
                    part.put("filesystem", "ext4");
                    part.put("total_bytes", diskTotal);
                    part.put("used_bytes", diskUsed);
                    part.put("free_bytes", diskFree);
                    part.put("usage_percent", diskPct);

                    JSONArray arr = new JSONArray();
                    arr.put(part);
                    JSONObject storageReq = new JSONObject();
                    storageReq.put("storage", arr);

                    HttpHelper.requestJson(
                            "POST",
                            baseUrl + "/api/v1/devices/" + deviceId + "/storage",
                            deviceToken,
                            storageReq.toString()
                    );

                    log("Heartbeat OK | RAM " + memPct + "% | Disk " + diskPct + "%");
                } catch (InterruptedException ie) {
                    break;
                } catch (Exception e) {
                    log("Heartbeat err: " + e.getMessage());
                }

                try {
                    Thread.sleep(10000);
                } catch (InterruptedException ie) {
                    break;
                }
            }
        });
        heartbeatThread.start();

        computeThread = new Thread(() -> {
            log("Compute worker started.");
            while (running.get()) {
                try {
                    SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
                    String baseUrl = prefs.getString("server_url", "");
                    String deviceId = prefs.getString("device_id", "");
                    String deviceToken = prefs.getString("device_token", "");

                    if (baseUrl.isEmpty() || deviceId.isEmpty() || deviceToken.isEmpty()) {
                        Thread.sleep(5000);
                        continue;
                    }

                    String resp = HttpHelper.requestJson(
                            "GET",
                            baseUrl + "/api/v1/compute/jobs/pending",
                            deviceToken,
                            null
                    );

                    JSONArray jobs = new JSONArray(resp);
                    for (int i = 0; i < jobs.length(); i++) {
                        JSONObject job = jobs.getJSONObject(i);
                        String jobId = job.getString("id");
                        String jobType = job.getString("job_type");
                        String payloadRaw = job.optString("payload", "{}");

                        log("Claiming job: " + jobType);
                        HttpHelper.requestJson(
                                "POST",
                                baseUrl + "/api/v1/compute/jobs/" + jobId + "/claim",
                                deviceToken,
                                "{}"
                        );

                        simulatedCpuLoad = 45.0;
                        JSONObject completion = executeJob(jobType, payloadRaw);
                        simulatedCpuLoad = 8.0;

                        HttpHelper.requestJson(
                                "POST",
                                baseUrl + "/api/v1/compute/jobs/" + jobId + "/complete",
                                deviceToken,
                                completion.toString()
                        );
                        log("Job done: " + jobType + " (" + completion.optString("status") + ")");
                    }
                } catch (InterruptedException ie) {
                    break;
                } catch (Exception e) {
                    log("Compute err: " + e.getMessage());
                }

                try {
                    Thread.sleep(5000);
                } catch (InterruptedException ie) {
                    break;
                }
            }
        });
        computeThread.start();

        transferThread = new Thread(() -> {
            log("Transfer receiver started.");
            while (running.get()) {
                try {
                    SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
                    String baseUrl = prefs.getString("server_url", "");
                    String deviceId = prefs.getString("device_id", "");
                    String deviceToken = prefs.getString("device_token", "");

                    if (baseUrl.isEmpty() || deviceId.isEmpty() || deviceToken.isEmpty()) {
                        Thread.sleep(5000);
                        continue;
                    }

                    String resp = HttpHelper.requestJson(
                            "GET",
                            baseUrl + "/api/v1/transfers/pending",
                            deviceToken,
                            null
                    );
                    JSONArray transfers = new JSONArray(resp);
                    File baseDir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (baseDir == null) baseDir = getFilesDir();
                    File outDir = new File(baseDir, "HomeMesh");

                    for (int i = 0; i < transfers.length(); i++) {
                        JSONObject t = transfers.getJSONObject(i);
                        String transferId = t.getString("id");
                        String fileName = new File(t.optString("file_name", "file_" + transferId)).getName();
                        String mime = t.optString("mime_type", "application/octet-stream");
                        String downloadUrl = baseUrl + "/api/v1/transfers/" + transferId + "/download";

                        log("Downloading transfer: " + fileName);
                        long bytes;
                        String savedWhere;
                        if (Build.VERSION.SDK_INT >= 29) {
                            boolean isImage = mime.startsWith("image/");
                            Uri collection = isImage
                                    ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                                    : MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                            ContentValues values = new ContentValues();
                            values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                            values.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                            values.put(MediaStore.MediaColumns.RELATIVE_PATH,
                                    isImage ? "Pictures/HomeMesh" : "Download/HomeMesh");
                            Uri itemUri = getContentResolver().insert(collection, values);
                            if (itemUri == null) {
                                throw new RuntimeException("MediaStore insert failed");
                            }
                            try (OutputStream os = getContentResolver().openOutputStream(itemUri)) {
                                if (os == null) throw new RuntimeException("Unable to open MediaStore stream");
                                bytes = HttpHelper.downloadToStream(downloadUrl, deviceToken, os);
                            }
                            savedWhere = isImage ? "Pictures/HomeMesh/" + fileName : "Download/HomeMesh/" + fileName;
                        } else {
                            File destFile = new File(outDir, fileName);
                            bytes = HttpHelper.downloadToFile(downloadUrl, deviceToken, destFile);
                            savedWhere = destFile.getAbsolutePath();
                        }

                        HttpHelper.requestJson(
                                "POST",
                                baseUrl + "/api/v1/transfers/" + transferId + "/complete",
                                deviceToken,
                                "{}"
                        );
                        log("Saved (" + bytes + " B) -> " + savedWhere);
                    }

                    // Pull assigned Ghost Shards locally
                    String shardResp = HttpHelper.requestJson(
                            "GET",
                            baseUrl + "/api/v1/mesh/ghost/shards/pending",
                            deviceToken,
                            null
                    );
                    JSONArray pendingShards = new JSONArray(shardResp);
                    File ghostDir = new File(getFilesDir(), "ghost_shards");
                    for (int i = 0; i < pendingShards.length(); i++) {
                        JSONObject s = pendingShards.getJSONObject(i);
                        String shardId = s.getString("id");
                        int shardIdx = s.getInt("shard_index");
                        File shardFile = new File(ghostDir, shardId + "_s" + shardIdx + ".bin");
                        long sBytes = HttpHelper.downloadToFile(
                                baseUrl + "/api/v1/mesh/ghost/shards/" + shardId + "/download",
                                deviceToken,
                                shardFile
                        );
                        log("Ghost Shard #" + shardIdx + " cached (" + sBytes + " B)");
                    }
                } catch (InterruptedException ie) {
                    break;
                } catch (Exception e) {
                    log("Transfer err: " + e.getMessage());
                }

                try {
                    Thread.sleep(5000);
                } catch (InterruptedException ie) {
                    break;
                }
            }
        });
        transferThread.start();
    }

    private JSONObject executeJob(String jobType, String payloadRaw) {
        JSONObject out = new JSONObject();
        try {
            JSONObject payload = (payloadRaw != null && !payloadRaw.isEmpty() && !"null".equals(payloadRaw))
                    ? new JSONObject(payloadRaw)
                    : new JSONObject();

            if ("ping".equals(jobType)) {
                JSONObject res = new JSONObject();
                res.put("pong", true);
                res.put("device", Build.MODEL);
                res.put("timestamp", System.currentTimeMillis() / 1000.0);
                out.put("status", "completed");
                out.put("result", res);
                out.put("error_message", JSONObject.NULL);
            } else if ("system_info".equals(jobType)) {
                ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
                if (am != null) am.getMemoryInfo(mi);
                JSONObject res = new JSONObject();
                res.put("platform", "Android " + Build.VERSION.RELEASE);
                res.put("node", Build.MANUFACTURER + " " + Build.MODEL);
                res.put("cpu_count_logical", Runtime.getRuntime().availableProcessors());
                res.put("memory_total_gb", Math.round((mi.totalMem / 1073741824.0) * 100.0) / 100.0);
                res.put("memory_available_gb", Math.round((mi.availMem / 1073741824.0) * 100.0) / 100.0);
                out.put("status", "completed");
                out.put("result", res);
                out.put("error_message", JSONObject.NULL);
            } else if ("prime_count".equals(jobType)) {
                int n = Math.min(Math.max(payload.optInt("n", 100000), 2), 5000000);
                long start = System.currentTimeMillis();
                boolean[] composite = new boolean[n + 1];
                for (int p = 2; p * p <= n; p++) {
                    if (!composite[p]) {
                        for (int m = p * p; m <= n; m += p) composite[m] = true;
                    }
                }
                int count = 0;
                for (int i = 2; i <= n; i++) if (!composite[i]) count++;
                long elapsed = System.currentTimeMillis() - start;

                JSONObject res = new JSONObject();
                res.put("n", n);
                res.put("prime_count", count);
                res.put("elapsed_ms", elapsed);
                out.put("status", "completed");
                out.put("result", res);
                out.put("error_message", JSONObject.NULL);
            } else if ("hash_calc".equals(jobType)) {
                String text = payload.optString("text", "HomeMesh Android Compute");
                String algo = payload.optString("algo", "sha256").toLowerCase();
                String jAlgo = "md5".equals(algo) ? "MD5" : ("sha512".equals(algo) ? "SHA-512" : "SHA-256");
                MessageDigest md = MessageDigest.getInstance(jAlgo);
                byte[] digest = md.digest(text.getBytes(StandardCharsets.UTF_8));
                StringBuilder hex = new StringBuilder();
                for (byte b : digest) hex.append(String.format("%02x", b));

                JSONObject res = new JSONObject();
                res.put("algo", algo);
                res.put("input", text.substring(0, Math.min(text.length(), 200)));
                res.put("hash", hex.toString());
                out.put("status", "completed");
                out.put("result", res);
                out.put("error_message", JSONObject.NULL);
            } else {
                out.put("status", "failed");
                out.put("result", JSONObject.NULL);
                out.put("error_message", "Job type '" + jobType + "' is not supported on Android Node.");
            }
        } catch (Exception e) {
            try {
                out.put("status", "failed");
                out.put("result", JSONObject.NULL);
                out.put("error_message", e.getMessage());
            } catch (Exception ignored) {}
        }
        return out;
    }

    private void log(String msg) {
        Intent intent = new Intent(ACTION_LOG);
        intent.setPackage(getPackageName());
        intent.putExtra(EXTRA_LOG, msg);
        sendBroadcast(intent);
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "HomeMesh Node Service",
                    NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private Notification buildNotification(String text) {
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);
        return builder
                .setContentTitle("HomeMesh Node Online")
                .setContentText(text)
                .setSmallIcon(android.R.drawable.stat_sys_upload_done)
                .setOngoing(true)
                .build();
    }
}
