import { ogImage, ogSize } from "./og";

export const alt = "OpenWidget AI: build your own widgets";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";

export default function Image() {
  void ogSize;
  return ogImage();
}
