"""Builds the light-theme r/foss poster (out/reddit-foss-poster.png, 1600x900).
Run: python3 brand/playstore/reddit.py   (needs Google Chrome)"""
import pathlib
src = (pathlib.Path(__file__).resolve().parent / "build.py").read_text()
exec(src.split("# 1080 x 1920 screenshots")[0])  # reuse phone(), lockup(), render(), fonts

render("reddit-foss-poster", f'''<style>
body{{width:1600px;height:900px;overflow:hidden;position:relative;background:linear-gradient(115deg,#fbfcff 0%,#eef3ff 55%,#e1ebff 100%)}}
.dots{{position:absolute;inset:0;background-image:radial-gradient(#c9d6f2 1.4px,transparent 1.5px);background-size:34px 34px;opacity:.55;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 45%,#000 100%)}}
.logo{{position:absolute;left:84px;top:70px}}
.k{{position:absolute;left:84px;top:208px;font-size:26px;font-weight:600;color:{BLUE};background:#fff;border:2px solid #d6e2fb;border-radius:99px;padding:9px 24px}}
h1{{position:absolute;left:84px;top:276px;width:700px;font-size:98px;line-height:1.0;letter-spacing:-.045em;font-weight:700;color:#14213d}}
h1 b{{color:{BLUE}}}
p{{position:absolute;left:88px;top:520px;width:620px;font-size:26px;line-height:1.42;color:#4a5878}}
.chips{{position:absolute;left:84px;top:700px;display:flex;gap:12px}}
.chips span{{font-size:22px;font-weight:600;color:#14213d;background:#fff;border:2px solid #d6e2fb;border-radius:14px;padding:9px 18px}}
.repo{{position:absolute;left:88px;top:792px;font-size:30px;font-weight:600;color:{BLUE};letter-spacing:-.01em}}
.phone{{position:absolute;width:300px}}
.p1{{left:735px;top:170px;transform:rotate(-5deg)}}
.p2{{left:985px;top:70px;width:340px;z-index:2}}
.p3{{left:1262px;top:180px;transform:rotate(5deg)}}
</style><div class="dots"></div>
<div class="logo">{lockup(72)}</div>
<span class="k">Open source · MIT · Android</span>
<h1>Build your<br><b>own widget.</b></h1>
<p>Describe it and AI builds it, or start from a free template. Jetpack Compose, Material 3, Next.js backend. No account.</p>
<div class="chips"><span>18 free templates</span><span>AI chat</span><span>Private by default</span></div>
<div class="repo">github.com/nitheeshdr/openwidget-ai</div>
{phone(shot("templates"), "phone p1")}{phone(shot("build"), "phone p2")}{phone(shot("widgets"), "phone p3")}''', 1600, 900)
