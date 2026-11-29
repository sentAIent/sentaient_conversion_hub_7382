# LightSpeed Sentinel - ProGuard & R8 Release Minification Rules (2026 Android Mandates)

# Keep Capacitor Native JavaScript Interface Bridges
-keepattributes *Annotation*
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Preserve Capacitor Plugin Classes
-keep public class * extends com.getcapacitor.Plugin
-keep public class com.getcapacitor.** { *; }

# Google Play Integrity API
-keep class com.google.android.play.core.integrity.** { *; }
-dontwarn com.google.android.play.core.integrity.**

# Google Play Billing
-keep class com.android.billingclient.api.** { *; }
-dontwarn com.android.billingclient.api.**

# Android Biometrics
-keep class androidx.biometric.** { *; }

# Prevent Obfuscation of WebGPU / WASM Native Methods
-keepclasseswithmembernames class * {
    native <methods>;
}
