# R8 / ProGuard Rules for FantasyQuant
-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-dontwarn com.google.android.play.core.**
-keep class com.revenuecat.purchases.** { *; }
