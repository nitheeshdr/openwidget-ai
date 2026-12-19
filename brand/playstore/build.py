"""Builds the Google Play listing graphics from the screenshots in ./shots.
Run: python3 brand/playstore/build.py   (needs Google Chrome; outputs to ./out)"""
import pathlib, subprocess

here = pathlib.Path(__file__).resolve().parent
out = here / "out"
out.mkdir(exist_ok=True)
logo = (here.parent / "logo-horizontal.svg").as_uri()
mark = (here.parent / "logo.svg").as_uri()
shot = lambda n: (here / "shots" / f"{n}.jpg").as_uri()
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
BLUE = "#0957D0"

# Screenshot caption slides: (file, kicker, headline, shot name)
SLIDES = [
    ("1-build", "Create with AI", "Describe it.<br>Get a widget.", "build"),
    ("2-widgets", "Your home screen", "Widgets that<br>look like you.", "widgets"),
    ("3-templates", "Free templates", "18 ready-made<br>widgets, free.", "templates"),
    ("4-chat", "Ask anything", "Chat for ideas,<br>then build.", "chat"),
    ("5-plans", "Simple plans", "Free to start.<br>No account.", "settings"),
]

# One phone drawn in SVG (same frame as the getfoss poster). The screen matches 1080x2340 captures.
def phone(img: str, cls="phone") -> str:
    cid = "c" + cls.replace(" ", "")  # ids can't contain spaces
    return f'''<svg class="{cls}" viewBox="145 34 211 427" xmlns="http://www.w3.org/2000/svg">
<defs><clipPath id="{cid}"><rect x="156" y="42" width="189" height="409.5" rx="26"/></clipPath></defs>
<g fill="#c9cacd" stroke="#6f7176" stroke-width=".8"><rect x="147.6" y="150" width="5" height="26" rx="1.5"/><rect x="348.4" y="150" width="5" height="26" rx="1.5"/><rect x="348.4" y="184" width="5" height="26" rx="1.5"/><rect x="348.4" y="226" width="5" height="40" rx="1.5"/></g>
<rect x="150" y="36" width="201" height="421.5" rx="33" fill="#d6d7da" stroke="#6f7176" stroke-width=".9"/>
<rect x="152" y="38" width="197" height="417.5" rx="31" fill="#0b0b0c"/>
<g clip-path="url(#{cid})"><image href="{img}" x="156" y="42" width="189" height="409.5" preserveAspectRatio="xMidYMin slice"/>
<rect x="156" y="42" width="189" height="24" fill="#f9f8fe"/><text x="172" y="58" font-size="9" font-weight="600" fill="#1b1b1f" font-family="G,Arial,sans-serif">9:41</text>
<g fill="#1b1b1f"><path d="M296 56.5a8 8 0 0 1 11 0l-5.5 6z"/><path d="M310 62.5h8.5v-9.5z"/><rect x="322" y="53.5" width="9" height="9" rx="2.2"/></g></g>
<circle cx="250.5" cy="53" r="4.8" fill="#0b0b0c"/><circle cx="250.5" cy="53" r="1.8" fill="#1c2433"/></svg>'''

FONTS = pathlib.Path(__file__).resolve().parents[2] / "backend" / "public" / "fonts"
faces = "".join(f'@font-face{{font-family:G;font-weight:{w};src:url("{(FONTS / f).as_uri()}")}}' for w, f in ((400, "Geist_400Regular.ttf"), (600, "Geist_600SemiBold.ttf"), (700, "Geist_700Bold.ttf")))
def lockup(size: int) -> str:
    """Brand mark + 'OpenWidget AI' wordmark set in Geist."""
    return (f'<span class="lock" style="height:{size}px;gap:{round(size*.2)}px"><img src="{mark}" style="height:{size}px">'
            f'<b style="font-size:{round(size*.62)}px">OpenWidget AI</b></span>')

BASE = faces + f'''
.lock{{display:inline-flex;align-items:center}}.lock b{{font-weight:600;letter-spacing:-.02em;color:#2b2f36;white-space:nowrap}}
*{{box-sizing:border-box;margin:0}}
html,body{{font-family:G,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}}
.phone{{filter:drop-shadow(0 30px 50px rgba(9,87,208,.28))}}'''

def render(name: str, html: str, w: int, h: int):
    page = out / f"{name}.html"
    page.write_text(f'<!doctype html><meta charset="utf-8"><style>{BASE}</style><body>{html}</body>')
    subprocess.run([CHROME, "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=1",
                    f"--window-size={w},{h}", f"--screenshot={out / (name + '.png')}", page.as_uri()], check=True, capture_output=True, timeout=90)
    page.unlink()

# 1080 x 1920 screenshots: caption on top, phone bleeding off the bottom.
for name, kicker, head, s in SLIDES:
    render(f"screenshot-{name}", f'''<style>
body{{width:1080px;height:1920px;overflow:hidden;background:linear-gradient(180deg,#eef3ff 0%,#dfe8ff 100%);position:relative}}
.top{{position:absolute;left:0;right:0;top:64px;text-align:center}}
.brandrow{{margin-bottom:36px}}
.k{{display:inline-block;font-size:30px;font-weight:600;letter-spacing:.02em;color:{BLUE};background:#fff;border-radius:99px;padding:10px 26px}}
h1{{margin-top:34px;font-size:104px;line-height:1.02;letter-spacing:-.04em;font-weight:700;color:#14213d}}
.phone{{position:absolute;width:800px;left:140px;top:560px}}
.mark{{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);height:54px;opacity:.9}}
</style><div class="top"><div class="brandrow">{lockup(76)}</div><span class="k">{kicker}</span><h1>{head}</h1></div>{phone(shot(s))}''', 1080, 1920)

# 1024 x 500 feature graphic.
render("feature-graphic", f'''<style>
body{{width:1024px;height:500px;overflow:hidden;background:linear-gradient(120deg,#f3f6ff 0%,#dbe6ff 100%);position:relative}}
.logo{{position:absolute;left:64px;top:60px}}
h1{{position:absolute;left:64px;top:170px;width:520px;font-size:58px;line-height:1.04;letter-spacing:-.035em;font-weight:700;color:#14213d}}
h1 b{{color:{BLUE}}}
p{{position:absolute;left:66px;top:352px;width:470px;font-size:23px;line-height:1.35;color:#4a5878}}
.pill{{position:absolute;left:66px;top:424px;font-size:19px;font-weight:600;color:{BLUE};background:#fff;border-radius:99px;padding:8px 20px}}
.p1{{position:absolute;width:206px;left:598px;top:42px}}
.p2{{position:absolute;width:206px;left:812px;top:42px}}
</style><div class="logo">{lockup(64)}</div><h1>Build your<br><b>own widget.</b></h1>
<p>Describe it and AI builds it, or start from free templates. No account needed.</p>
{phone(shot("build"), "phone p1")}{phone(shot("widgets"), "phone p2")}''', 1024, 500)
print("done:", sorted(p.name for p in out.glob("*.png")))
