#!/usr/bin/env python3
"""Patches the flutter-create generated Android project for AI Arena Chat.

- Sets minSdk to 26 (Android 8.0) in build.gradle / build.gradle.kts.
- Adds the INTERNET permission to the main AndroidManifest.xml
  (release builds do not include it by default; it is required for model downloads).
- Sets the launcher label to "AI Arena Chat".

Idempotent: safe to run multiple times.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP_DIR = ROOT / "android" / "app"


def fix_min_sdk(match: re.Match) -> str:
    token = match.group(0)
    if "=" in token:
        name = token.split("=", 1)[0].rstrip()
        return f"{name} = 26"
    return token.split()[0] + " 26"


def patch_min_sdk() -> None:
    if not APP_DIR.exists():
        print("WARN: android/app not found; skipping minSdk patch")
        return
    for gradle in sorted(APP_DIR.glob("build.gradle*")):
        text = gradle.read_text(encoding="utf-8")
        patched = re.sub(r"minSdk(?:Version)?\s*=?\s*\S+", fix_min_sdk, text)
        if patched != text:
            gradle.write_text(patched, encoding="utf-8")
            print(f"OK: minSdk -> 26 in {gradle.name}")
        else:
            print(f"OK: minSdk already fine in {gradle.name}")


def patch_manifest() -> None:
    manifest = APP_DIR / "src" / "main" / "AndroidManifest.xml"
    if not manifest.exists():
        print("WARN: main AndroidManifest.xml not found; skipping manifest patch")
        return
    text = manifest.read_text(encoding="utf-8")
    if "android.permission.INTERNET" not in text:
        text = text.replace(
            "<application",
            '<uses-permission android:name="android.permission.INTERNET" />\n    <application',
            1,
        )
        print("OK: INTERNET permission added")
    else:
        print("OK: INTERNET permission already present")
    text = re.sub(r'android:label="[^"]*"', 'android:label="AI Arena Chat"', text, count=1)
    manifest.write_text(text, encoding="utf-8")
    print("OK: app label set to 'AI Arena Chat'")


if __name__ == "__main__":
    patch_min_sdk()
    patch_manifest()
    print("Android patch complete.")
