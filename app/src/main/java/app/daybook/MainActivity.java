package app.daybook;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.AtomicFile;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.inputmethod.InputMethodManager;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.Charset;
import java.security.SecureRandom;
import java.text.SimpleDateFormat;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.*;

public class MainActivity extends Activity {
  static final Charset UTF8 = Charset.forName("UTF-8");
  static final String MEDIA = "[0-9]{8}-[0-9]{6}-[a-f0-9]{24}[.](jpg|png|gif|webp|mp4|webm|mov)";
  static final int PICK = 1, SAVE = 2, OPEN = 3;
  WebView web;
  File data, media, staging, restoreZip;
  final ExecutorService worker = Executors.newSingleThreadExecutor();
  int waitingId = -1;
  JSONObject waitingArgs;

  @Override
  protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    File root = new File(getFilesDir(), "daybook");
    File ui = new File(root, "app/daybook");
    data = new File(root, "data/db");
    media = new File(root, "data/media");
    staging = new File(getCacheDir(), "staging");
    restoreZip = new File(getCacheDir(), "restore.zip");
    try {
      data.mkdirs();
      media.mkdirs();
      staging.mkdirs();
      File[] old = staging.listFiles();
      if (old != null) for (File f : old) f.delete();
      // Same folder layout as the PC app, so the interface runs unchanged.
      copyAssets("daybook", ui);
    } catch (IOException e) {
      throw new RuntimeException(e);
    }
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setAllowFileAccess(true);
    s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    web.setBackgroundColor(0xfffcf9f2);
    web.setWebChromeClient(new WebChromeClient());
    web.setWebViewClient(new WebViewClient() {
      @Override
      public boolean shouldOverrideUrlLoading(WebView view, String url) {
        return true; // the diary never navigates anywhere else
      }
    });
    web.addJavascriptInterface(new Bridge(), "Native");
    setContentView(web);
    web.loadUrl(Uri.fromFile(new File(ui, "index.html")).toString());
  }

  void copyAssets(String from, File to) throws IOException {
    String[] children = getAssets().list(from);
    if (children.length > 0) {
      to.mkdirs();
      for (String c : children) copyAssets(from + "/" + c, new File(to, c));
    } else {
      try (InputStream in = getAssets().open(from); OutputStream out = new FileOutputStream(to)) {
        copy(in, out);
      }
    }
  }

  static void copy(InputStream in, OutputStream out) throws IOException {
    byte[] b = new byte[65536];
    for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
  }

  @Override
  public void onBackPressed() {
    web.evaluateJavascript("window.mobileBack?mobileBack():false", new ValueCallback<String>() {
      public void onReceiveValue(String handled) {
        if (!"true".equals(handled)) moveTaskToBack(true);
      }
    });
  }

  @Override
  protected void onPause() {
    web.evaluateJavascript("if(typeof flush==='function')flush().catch(report)", null);
    super.onPause();
  }

  void done(final int id, final String error, final Object value) {
    final String v = value == null ? "null" : value instanceof String ? JSONObject.quote((String) value) : value.toString();
    final String js = "nativeDone(" + id + "," + (error == null ? "null" : JSONObject.quote(error)) + "," + v + ")";
    runOnUiThread(new Runnable() {
      public void run() {
        web.evaluateJavascript(js, null);
      }
    });
  }

  static String safe(String key) {
    if (!key.matches("[a-z0-9-]+")) throw new IllegalArgumentException("Bad key");
    return key;
  }

  class Bridge {
    @JavascriptInterface
    public String version() {
      try {
        return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
      } catch (Exception e) {
        return "";
      }
    }

    @JavascriptInterface
    public void hideKeyboard() {
      runOnUiThread(new Runnable() {
        public void run() {
          InputMethodManager keyboard = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
          keyboard.hideSoftInputFromWindow(web.getWindowToken(), 0);
        }
      });
    }

    @JavascriptInterface
    public String get(String key) {
      try {
        return new String(new AtomicFile(new File(data, safe(key))).readFully(), UTF8);
      } catch (FileNotFoundException e) {
        return null;
      } catch (IOException e) {
        throw new RuntimeException(e);
      }
    }

    @JavascriptInterface
    public String put(String key, String value) {
      AtomicFile f = new AtomicFile(new File(data, safe(key)));
      FileOutputStream out = null;
      try {
        out = f.startWrite();
        out.write(value.getBytes(UTF8));
        f.finishWrite(out);
        return "";
      } catch (IOException e) {
        if (out != null) f.failWrite(out);
        return "Could not save. Check the free space on your phone.";
      }
    }

    @JavascriptInterface
    public String keys() {
      JSONArray a = new JSONArray();
      String[] names = data.list();
      if (names != null) for (String n : names) if (n.matches("[a-z0-9-]+")) a.put(n);
      return a.toString();
    }

    @JavascriptInterface
    public boolean mediaExists(String name) {
      return name.matches(MEDIA) && new File(media, name).isFile();
    }

    @JavascriptInterface
    public void run(final int id, final String op, final String json) {
      runOnUiThread(new Runnable() {
        public void run() {
          try {
            start(id, op, new JSONObject(json));
          } catch (Throwable e) {
            done(id, message(e), null);
          }
        }
      });
    }
  }

  static String message(Throwable e) {
    if (e instanceof OutOfMemoryError) return "That file is too large for this phone.";
    return e.getMessage() == null ? "Something went wrong" : e.getMessage();
  }

  void start(final int id, final String op, final JSONObject a) throws Exception {
    if (op.equals("pick") || op.equals("backup") || op.equals("restoreOpen")) {
      if (waitingId != -1) throw new IOException("A file chooser is already open");
      Intent i = new Intent(op.equals("backup") ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
      i.addCategory(Intent.CATEGORY_OPENABLE);
      int code;
      if (op.equals("pick")) {
        code = PICK;
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, a.getBoolean("imageOnly") ? new String[] {"image/*"} : new String[] {"image/*", "video/*"});
      } else if (op.equals("backup")) {
        code = SAVE;
        i.setType("application/zip");
        i.putExtra(Intent.EXTRA_TITLE, a.getString("name"));
      } else {
        code = OPEN;
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, new String[] {"application/zip", "application/x-zip-compressed", "application/octet-stream"});
      }
      startActivityForResult(i, code);
      waitingId = id;
      waitingArgs = a;
      return;
    }
    worker.execute(new Runnable() {
      public void run() {
        try {
          if (op.equals("stage")) {
            File f = File.createTempFile("pick", "", staging);
            try (OutputStream out = new FileOutputStream(f)) {
              out.write(Base64.decode(a.getString("data"), Base64.DEFAULT));
            }
            done(id, null, new JSONObject().put("token", f.getName()));
          } else if (op.equals("commit")) {
            done(id, null, commit(a.getString("token"), a.getBoolean("imageOnly")));
          } else if (op.equals("restoreMedia")) {
            restoreMedia(a.getJSONArray("files"));
            done(id, null, true);
          } else {
            done(id, "Unknown action", null);
          }
        } catch (Throwable e) {
          done(id, message(e), null);
        }
      }
    });
  }

  @Override
  protected void onActivityResult(final int code, int result, Intent intent) {
    final int id = waitingId;
    final JSONObject a = waitingArgs;
    waitingId = -1;
    if (id == -1) return;
    final Uri uri = result == RESULT_OK && intent != null ? intent.getData() : null;
    if (uri == null) {
      done(id, null, code == PICK ? null : Boolean.FALSE);
      return;
    }
    worker.execute(new Runnable() {
      public void run() {
        try {
          if (code == PICK) {
            File f = File.createTempFile("pick", "", staging);
            try (InputStream in = getContentResolver().openInputStream(uri); OutputStream out = new FileOutputStream(f)) {
              copy(in, out);
            }
            done(id, null, new JSONObject().put("token", f.getName()).put("name", displayName(uri)));
          } else if (code == SAVE) {
            writeBackup(uri, a);
            done(id, null, true);
          } else {
            done(id, null, openBackup(uri, a.getString("entry")));
          }
        } catch (Throwable e) {
          done(id, message(e), null);
        }
      }
    });
  }

  String displayName(Uri uri) {
    try (Cursor c = getContentResolver().query(uri, new String[] {OpenableColumns.DISPLAY_NAME}, null, null, null)) {
      if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
    }
    return "Picture selected";
  }

  static String type(byte[] h) {
    String s = new String(h, Charset.forName("ISO-8859-1"));
    if (s.startsWith("\u00ff\u00d8\u00ff")) return "jpg";
    if (s.startsWith("\u0089PNG")) return "png";
    if (s.startsWith("GIF8")) return "gif";
    if (s.startsWith("RIFF") && s.startsWith("WEBP", 8)) return "webp";
    if (s.startsWith("\u001aE\u00df\u00a3")) return "webm";
    if (s.startsWith("ftyp", 4)) {
      String brand = s.substring(8, 12);
      if (brand.equals("qt  ")) return "mov";
      if ("isom iso2 avc1 M4V  mp41 mp42".contains(brand)) return "mp4";
      if ("heic heix mif1 msf1 avif".contains(brand)) return "heic";
    }
    return "";
  }

  JSONObject commit(String token, boolean imageOnly) throws Exception {
    if (!token.matches("pick[0-9-]+")) throw new IOException("Please choose the file again.");
    File src = new File(staging, token);
    byte[] head = new byte[12];
    try (DataInputStream in = new DataInputStream(new FileInputStream(src))) {
      in.readFully(head);
    }
    String ext = type(head);
    Bitmap converted = null;
    if (ext.equals("heic")) {
      converted = BitmapFactory.decodeFile(src.getPath());
      ext = converted == null ? "" : "jpg";
    }
    if (ext.isEmpty() || imageOnly && ext.matches("mp4|mov|webm")) throw new IOException("Select a supported image or video");
    SimpleDateFormat stamp = new SimpleDateFormat("yyyyMMdd-HHmmss-", Locale.US);
    stamp.setTimeZone(TimeZone.getTimeZone("GMT+05:30"));
    byte[] random = new byte[12];
    new SecureRandom().nextBytes(random);
    StringBuilder stem = new StringBuilder(stamp.format(new Date()));
    for (byte b : random) stem.append(String.format(Locale.US, "%02x", b & 255));
    File dest = new File(media, stem + "." + ext);
    try (OutputStream out = new FileOutputStream(dest)) {
      if (converted != null) {
        converted.compress(Bitmap.CompressFormat.JPEG, 92, out);
      } else {
        try (InputStream in = new FileInputStream(src)) {
          copy(in, out);
        }
      }
    }
    int motion = 0;
    // Motion Photo: a short MP4 stored after the still image.
    if ((ext.equals("jpg") || ext.equals("webp")) && dest.length() < 64 << 20) {
      byte[] all = new byte[(int) dest.length()];
      try (DataInputStream in = new DataInputStream(new FileInputStream(dest))) {
        in.readFully(all);
      }
      for (int j = 513; j + 8 <= all.length; j++) {
        if (all[j] == 'f' && all[j + 1] == 't' && all[j + 2] == 'y' && all[j + 3] == 'p'
            && "isommp42mp41iso2avc1".contains(new String(all, j + 4, 4, UTF8))) {
          motion = j - 4;
          try (OutputStream out = new FileOutputStream(new File(media, stem + ".mp4"))) {
            out.write(all, motion, all.length - motion);
          }
          break;
        }
      }
    }
    src.delete();
    return new JSONObject().put("file", dest.getName()).put("motion", motion);
  }

  void writeBackup(Uri uri, JSONObject a) throws Exception {
    Set<String> exclude = new HashSet<>();
    JSONArray x = a.getJSONArray("exclude");
    for (int i = 0; i < x.length(); i++) exclude.add(x.getString(i));
    JSONObject entries = a.getJSONObject("entries");
    try (ZipOutputStream zip = new ZipOutputStream(getContentResolver().openOutputStream(uri, "wt"))) {
      for (Iterator<String> it = entries.keys(); it.hasNext(); ) {
        String name = it.next();
        zip.putNextEntry(new ZipEntry(name));
        zip.write(entries.getString(name).getBytes(UTF8));
        zip.closeEntry();
      }
      File[] files = media.listFiles();
      if (files != null) for (File f : files) {
        if (!f.getName().matches(MEDIA) || exclude.contains(f.getName())) continue;
        zip.putNextEntry(new ZipEntry("media/" + f.getName()));
        try (InputStream in = new FileInputStream(f)) {
          copy(in, zip);
        }
        zip.closeEntry();
      }
    }
  }

  String openBackup(Uri uri, String entry) throws Exception {
    try (InputStream in = getContentResolver().openInputStream(uri); OutputStream out = new FileOutputStream(restoreZip)) {
      copy(in, out);
    }
    try (ZipFile zip = new ZipFile(restoreZip)) {
      ZipEntry e = zip.getEntry(entry);
      if (e == null) throw new IOException("The backup has no entry for today");
      if (e.getSize() > 64 << 20) throw new IOException("Backup entry is too large");
      ByteArrayOutputStream bytes = new ByteArrayOutputStream();
      try (InputStream in = zip.getInputStream(e)) {
        copy(in, bytes);
      }
      return new String(bytes.toByteArray(), UTF8);
    }
  }

  // Only validated media names are extracted, and existing files are never replaced.
  void restoreMedia(JSONArray files) throws Exception {
    try (ZipFile zip = new ZipFile(restoreZip)) {
      for (int i = 0; i < files.length(); i++) {
        String name = files.getString(i);
        if (!name.matches(MEDIA)) throw new IOException("Cannot restore media");
        File dest = new File(media, name);
        if (dest.exists()) continue;
        ZipEntry e = zip.getEntry("media/" + name);
        if (e == null) throw new IOException("Cannot restore media");
        File part = new File(media, name + ".part");
        try (InputStream in = zip.getInputStream(e); OutputStream out = new FileOutputStream(part)) {
          copy(in, out);
        }
        if (!part.renameTo(dest)) throw new IOException("Cannot restore media");
      }
    }
  }
}
