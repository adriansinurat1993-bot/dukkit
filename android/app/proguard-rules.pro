# Keep JavascriptInterface methods from obfuscation
-keepclassmembers class com.petakgrid.studio.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
