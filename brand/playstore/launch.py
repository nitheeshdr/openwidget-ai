"""Builds the "now on Google Play" launch poster (out/launch-poster.png, 1080x1350).
Run: python3 brand/playstore/launch.py   (needs Google Chrome)"""
import pathlib
src = (pathlib.Path(__file__).resolve().parent / "build.py").read_text()
exec(src.split("# 1080 x 1920 screenshots")[0])  # reuse phone(), lockup(), render(), fonts

badge = (here / "google-play-badge.png").as_uri()
company = (here / "setups-works-mark.png").as_uri()

render("launch-poster", f'''<style>
body{{width:1080px;height:1350px;overflow:hidden;position:relative;background:linear-gradient(180deg,#f7f9ff 0%,#dfe8ff 100%)}}
.c{{position:absolute;left:0;right:0;display:flex;justify-content:center;align-items:center}}
h1{{position:absolute;left:0;right:0;top:184px;text-align:center;font-size:88px;line-height:1.04;letter-spacing:-.045em;font-weight:700;color:#14213d}}
h1 b{{color:{BLUE}}}
p{{position:absolute;left:0;right:0;top:394px;text-align:center;font-size:26px;color:#5a6785}}
.phone{{position:absolute;width:310px}}
.p1{{left:130px;top:556px;transform:rotate(-6deg)}}
.p2{{left:363px;top:490px;width:354px;z-index:2}}
.p3{{left:640px;top:556px;transform:rotate(6deg)}}
.fade{{position:absolute;left:0;right:0;bottom:0;height:480px;z-index:3;background:linear-gradient(180deg,rgba(223,232,255,0) 0%,rgba(223,232,255,.75) 30%,#dfe8ff 52%)}}
.foot{{position:absolute;left:72px;right:72px;bottom:52px;z-index:4;display:flex;align-items:center;justify-content:space-between}}
.badge{{height:58px;border-radius:9px}}
.by{{display:flex;align-items:center;gap:14px}}
.by span{{font-size:18px;color:#5a6785}}
.by img{{height:44px}}
</style>
<div class="c" style="top:64px">{lockup(52)}</div>
<h1>Describe it.<br><b>Get a widget.</b></h1>
<p>AI home screen widgets. 18 free templates. No account.</p>
{phone(shot("templates"), "phone p1")}{phone(shot("build"), "phone p2")}{phone(shot("widgets"), "phone p3")}
<div class="fade"></div>
<div class="foot"><img class="badge" src="{badge}"><div class="by"><span>A product of</span><img src="{company}"></div></div>''', 1080, 1350)
