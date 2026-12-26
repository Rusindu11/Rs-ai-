#!/usr/bin/env python3
"""Patches the flutter-create generated Android project for AI Arena Chat.

- Sets minSdk to 26 (Android 8.0) in build.gradle / build.gradle.kts.
- Adds INTERNET (model downloads) and RECORD_AUDIO (voice input) permissions.
- Sets the launcher label to "AI Arena Chat".
- Applies the custom launcher icons from scripts/icons/mipmap-*/.
- Writes a splash screen (launch_background.xml) showing the centered icon.

Idempotent: safe to run multiple times.
"""
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP_DIR = ROOT / "android" / "app"
RES_DIR = APP_DIR / "src" / "main" / "res"
ICONS_DIR = ROOT / "scripts" / "icons"

SPLASH_TEMPLATE = """<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@android:color/{color}"/>
    <item>
        <bitmap
            android:gravity="center"
            android:src="@mipmap/ic_launcher"/>
    </item>
</layer-list>
"""


def fix_min_sdk(match):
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
    for permission in (
        "android.permission.INTERNET",
        "android.permission.RECORD_AUDIO",
    ):
        tag = f'<uses-permission android:name="{permission}" />'
        if permission not in text:
            text = text.replace("<application", f"{tag}\n    <application", 1)
            print(f"OK: {permission} added")
        else:
            print(f"OK: {permission} already present")
    text = re.sub(r'android:label="[^"]*"', 'android:label="AI Arena Chat"', text, count=1)
    manifest.write_text(text, encoding="utf-8")
    print("OK: app label set to 'AI Arena Chat'")


def apply_launcher_icons() -> None:
    if not ICONS_DIR.exists():
        print("WARN: scripts/icons not found; skipping launcher icons")
        return
    for mipmap in sorted(ICONS_DIR.glob("mipmap-*")):
        target = RES_DIR / mipmap.name
        if not target.exists():
            print(f"WARN: {target} missing; skipping {mipmap.name}")
            continue
        for png in mipmap.glob("*.png"):
            shutil.copyfile(png, target / png.name)
            print(f"OK: copied {mipmap.name}/{png.name}")


def patch_splash() -> None:
    for folder, color in (("drawable", "white"), ("drawable-v21", "white")):
        target = RES_DIR / folder / "launch_background.xml"
        if not (RES_DIR / folder).exists():
            print(f"WARN: {RES_DIR / folder} missing; skipping splash")
            continue
        target.write_text(SPLASH_TEMPLATE.format(color=color), encoding="utf-8")
        print(f"OK: splash written to {folder}/launch_background.xml")


if __name__ == "__main__":
    patch_min_sdk()
    patch_manifest()
    apply_launcher_icons()
    patch_splash()
    print("Android patch complete.")
