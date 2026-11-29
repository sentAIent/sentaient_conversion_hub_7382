# SPHINX Tactical OS - 2026 Production ProGuard / R8 Rules

# Preserve Capacitor WebView Bridge
-keep class com.getcapacitor.** { *; }
-keep interface com.getcapacitor.** { *; }

# Preserve Play Integrity Attestation
-keep class com.google.android.play.core.integrity.** { *; }

# Preserve WebGL and JavaScript Native Interfaces
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Preserve Hardware Sensor & Location Callbacks
-keepclassmembers class * extends android.app.Activity {
    public void *(android.view.View);
}

# Remove Log calls in Production Release Builds
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
}
