package com.homemesh.node;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.text.InputType;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

public class MainActivity extends Activity {
    private static final int PICK_IMAGE_REQUEST = 2001;

    private EditText urlInput;
    private EditText codeInput;
    private TextView statusBadge;
    private TextView logView;
    private Button pairBtn;
    private Button uploadBtn;
    private Button resetBtn;

    private final BroadcastReceiver logReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String msg = intent.getStringExtra(NodeService.EXTRA_LOG);
            if (msg != null) appendLog(msg);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#09090B"));
        int pad = dp(20);
        root.setPadding(pad, dp(40), pad, pad);

        TextView title = new TextView(this);
        title.setText("HomeMesh Phone Node");
        title.setTextColor(Color.WHITE);
        title.setTextSize(22f);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        root.addView(title);

        statusBadge = new TextView(this);
        statusBadge.setText("Status: Not Paired");
        statusBadge.setTextColor(Color.parseColor("#A1A1AA"));
        statusBadge.setTextSize(13f);
        statusBadge.setPadding(0, dp(6), 0, dp(16));
        root.addView(statusBadge);

        urlInput = makeInput("Server URL (e.g. https://xxxx.trycloudflare.com)", InputType.TYPE_TEXT_VARIATION_URI);
        root.addView(urlInput);

        codeInput = makeInput("6-Digit Pairing Code", InputType.TYPE_CLASS_NUMBER);
        root.addView(codeInput);

        pairBtn = makeButton("Pair & Start Node", "#10B981", "#000000");
        pairBtn.setOnClickListener(v -> handlePairAndStart());
        root.addView(pairBtn);

        uploadBtn = makeButton("Upload Phone Photo to Mesh", "#27272A", "#FFFFFF");
        uploadBtn.setOnClickListener(v -> pickPhoto());
        root.addView(uploadBtn);

        resetBtn = makeButton("Disconnect / Reset Node", "#3F1D1D", "#FCA5A5");
        resetBtn.setOnClickListener(v -> resetNode());
        root.addView(resetBtn);

