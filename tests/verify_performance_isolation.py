#!/usr/bin/env python3
"""Isolated software WebGL A/B measurements; no hardware performance claim."""
import json, math, os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/"index.html").read_text(encoding="utf-8")
ART=ROOT/"assets/pittsburgh-night-skyline.jpg"
PROOF=ROOT/"proof/steel-city"
PROOF.mkdir(parents=True,exist_ok=True)
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=False,executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
    try:
        for label,size in [("desktop",(1280,760)),("mobile",(390,844))]:
            for mode in ("none","cull","cache","buffer","all","adaptive"):
                page=browser.new_page(viewport={"width":size[0],"height":size[1]},device_scale_factor=1)
                errors=[]
                page.on("pageerror",lambda err:errors.append(str(err)))
                page.route("**/assets/pittsburgh-night-skyline.jpg",lambda route:route.fulfill(path=str(ART),content_type="image/jpeg"))
                page.route("https://steel-city.local/?perf=*",lambda route:route.fulfill(body=HTML,content_type="text/html"))
                page.goto("https://steel-city.local/?perf="+("all&resolution=adaptive" if mode=="adaptive" else mode),wait_until="domcontentloaded")
                page.wait_for_function("typeof window.__steelCityDebug==='function'",timeout=20000)
                page.locator("#playMuted").click()
                page.wait_for_function("window.__steelCityDebug().renderPerf?.drawCalls>0",timeout=20000)
                if mode=="adaptive":
                    page.wait_for_function("window.__steelCityDebug().renderPerf.resolutionScale<1 || window.__steelCityDebug().renderPerf.renderWidth>=innerWidth",timeout=20000)
                    page.wait_for_timeout(5000)
                samples=page.evaluate("""()=>new Promise((resolve,reject)=>{
                    let prev=null,first=null,handle;const gaps=[];
                    const timer=setTimeout(()=>{cancelAnimationFrame(handle);reject(Error('measurement timeout'))},30000);
                    function sample(t){if(document.hidden){clearTimeout(timer);reject(Error('hidden'));return}
                      if(first===null)first=t;if(prev!==null)gaps.push(t-prev);prev=t;
                      if(gaps.length>=12&&t-first>=3000){clearTimeout(timer);resolve(gaps);return}
                      handle=requestAnimationFrame(sample);}
                    handle=requestAnimationFrame(sample);
                })""")
                d=page.evaluate("window.__steelCityDebug()")
                assert d["webgl"] and not errors,(mode,d,errors)
                flags=d["renderPerf"]
                assert all(flags[k]==(mode in (k,"all","adaptive")) for k in ("cull","cache","buffer")),flags
                assert len(samples)>=12 and all(math.isfinite(x) and x>0 for x in samples)
                assert .65<=flags["resolutionScale"]<=1,flags
                if mode!="adaptive": assert flags["resolutionScale"]==1,flags
                if flags["cull"]: assert 0<flags["submittedVertices"]<=flags["totalVertices"],flags
                if flags["cache"]: assert flags["cacheHits"]>0,flags
                if flags["buffer"]: assert flags["bufferGrowths"]>0,flags
                result={"viewport":label,"mode":mode,"samples":len(samples),"meanFps":round(1000*len(samples)/sum(samples),3),"p95FrameMs":sorted(samples)[math.ceil(.95*len(samples))-1],"maxFrameMs":max(samples),"renderPerf":flags}
                results.append(result)
                page.screenshot(path=str(PROOF/f"performance-{label}-{mode}.png"))
                page.close()
                print(json.dumps(result),flush=True)
    finally:
        browser.close()
(PROOF/"performance-isolation.json").write_text(json.dumps({"scope":"software WebGL idle gameplay; shared CI runner","physicalGpuVerified":False,"results":results},indent=2))
