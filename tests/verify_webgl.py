#!/usr/bin/env python3
"""Fail-closed software WebGL and cinematic geometry smoke, for ubuntu Xvfb CI.

Run: xvfb-run -a python tests/verify_webgl.py
Not a physical GPU or production deployment acceptance test.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
GAME = (ROOT / "index.html").read_text(encoding="utf-8")
SKYLINE = ROOT / "assets" / "pittsburgh-night-skyline.jpg"
assert SKYLINE.is_file(), "Missing exported skyline"
assert "cinematic-geometry-v3" in GAME, "Cinematic geometry revision missing"
assert "function renderArmorFinish(m)" in GAME, "Rounded 3D armor geometry missing"
assert "uniform float uStaticScene;" in GAME, "World-only material shader gate missing"

def summarize_frame_intervals(intervals):
    # Real wall-clock rAF intervals, not the game's bounded simulation delta.
    import math
    assert len(intervals) >= 2 and all(math.isfinite(v) and v > 0 for v in intervals), intervals
    ordered = sorted(intervals)
    return {"samples": len(intervals), "elapsedMs": round(sum(intervals), 3),
            "meanFps": round(1000 * len(intervals) / sum(intervals), 3),
            "p95FrameMs": round(ordered[math.ceil(.95 * len(ordered)) - 1], 3),
            "maxFrameMs": round(ordered[-1], 3)}

# Deterministic arithmetic fixture; keep measurement separate from the graphics assertions.
assert summarize_frame_intervals([20.0]*19+[100.0]) == {"samples":20,"elapsedMs":480.0,"meanFps":41.667,"p95FrameMs":20.0,"maxFrameMs":100.0}

proof = ROOT / "proof" / "steel-city"
proof.mkdir(parents=True, exist_ok=True)
checks = []
with sync_playwright() as p:
    browser = p.chromium.launch(
        headless=False,
        executable_path=os.getenv("CHROMIUM_PATH") or None,
        args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
              "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
    )
    try:
        for label, viewport in (("desktop", {"width": 1280, "height": 760}),
                                ("mobile_emulated", {"width": 390, "height": 844})):
            page = browser.new_page(viewport=viewport, device_scale_factor=1)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.route("https://steel-city.local/assets/pittsburgh-night-skyline.jpg",
                       lambda route: route.fulfill(path=str(SKYLINE), content_type="image/jpeg"))
            page.set_content(GAME.replace("<head>", '<head><base href="https://steel-city.local/">', 1),
                             wait_until="domcontentloaded")
            page.wait_for_function("typeof window.__steelCityDebug === 'function'", timeout=20000)
            page.wait_for_function("document.getElementById('skyBackdrop').dataset.graphicsAsset === 'loaded'",
                                   timeout=15000)
            page.locator("#playMuted").click()
            before = page.evaluate("window.__steelCityDebug()")
            assert before.get("webgl") is True, f"WebGL fallback in {label}: {before}"
            assert before.get("graphicsRevision") == "cinematic-geometry-v3", before
            assert before.get("lightingRevision") == "rain-slick-neon-v2", before
            assert before.get("materialRevision") == "masonry-glass-puddles-v1", before
            assert before.get("neighborhoodDetail") == "mount-washington-homes-v2", before
            assert before.get("bridgeDetail") == "three-rivers-lattice-v1", before
            assert before.get("bridgeTrussSegments") == 120, before
            assert before.get("bridgeFinishRevision") == "riveted-wet-deck-v1", before
            assert before.get("bridgeFinishPieces") == 49, before
            assert before.get("bridgeLightingRevision") == "burnished-bronze-night-v1", before
            assert before.get("bridgePortalMasonry") == 8, before
            assert before.get("cinematicRevision") == "storyboard-city-v1", before
            assert before.get("surfaceDetailRevision") == "steel-armor-asphalt-v1", before
            market = before["marketDetail"]
            assert market["revision"] == "market-storefront-v1" and market["facades"] > 0 and market["pieces"] == market["facades"] * 22, market
            lighting = page.evaluate("window.__steelBridgeContract.lighting")
            assert lighting["archEmission"] <= .15 and lighting["railEmission"] <= .15, lighting
            assert before.get("hillsideHomeCount") == 11, before
            assert before.get("hillsideSolidCount") == 11, before
            assert page.evaluate("window.__steelHillsideSmoke().passed"), "Hillside geometry smoke failed"
            info = page.evaluate("""() => {
                const c = document.getElementById('game'), gl = c.getContext('webgl');
                return {context:!!gl,version:gl?.getParameter(gl.VERSION)||null,
                    width:c.width,height:c.height};
            }""")
            assert info["context"] and info["width"] >= 350, (label, info)
            if label == "desktop":
                page.add_style_tag(content="#controls{display:block!important}")
            pad = page.locator("#moveJoystick").bounding_box()
            assert pad and pad["width"] >= 100, "Joystick touch target unavailable"
            x, y = pad["x"] + pad["width"] * .83, pad["y"] + pad["height"] * .50
            page.mouse.move(x, y)
            page.mouse.down()
            # Software WebGL frames vary in speed on shared CI runners.
            # Await REAL displacement, camera follow and gait instead of assuming
            # 700 ms always yields enough rendered frames. Do not lower thresholds.
            page.wait_for_function("""before => {
                const now = window.__steelCityDebug();
                return now.x > before.x + 0.5 &&
                       Math.abs(now.cameraYaw - before.cameraYaw) > 0.2 &&
                       now.motionBlend > 0.2 &&
                       now.gaitPhase > before.gaitPhase + 0.2;
            }""", arg=before, timeout=8000)
            moved = page.evaluate("window.__steelCityDebug()")
            page.mouse.up()
            page.wait_for_function(
                "blend => window.__steelCityDebug().motionBlend < blend - 0.2",
                arg=moved["motionBlend"], timeout=8000)
            released = page.evaluate("window.__steelCityDebug()")
            assert moved["x"] > before["x"] + 0.5, (label, "WebGL joystick failed to move", {"before":before,"pressed":moved,"released":released})
            assert abs(moved["cameraYaw"] - before["cameraYaw"]) > 0.2, "WebGL camera did not follow"
            assert moved["motionBlend"] > 0.2, "3D gait stayed idle during movement"
            assert moved["gaitPhase"] > before["gaitPhase"] + 0.2, "3D gait phase did not advance"
            assert released["motionBlend"] < moved["motionBlend"] - 0.2, "Gait did not return to idle on release"
            page.wait_for_timeout(150)
            page.screenshot(path=str(proof / f"webgl-{label}.png"))
            # Warm-up completed by the movement/idle checks. Observe active
            # animation-frame delivery; no gl.finish(), artificial FPS target,
            # simulation clock substitution or hardware-performance claim.
            samples = page.evaluate("""() => new Promise((resolve,reject)=>{
                const gaps=[];let previous=null,first=null,handle;
                const timer=setTimeout(()=>{cancelAnimationFrame(handle);reject(new Error('frame timing deadline exceeded'));},30000);
                function sample(t){
                    if(document.hidden){clearTimeout(timer);reject(new Error('hidden page cannot measure frames'));return;}
                    if(first===null)first=t;
                    if(previous!==null)gaps.push(t-previous);
                    previous=t;
                    if(gaps.length>=12 && t-first>=3000){clearTimeout(timer);resolve(gaps);return;}
                    handle=requestAnimationFrame(sample);
                }
                handle=requestAnimationFrame(sample);
            })""")
            frameTiming = summarize_frame_intervals(samples)
            frameTiming.update({"method": "requestAnimationFrame intervals", "scope": "software renderer, idle gameplay", "physicalGpuVerified": False})

            assert not errors, (label, errors)
            checks.append({"viewport": label, "webgl": True,
                           "graphicsRevision": before["graphicsRevision"],
                           "lightingRevision": before["lightingRevision"],
                           "materialRevision": before["materialRevision"],
                           "bridgeDetail": before["bridgeDetail"],
                           "bridgeTrussSegments": before["bridgeTrussSegments"],
                           "bridgeFinishRevision": before["bridgeFinishRevision"],
                           "bridgeFinishPieces": before["bridgeFinishPieces"],
                           "bridgeLightingRevision": before["bridgeLightingRevision"],
                           "bridgePortalMasonry": before["bridgePortalMasonry"],
                           "cinematicRevision": before["cinematicRevision"],
                           "GL": info, "frameTiming": frameTiming, "browserErrors": errors})
            page.close()
    finally:
        browser.close()
(proof / "webgl-receipt.json").write_text(json.dumps({
    "status": "PASS", "rendering": "software swiftshader only",
    "physicalGpuVerified": False, "productionVerified": False,
    "checks": checks
}, indent=2), encoding="utf-8")
print(json.dumps({"status": "PASS", "software_webgl_only": True, "checks": checks}, indent=2))