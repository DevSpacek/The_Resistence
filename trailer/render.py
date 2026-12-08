import subprocess,os
from playwright.sync_api import sync_playwright
FPS=30;D=17;os.makedirs("frames",exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--allow-file-access-from-files","--no-sandbox"])
    pg=b.new_page(viewport={"width":1920,"height":1080})
    pg.goto("file://"+os.path.abspath("trailer.html"));pg.wait_for_timeout(800)
    for i in range(FPS*D):
        pg.evaluate(f"render({i/FPS})");pg.screenshot(path=f"frames/f{i:04d}.jpg",type="jpeg",quality=90)
    b.close()
subprocess.run(["ffmpeg","-y","-loglevel","error","-framerate",str(FPS),"-i","frames/f%04d.jpg","-c:v","libx264","-pix_fmt","yuv420p","-crf","18","trailer.mp4"],check=True)