        TextView logHeader = new TextView(this);
        logHeader.setText("LIVE TELEMETRY & COMPUTE LOG");
        logHeader.setTextColor(Color.parseColor("#71717A"));
        logHeader.setTextSize(11f);
        logHeader.setPadding(0, dp(18), 0, dp(6));
        root.addView(logHeader);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#050507"));
        LinearLayout.LayoutParams scrollLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f);
        scroll.setLayoutParams(scrollLp);

        logView = new TextView(this);
        logView.setTextColor(Color.parseColor("#D4D4D8"));
        logView.setTextSize(12f);
        logView.setTypeface(Typeface.MONOSPACE);
        logView.setPadding(dp(12), dp(12), dp(12), dp(12));
        scroll.addView(logView);
        root.addView(scroll);

        setContentView(root);

        SharedPreferences prefs = getSharedPreferences(NodeService.PREFS_NAME, MODE_PRIVATE);
        urlInput.setText(prefs.getString("server_url", ""));
        String existingId = prefs.getString("device_id", "");
        if (!existingId.isEmpty()) {
            statusBadge.setText("Status: Paired (" + existingId.substring(0, Math.min(8, existingId.length())) + "...)");
            statusBadge.setTextColor(Color.parseColor("#34D399"));
            startNodeService();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        IntentFilter filter = new IntentFilter(NodeService.ACTION_LOG);
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(logReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(logReceiver, filter);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        try {
            unregisterReceiver(logReceiver);
        } catch (Exception ignored) {}
    }

    private void handlePairAndStart() {
        String url = urlInput.getText().toString().trim()
                .replaceAll("/(join|login|register|upload|photos|files|compute)/?$", "")
                .replaceAll("/+$", "");
        urlInput.setText(url);
        String code = codeInput.getText().toString().trim();

        SharedPreferences prefs = getSharedPreferences(NodeService.PREFS_NAME, MODE_PRIVATE);
        if (!prefs.getString("device_id", "").isEmpty() && code.isEmpty()) {
            startNodeService();
            appendLog("Resumed background node service.");
            return;
        }

        if (url.isEmpty() || code.isEmpty()) {
            appendLog("Enter both Server URL and 6-digit Pairing Code.");
            return;
        }

        pairBtn.setEnabled(false);
        appendLog("Pairing with " + url + " ...");

        new Thread(() -> {
            try {
                JSONObject req = new JSONObject();
                req.put("pairing_code", code);
                req.put("hostname", (Build.MANUFACTURER + " " + Build.MODEL).trim());
                req.put("os", "Android " + Build.VERSION.RELEASE);
                req.put("agent_version", "1.0.0-android");

                String resp = HttpHelper.requestJson("POST", url + "/api/v1/devices/pair", null, req.toString());
                JSONObject json = new JSONObject(resp);
                String deviceId = json.getString("device_id");
                String deviceToken = json.getString("device_token");

                prefs.edit()
                        .putString("server_url", url)
                        .putString("device_id", deviceId)
                        .putString("device_token", deviceToken)
                        .putString("synced_photos", "[]")
                        .apply();

                runOnUiThread(() -> {
                    pairBtn.setEnabled(true);
                    statusBadge.setText("Status: Paired (" + deviceId.substring(0, 8) + "...)");
                    statusBadge.setTextColor(Color.parseColor("#34D399"));
                    appendLog("Paired! Device ID: " + deviceId);
                    startNodeService();
                });
            } catch (Exception e) {
                runOnUiThread(() -> {
                    pairBtn.setEnabled(true);
                    appendLog("Pair failed: " + e.getMessage());
                });
            }
        }).start();
    }

    private void startNodeService() {
        Intent serviceIntent = new Intent(this, NodeService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(serviceIntent);
        } else {
            startService(serviceIntent);
        }
    }

    private void resetNode() {
        stopService(new Intent(this, NodeService.class));
        SharedPreferences prefs = getSharedPreferences(NodeService.PREFS_NAME, MODE_PRIVATE);
        String savedUrl = prefs.getString("server_url", "");
        prefs.edit().clear().putString("server_url", savedUrl).apply();
        statusBadge.setText("Status: Not Paired");
        statusBadge.setTextColor(Color.parseColor("#A1A1AA"));
        appendLog("Node disconnected & credentials cleared.");
    }

    private void pickPhoto() {
        SharedPreferences prefs = getSharedPreferences(NodeService.PREFS_NAME, MODE_PRIVATE);
        if (prefs.getString("device_id", "").isEmpty()) {
            appendLog("Pair this phone first before uploading photos.");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
        intent.setType("image/*");
        startActivityForResult(Intent.createChooser(intent, "Select Photo"), PICK_IMAGE_REQUEST);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == PICK_IMAGE_REQUEST && resultCode == RESULT_OK && data != null && data.getData() != null) {
            uploadSelectedUri(data.getData());
        }
    }

    private void uploadSelectedUri(Uri uri) {
        appendLog("Uploading photo to mesh...");
        new Thread(() -> {
            try {
                SharedPreferences prefs = getSharedPreferences(NodeService.PREFS_NAME, MODE_PRIVATE);
                String baseUrl = prefs.getString("server_url", "");
                String deviceId = prefs.getString("device_id", "");
                String deviceToken = prefs.getString("device_token", "");

                String rawName = queryFileName(uri);
                if (rawName == null || rawName.trim().isEmpty()) {
                    rawName = "phone_" + System.currentTimeMillis() + ".jpg";
                }
                if (!rawName.toLowerCase().matches(".*\\.(jpg|jpeg|png|gif|webp|bmp|tiff)$")) {
                    rawName = rawName + ".jpg";
                }

                String mime = getContentResolver().getType(uri);
                if (mime == null || !mime.startsWith("image/")) {
                    mime = "image/jpeg";
                }
                if ("image/jpg".equals(mime)) mime = "image/jpeg";

                byte[] bytes;
                try (InputStream is = getContentResolver().openInputStream(uri)) {
                    bytes = HttpHelper.readBytes(is);
                }

                String virtualPath = "/sdcard/HomeMesh/" + System.currentTimeMillis() + "_" + rawName;
                SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
                iso.setTimeZone(TimeZone.getTimeZone("UTC"));

                JSONObject photoMeta = new JSONObject();
                photoMeta.put("file_name", rawName);
                photoMeta.put("file_path", virtualPath);
                photoMeta.put("file_size", bytes.length);
                photoMeta.put("mime_type", mime);
                photoMeta.put("modified_at", iso.format(new Date()));

                JSONArray synced = new JSONArray(prefs.getString("synced_photos", "[]"));
                synced.put(photoMeta);
                prefs.edit().putString("synced_photos", synced.toString()).apply();

                JSONObject syncBody = new JSONObject();
                syncBody.put("photos", synced);

                HttpHelper.requestJson(
                        "POST",
                        baseUrl + "/api/v1/devices/" + deviceId + "/photos",
                        deviceToken,
                        syncBody.toString()
                );

                HttpHelper.uploadPhoto(
                        baseUrl + "/api/v1/devices/" + deviceId + "/photos/upload",
                        deviceToken,
                        virtualPath,
                        rawName,
                        mime,
                        bytes
                );

                final String finalName = rawName;
                runOnUiThread(() -> appendLog("Photo uploaded: " + finalName));
            } catch (Exception e) {
                runOnUiThread(() -> appendLog("Photo upload failed: " + e.getMessage()));
            }
        }).start();
    }

    private String queryFileName(Uri uri) {
        try (Cursor cursor = getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) return cursor.getString(idx);
            }
        } catch (Exception ignored) {}
        return null;
    }

    private EditText makeInput(String hint, int inputType) {
        EditText et = new EditText(this);
        et.setHint(hint);
        et.setHintTextColor(Color.parseColor("#71717A"));
        et.setTextColor(Color.WHITE);
        et.setBackgroundColor(Color.parseColor("#18181B"));
        et.setInputType(inputType);
        et.setSingleLine(true);
        et.setPadding(dp(12), dp(12), dp(12), dp(12));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.bottomMargin = dp(10);
        et.setLayoutParams(lp);
        return et;
    }

    private Button makeButton(String text, String bgHex, String fgHex) {
        Button btn = new Button(this);
        btn.setText(text);
        btn.setAllCaps(false);
        btn.setTextColor(Color.parseColor(fgHex));
        btn.setBackgroundColor(Color.parseColor(bgHex));
        btn.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.bottomMargin = dp(8);
        btn.setLayoutParams(lp);
        return btn;
    }

    private void appendLog(String line) {
        String ts = new SimpleDateFormat("HH:mm:ss", Locale.US).format(new Date());
        logView.append("[" + ts + "] " + line + "\n");
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
