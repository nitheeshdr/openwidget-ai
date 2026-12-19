import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { app } from "@/lib/site";

export const ogSize = { width: 1200, height: 630 };

/** The share card for links to the site: brand, headline and the app's own screens. */
export async function ogImage() {
  const font = (f: string) => readFile(path.join(process.cwd(), "public/fonts", f));
  const [bold, semi, build, widgets] = await Promise.all([
    font("Geist_700Bold.ttf"), font("Geist_600SemiBold.ttf"),
    readFile(path.join(process.cwd(), "public/screens/build.jpg")), readFile(path.join(process.cwd(), "public/screens/widgets.jpg")),
  ]);
  const src = (b: Buffer) => `data:image/jpeg;base64,${b.toString("base64")}`;
  const phone = (img: string, left: number, top: number) => (
    <div style={{ position: "absolute", left, top, width: 250, height: 540, borderRadius: 38, background: "#0b0b0c", padding: 8, display: "flex", boxShadow: "0 30px 60px rgba(9,87,208,.25)" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} width={234} height={524} style={{ borderRadius: 30, objectFit: "cover", objectPosition: "top" }} alt="" />
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "linear-gradient(120deg,#fbfcff,#dfe9ff)", fontFamily: "Geist" }}>
        <div style={{ position: "absolute", left: 72, top: 70, display: "flex", fontSize: 34, fontWeight: 600, color: "#2b2f36" }}>{app.name}</div>
        <div style={{ position: "absolute", left: 72, top: 200, display: "flex", flexDirection: "column", fontSize: 92, lineHeight: 1.02, fontWeight: 700, color: "#14213d", letterSpacing: -3 }}>
          <span>Build your</span>
          <span style={{ color: "#0957D0" }}>own widgets.</span>
        </div>
        <div style={{ position: "absolute", left: 72, top: 440, width: 520, display: "flex", fontSize: 28, lineHeight: 1.35, color: "#4a5878" }}>
          Describe it and AI builds it. Free, open source, no account.
        </div>
        <div style={{ position: "absolute", left: 72, bottom: 54, display: "flex", fontSize: 24, fontWeight: 600, color: "#0957D0" }}>widget.setups.works</div>
        {phone(src(build), 700, 60)}
        {phone(src(widgets), 940, 130)}
      </div>
    ),
    { ...ogSize, fonts: [{ name: "Geist", data: bold, weight: 700 }, { name: "Geist", data: semi, weight: 600 }] },
  );
}
