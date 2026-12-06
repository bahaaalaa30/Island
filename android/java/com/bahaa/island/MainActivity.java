package com.bahaa.island;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.view.KeyEvent;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private WebView web;
    private AssetServer server;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            start();
        } catch (Throwable t) {
            showError(t);
        }
    }

    /* كل التشغيل هنا: لو أي حاجة رمت خطأ بنعرضه بدل ما التطبيق يقفل */
    private void start() {

        try {
            getWindow().setBackgroundDrawable(new ColorDrawable(0xFFEEF0E8));
        } catch (Throwable ignored) {
        }
        applyFullScreen();

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setBackgroundColor(0xFFEEF0E8);
        web.setWebViewClient(new WebViewClient() {
            private boolean retried = false;

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame() && !retried) {
                    retried = true;
                    view.loadUrl("file:///android_asset/www/index.html");
                }
            }
        });
        setContentView(web);

        Thread starter = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    final AssetServer created = new AssetServer(getAssets());
                    created.start();
                    server = created;
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            loadGame("http://127.0.0.1:" + created.port() + "/index.html");
                        }
                    });
                } catch (Throwable t) {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            loadGame("file:///android_asset/www/index.html");
                        }
                    });
                }
            }
        }, "island-boot");
        starter.setDaemon(true);
        starter.start();
    }


    /* الشاشة كاملة: كل حاجة في try/catch ومن غير أي كلاس بيتطلب API جديد في البايت كود */
    private void applyFullScreen() {
        try {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            );
        } catch (Throwable ignored) {
        }
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                Object w = getWindow();
                java.lang.reflect.Method m = Class.forName("android.view.Window").getMethod("setDecorFitsSystemWindows", boolean.class);
                m.invoke(w, Boolean.FALSE);
            }
        } catch (Throwable ignored) {
        }
        try {
            if (Build.VERSION.SDK_INT >= 28) {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                java.lang.reflect.Field f = WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode");
                f.setInt(lp, 1);
                getWindow().setAttributes(lp);
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyFullScreen();
        }
    }

    private void showError(Throwable t) {
        try {
            java.io.StringWriter sw = new java.io.StringWriter();
            t.printStackTrace(new java.io.PrintWriter(sw));
            String msg = sw.toString();
            try {
                java.io.File f = new java.io.File(getFilesDir(), "last-error.txt");
                java.io.FileWriter w = new java.io.FileWriter(f, false);
                w.write(msg);
                w.close();
            } catch (Throwable ignored) {
            }
            android.widget.TextView tv = new android.widget.TextView(this);
            tv.setText("\u062e\u0637\u0623 \u0641\u064a \u0627\u0644\u062a\u0634\u063a\u064a\u0644:\n" + msg);
            tv.setTextSize(11);
            tv.setPadding(24, 24, 24, 24);
            setContentView(tv);
        } catch (Throwable ignored) {
        }
    }

    private void loadGame(String url) {
        if (web != null) {
            web.loadUrl(url);
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            finish();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        if (server != null) {
            server.stop();
        }
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
