package io.github.miguelschneider.thebase;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ServiceWorkerClient;
import android.window.OnBackInvokedDispatcher;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/**
 * The whole app: one WebView, full screen, showing the game that is packed in assets/www.
 * The page is served from a made-up https address, because a page opened as file:// gets neither
 * localStorage that lasts nor a service worker.
 */
public class MainActivity extends Activity {
	static final String HOST = "appassets.androidplatform.net";
	static final String START = "https://" + HOST + "/index.html";

	// Asks the page to go back one screen; it answers whether there was anywhere to go
	static final String BACK = "(function(){var m=document.getElementById('menu'),b=document.getElementById('btnMenu');"
		+ "if(m&&b&&getComputedStyle(m).display==='none'){b.click();return true}return false})()";

	static final Map<String, String> TYPES = new HashMap<>();
	static {
		TYPES.put("html", "text/html");
		TYPES.put("js", "text/javascript");
		TYPES.put("css", "text/css");
		TYPES.put("png", "image/png");
		TYPES.put("jpg", "image/jpeg");
		TYPES.put("svg", "image/svg+xml");
		TYPES.put("json", "application/json");
		TYPES.put("webmanifest", "application/manifest+json");
	}

	WebView web;

	@Override
	protected void onCreate(Bundle saved) {
		super.onCreate(saved);
		if (Build.VERSION.SDK_INT >= 28) {
			WindowManager.LayoutParams lp = getWindow().getAttributes();
			lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
			getWindow().setAttributes(lp);
		}
		getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

		if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);

		web = new WebView(this);
		web.setBackgroundColor(0xff1f2757);
		web.setOverScrollMode(View.OVER_SCROLL_NEVER);
		web.setVerticalScrollBarEnabled(false);
		web.setHorizontalScrollBarEnabled(false);
		web.setHapticFeedbackEnabled(false);
		web.setOnLongClickListener(v -> true); // no text selection menu over the game

		WebSettings s = web.getSettings();
		s.setJavaScriptEnabled(true);
		s.setDomStorageEnabled(true); // progress, layouts and settings live in localStorage
		s.setMediaPlaybackRequiresUserGesture(false);
		s.setAllowFileAccess(false);
		s.setAllowContentAccess(false);
		s.setSupportZoom(false);
		s.setTextZoom(100); // the page sizes its own text; the system's font scale would break the layout

		web.setWebViewClient(new WebViewClient() {
			@Override
			public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
				return serve(req.getUrl());
			}

			@Override
			public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
				Uri u = req.getUrl();
				if (HOST.equals(u.getHost())) return false;
				try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* no browser */ }
				return true;
			}
		});
		// What the page's service worker asks for comes through here, not through the WebViewClient
		ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
			@Override
			public WebResourceResponse shouldInterceptRequest(WebResourceRequest req) {
				return serve(req.getUrl());
			}
		});

		if (Build.VERSION.SDK_INT >= 33)
			getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);

		setContentView(web);
		if (saved == null) web.loadUrl(START); else web.restoreState(saved);
	}

	/** The file of assets/www that an address of HOST stands for; null leaves any other address to the WebView. */
	WebResourceResponse serve(Uri u) {
		if (!HOST.equals(u.getHost())) return null;
		String path = u.getPath();
		if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
		int dot = path.lastIndexOf('.');
		String type = dot < 0 ? null : TYPES.get(path.substring(dot + 1).toLowerCase());
		if (type == null) type = "application/octet-stream";
		boolean text = type.startsWith("text/") || type.endsWith("json") || type.endsWith("xml");
		try {
			return new WebResourceResponse(type, text ? "utf-8" : null, getAssets().open("www" + path));
		} catch (IOException e) {
			return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(),
				new ByteArrayInputStream(new byte[0]));
		}
	}

	/** Hides the status and navigation bars; a swipe from the edge brings them back for a moment. */
	void immersive() {
		if (Build.VERSION.SDK_INT >= 30) {
			WindowInsetsController c = getWindow().getInsetsController();
			if (c == null) return;
			c.hide(WindowInsets.Type.systemBars());
			c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
		} else {
			getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
				| View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
				| View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
		}
	}

	@Override
	public void onWindowFocusChanged(boolean has) {
		super.onWindowFocusChanged(has);
		if (has) immersive();
	}

	@Override
	protected void onPause() {
		super.onPause();
		web.onPause();
	}

	@Override
	protected void onResume() {
		super.onResume();
		web.onResume();
	}

	@Override
	protected void onSaveInstanceState(Bundle out) {
		super.onSaveInstanceState(out);
		web.saveState(out);
	}

	// Back leaves a level for the list of levels, and from the list it leaves the game
	void back() {
		web.evaluateJavascript(BACK, went -> { if (!"true".equals(went)) moveTaskToBack(true); });
	}

	// Up to Android 12; from 13 on the system asks the callback set in onCreate instead
	@Override
	@SuppressWarnings("deprecation")
	public void onBackPressed() {
		back();
	}

	@Override
	protected void onDestroy() {
		web.destroy();
		super.onDestroy();
	}
}
