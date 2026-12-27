"""Render a repeatable first-person view against npm run preview (requires Playwright)."""
import argparse
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("out", type=Path)
parser.add_argument("--url", default="http://localhost:4173/")
parser.add_argument("--quality", choices=["high", "low"], default="high")
parser.add_argument("--hour", type=float, default=16.8)
parser.add_argument("--at", type=float, nargs=3, metavar=("X", "Z", "YAW"))
parser.add_argument("--chromium", help="Path to a local Chrome or Chromium executable")
parser.add_argument("--software", action="store_true", help="Use SwiftShader in headless CI")
parser.add_argument("--foot", action="store_true", help="Render at pedestrian height")
parser.add_argument("--rain", action="store_true", help="Render in the rain with wet streets")
parser.add_argument("--benchmark", action="store_true",
                    help="Use 768×432 and count one full frame")
args = parser.parse_args()

with sync_playwright() as pw:
    flags = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if args.software else []
    browser = pw.chromium.launch(executable_path=args.chromium, args=flags)
    size = (768,432) if args.benchmark else (1280,720)
    page = browser.new_page(viewport={"width": size[0], "height": size[1]})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error"
            and not msg.text.startswith("Failed to load resource") else None)
    page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400
            and r.url.startswith(args.url) and r.request.resource_type != "other" else None)
    page.add_init_script("""let seed = 126;
        Math.random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);""")
    at = "&at=" + ",".join(map(str, args.at)) if args.at else ""
    rain = "&rain" if args.rain else ""
    travel = "travel=foot&" if args.foot else ""
    page.goto(f"{args.url}?{travel}still&fix&cam=0&q={args.quality}&t={args.hour}{at}{rain}", wait_until="domcontentloaded")
    page.wait_for_function("""() => window.__game ||
        /failed|WebGL 2/.test(document.querySelector('#what').textContent)""", timeout=900000 if args.software else 300000)
    if not page.evaluate("!!window.__game"):
        raise RuntimeError(page.locator("#what").inner_text())
    url, report = page.evaluate("""async () => {
        await new Promise(resolve => requestAnimationFrame(resolve));
        const game = window.__game;
        game.mode = 'ride';
        game.me.y = game.tiles.height(game.me.x, game.me.z);
        game.snapCam();
        const now = performance.now();
        game.frame(now);
        game.renderer.info.autoReset = false;
        game.renderer.info.reset();
        // Flush the previous frame before timing. PNG readback is included.
        game.renderer.domElement.toDataURL();
        const start = performance.now();
        game.frame(now+16);
        const gl = game.renderer.getContext();
        const png = game.renderer.domElement.toDataURL();
        const lights = game.scene.children.filter(o => o.isDirectionalLight);
        return [png, {captureMs: performance.now()-start, ...game.renderer.info.render, tiles: game.tiles.ready.length, fov: game.cam.fov,
            maps: lights.map(o => o.shadow.map?.width), lost: gl.isContextLost(),
            error: gl.getError(), ...game.renderer.info.memory}];
    }""")
    print(report)
    if errors or report["lost"] or report["error"] or not report["tiles"] or len(url) < 50000:
        raise RuntimeError(errors or "Render failed")
    args.out.write_bytes(base64.b64decode(url.split(",")[1]))
    browser.close()
