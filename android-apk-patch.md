# Android APK patch (only needed if downloads or uploads still do nothing inside the APK)

The web page (index.html) now handles downloads in this order: native bridge -> Capacitor -> phone share sheet -> a "File ready" box with Share / Download / Open buttons.
If your APK is a plain Android WebView app, add the code below to your MainActivity. If it was made with an online APK builder, look for its "allow file download / file upload" options and switch them on.

## 1. AndroidManifest.xml
```xml
<uses-permission android:name="android.permission.INTERNET"/>
<!-- Android 9 and below only -->
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28"/>
```

## 2. MainActivity.java (inside the class)
```java
private ValueCallback<Uri[]> filePathCallback;
private static final int FILE_REQ = 1001;

@Override protected void onCreate(Bundle b) {
  super.onCreate(b);
  // ... your existing setContentView / webView setup ...
  WebSettings s = webView.getSettings();
  s.setJavaScriptEnabled(true);
  s.setDomStorageEnabled(true);
  s.setAllowFileAccess(true);

  // Download bridge: the page calls AndroidDownloader.saveBase64(name, mime, base64)
  webView.addJavascriptInterface(new Object() {
    @android.webkit.JavascriptInterface
    public void saveBase64(String name, String mime, String b64) {
      try {
        byte[] data = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
        android.content.ContentValues v = new android.content.ContentValues();
        v.put(android.provider.MediaStore.Downloads.DISPLAY_NAME, name);
        v.put(android.provider.MediaStore.Downloads.MIME_TYPE, mime);
        v.put(android.provider.MediaStore.Downloads.RELATIVE_PATH, android.os.Environment.DIRECTORY_DOWNLOADS);
        Uri uri = getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        try (java.io.OutputStream o = getContentResolver().openOutputStream(uri)) { o.write(data); }
        runOnUiThread(() -> android.widget.Toast.makeText(MainActivity.this, "Saved in Downloads: " + name, android.widget.Toast.LENGTH_LONG).show());
      } catch (Exception e) {
        runOnUiThread(() -> android.widget.Toast.makeText(MainActivity.this, "Save failed", android.widget.Toast.LENGTH_LONG).show());
      }
    }
  }, "AndroidDownloader");

  // File upload (Excel, JSON backup, catalogs, PDFs)
  webView.setWebChromeClient(new WebChromeClient() {
    @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
      if (filePathCallback != null) filePathCallback.onReceiveValue(null);
      filePathCallback = cb;
      try { startActivityForResult(p.createIntent(), FILE_REQ); }
      catch (Exception e) { filePathCallback = null; return false; }
      return true;
    }
  });
}

@Override protected void onActivityResult(int req, int res, Intent data) {
  if (req == FILE_REQ && filePathCallback != null) {
    filePathCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
    filePathCallback = null;
  } else super.onActivityResult(req, res, data);
}
```
Note: `saveBase64` uses MediaStore.Downloads, which needs Android 10 (API 29) or newer. Tell me your minimum Android version if you need older phones supported.
