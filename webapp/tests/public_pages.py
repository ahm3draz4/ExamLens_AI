"""Browser checks for the public deployment. No accounts or private data."""
from datetime import datetime, timezone
from pathlib import Path
import json
import os
import time
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

url = "https://examlens-ai.vercel.app"
results = []
out = Path(__file__).resolve().parents[2] / "evaluation"


def check(engine, name, options, throttle=False):
    label = name + ("-throttled" if throttle else "")
    row = dict(id="WEB-" + label, feature="Public introduction",
               environment=url, timestamp=datetime.now(timezone.utc).isoformat(),
               expected="200, visible headline, no horizontal overflow", status="fail")
    try:
        viewport = {"width": 1280, "height": 850}
        if name == "firefox" and os.getenv("FIREFOX_CA"):
            # Trust the workspace CA only for this disposable NSS profile.
            db = "sql:" + profile
            subprocess.run(["certutil", "-N", "-d", db, "--empty-password"], check=True)
            subprocess.run(["certutil", "-A", "-n", "Workspace", "-t", "C,,",
                            "-d", db, "-i", os.environ["FIREFOX_CA"]], check=True)
            browser = engine.launch_persistent_context(profile, viewport=viewport, timeout=30000, **options)
            page = browser.new_page()
        else:
            browser = engine.launch(timeout=30000, **options)
            page = browser.new_page(viewport=viewport)
        row["browser"] = page.context.browser.version
        if throttle:
            cdp = page.context.new_cdp_session(page)
            cdp.send("Network.enable")
            row["network"] = dict(offline=False, latency=150, downloadThroughput=200000,
                                  uploadThroughput=90000)
            cdp.send("Network.emulateNetworkConditions", row["network"])
        start = time.monotonic()
        response = page.goto(url, wait_until="load", timeout=90000)
        page.get_by_text("Turn past papers").first.wait_for(state="visible")
        page.evaluate("document.fonts.ready")
        row["elapsed_s"] = round(time.monotonic() - start, 2)
        fits = page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        row["actual"] = f"{response.status}, headline visible, fits viewport = {fits}"
        path = Path("screenshots/production") / (label + ".png")
        page.screenshot(path=str(out / path), animations="disabled")
        row["evidence"] = str(path)
        if response.status == 200 and fits:
            row["status"] = "pass"
        browser.close()
    except Exception as error:
        row["actual"] = type(error).__name__
    results.append(row)
    print(label, row["status"], row["actual"], flush=True)


with tempfile.TemporaryDirectory() as profile, sync_playwright() as pw:
    check(pw.chromium, "chromium", {"executable_path": os.getenv("CHROMIUM", "/usr/bin/chromium")}, True)
    proxy = os.environ.get("HTTPS_PROXY")
    check(pw.firefox, "firefox", {"proxy": {"server": proxy}} if proxy else {})
(out / "browser_checks.json").write_text(json.dumps(results, indent=2) + "\n")
raise SystemExit(int(any(r["status"] != "pass" for r in results)))
