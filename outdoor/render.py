"""Exporta outdoor/index.html para MP4 (12 s, 30 fps, sem áudio).

Uso:
  python3 outdoor/render.py                      -> outdoor/outdoor.mp4       (720x480)
  python3 outdoor/render.py --largura 1440       -> outdoor/outdoor-1440.mp4  (1440x960, mesma arte)
  python3 outdoor/render.py --saida x.mp4 --ss 3

Qualidade:
- Cada quadro é capturado com supersampling (--ss, padrão 3x: 2160x1440 para 720x480) e
  reduzido com filtro Lanczos no ffmpeg. Assim o texto e as bordas ficam com antialiasing limpo.
- H.264 High, CRF 10, preset veryslow, tune animation, cores BT.709 marcadas (evita cor lavada).
- yuv420p para tocar em qualquer player de painel/LED.
Requer Playwright (Chromium) e ffmpeg (no PATH, ou o pacote imageio-ffmpeg).
Cada quadro é congelado pelo mesmo controle do ?t= (pausa as animações e define currentTime).
"""
import argparse, pathlib, shutil, subprocess
from playwright.sync_api import sync_playwright

AQUI = pathlib.Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("--largura", type=int, default=720, help="largura final do vídeo (altura = 2/3)")
ap.add_argument("--ss", type=float, default=3, help="fator de supersampling da captura")
ap.add_argument("--saida")
a = ap.parse_args()

W, H = a.largura, a.largura * 2 // 3
SAIDA = pathlib.Path(a.saida or AQUI / ("outdoor.mp4" if W == 720 else f"outdoor-{W}.mp4"))
FPS, DUR = 30, 12
dpr = W / 720 * a.ss  # captura em (720*dpr) x (480*dpr)

ff = shutil.which("ffmpeg")
if not ff:
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()

vf = (f"scale={W}:{H}:flags=lanczos+accurate_rnd+full_chroma_int:out_color_matrix=bt709:out_range=tv,"
      "format=yuv420p")
enc = subprocess.Popen(
    [ff, "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "png", "-i", "-",
     "-an", "-vf", vf,
     "-c:v", "libx264", "-profile:v", "high", "-preset", "veryslow", "-tune", "animation", "-crf", "10",
     "-x264-params", "colorprim=bt709:transfer=bt709:colormatrix=bt709",
     "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
     "-movflags", "+faststart", str(SAIDA)],
    stdin=subprocess.PIPE)

with sync_playwright() as p:
    b = p.chromium.launch(args=["--force-color-profile=srgb", "--font-render-hinting=none"])
    pg = b.new_page(viewport={"width": 720, "height": 480}, device_scale_factor=dpr)
    pg.goto((AQUI / "index.html").as_uri() + "?t=0")
    pg.wait_for_load_state("load")
    pg.evaluate("document.fonts.ready")
    pg.wait_for_timeout(400)
    stage = pg.locator("#stage")
    for i in range(FPS * DUR):
        ms = i * 1000 / FPS
        pg.evaluate("ms => document.getAnimations().forEach(a => { a.pause(); a.currentTime = ms })", ms)
        enc.stdin.write(stage.screenshot(type="png", animations="allow"))
    b.close()

enc.stdin.close()
enc.wait()
print(SAIDA)
