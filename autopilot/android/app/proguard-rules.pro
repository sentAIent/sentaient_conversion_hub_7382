# Keep WebView JS bridge safe if minification is later enabled
-keepattributes *Annotation*
-keepclassmembers class com.sentaient.autopilot.** { *; }
