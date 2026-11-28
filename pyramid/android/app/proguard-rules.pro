# Pyramid Release R8 / ProGuard Rules
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keep class com.sentaient.pyramid.** { *; }
-keep class com.google.android.play.core.integrity.** { *; }
-dontwarn com.google.errorprone.annotations.**
