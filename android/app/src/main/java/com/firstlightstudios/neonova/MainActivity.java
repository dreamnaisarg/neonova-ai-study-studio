package com.firstlightstudios.neonova;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

import com.firstlightstudios.neonova.plugins.NeoNovaNativePlugin;
import com.firstlightstudios.neonova.widgets.WidgetDataStore;
import com.firstlightstudios.neonova.widgets.WidgetUpdater;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NeoNovaNativePlugin.class);
        super.onCreate(savedInstanceState);

        WidgetUpdater.refreshAllWidgets(getApplicationContext());
        handleDeepLinkIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleDeepLinkIntent(intent);
    }

    private void handleDeepLinkIntent(Intent intent) {
        if (intent == null) return;

        String route = intent.getStringExtra(WidgetUpdater.EXTRA_NEONOVA_ROUTE);
        if ((route == null || route.trim().isEmpty()) && intent.getData() != null) {
            Uri uri = intent.getData();
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if ("neonova".equalsIgnoreCase(scheme)) {
                String path = uri.getLastPathSegment();
                if (path != null && !path.trim().isEmpty()) {
                    route = path;
                }
            } else if ("https".equalsIgnoreCase(scheme)
                && ("neonovastudy.com".equalsIgnoreCase(host) || "www.neonovastudy.com".equalsIgnoreCase(host))) {
                String path = uri.getLastPathSegment();
                if (path != null && !path.trim().isEmpty()) {
                    route = path;
                } else {
                    route = "home";
                }
            }
        }

        if (route != null && !route.trim().isEmpty()) {
            String sanitized = WidgetDataStore.sanitizeRoute(route);
            WidgetDataStore.setPendingDeepLink(getApplicationContext(), sanitized);
            NeoNovaNativePlugin.emitDeepLink(sanitized);
        }
    }
}
