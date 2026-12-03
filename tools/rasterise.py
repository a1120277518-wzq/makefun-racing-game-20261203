#!/usr/bin/env python3
"""Rasterise draw ops recorded by tools/render-shots.mjs into screenshots/*.jpg."""
import json, math, os, re
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), "..")
W, H = 1280, 800

def parse_color(c):
    if isinstance(c, dict):  # gradient: use middle stop as flat colour
        return parse_color(c["stops"][len(c["stops"]) // 2][1])
    m = re.match(r"rgba?\(([^)]+)\)", c)
    if m:
        parts = [float(p) for p in m.group(1).split(",")]
        a = int(parts[3] * 255) if len(parts) > 3 else 255
        return (int(parts[0]), int(parts[1]), int(parts[2]), a)
    c = c.lstrip("#")
    if len(c) == 3:
        c = "".join(ch * 2 for ch in c)
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)

def font(size, bold):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    for d in ("/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/truetype/liberation"):
        p = os.path.join(d, name)
        if os.path.exists(p):
            return ImageFont.truetype(p, int(size))
    return ImageFont.load_default()

def stroke_polyline(draw, pts, color, width, dash):
    if len(pts) < 2:
        return
    if not dash:
        draw.line(pts, fill=color, width=max(1, int(width)), joint="curve")
        # round caps/joins
        r = width / 2
        for x, y in pts[:: max(1, len(pts) // 60)]:
            draw.ellipse([x - r, y - r, x + r, y + r], fill=color)
        return
    # dashed: walk segments
    on, off = dash[0], dash[1] if len(dash) > 1 else dash[0]
    dist = 0.0
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        seg = math.hypot(x1 - x0, y1 - y0)
        t = 0.0
        while t < seg:
            phase = (dist + t) % (on + off)
            step = min(seg - t, (on - phase) if phase < on else (on + off - phase))
            if phase < on:
                a = (x0 + (x1 - x0) * t / seg, y0 + (y1 - y0) * t / seg)
                b = (x0 + (x1 - x0) * (t + step) / seg, y0 + (y1 - y0) * (t + step) / seg)
                draw.line([a, b], fill=color, width=max(1, int(width)))
                r = width / 2
                draw.ellipse([a[0] - r, a[1] - r, a[0] + r, a[1] + r], fill=color)
            t += step
        dist += seg

for shot in ("title", "grid", "race", "finish"):
    ops = json.load(open(os.path.join(ROOT, "tools/.ops", shot + ".json")))
    img = Image.new("RGBA", (W, H), (16, 36, 62, 255))
    for op in ops:
        overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        color = parse_color(op["color"])
        if op["t"] == "fill":
            for sub in op["path"]:
                if len(sub) >= 3:
                    draw.polygon([tuple(p) for p in sub], fill=color)
        elif op["t"] == "stroke":
            for sub in op["path"]:
                stroke_polyline(draw, [tuple(p) for p in sub], color, op["width"], op.get("dash"))
        elif op["t"] == "text":
            f = font(op["size"], op["bold"])
            anchor = {"left": "la", "center": "ma", "right": "ra"}[op["align"]]
            # canvas fillText y is baseline; PIL anchor 'a' is ascender top -> shift
            draw.text((op["at"][0], op["at"][1] - op["size"] * 0.82), op["text"],
                      font=f, fill=color, anchor=anchor[0] + "a")
        img = Image.alpha_composite(img, overlay)
    img = img.convert("RGB")
    out = os.path.join(ROOT, "screenshots", shot + ".jpg")
    img.save(out, quality=86)
    print(out, os.path.getsize(out), "bytes")
