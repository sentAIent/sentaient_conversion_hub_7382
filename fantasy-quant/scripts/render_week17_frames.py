#!/usr/bin/env python3
"""
Fast 1080p 24fps Studio Broadcast Frame Compositor for FantasyQuant Week 17 Demo.
Reads manifest.json produced by render-week17-demo-video.mjs and pipes raw RGB24
frames straight into ffmpeg-static for H.264/AAC MP4 encoding.
"""

import json
import math
import subprocess
import sys
import textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

W = 1920
H = 1080


def load_font(path_candidates, size):
    for p in path_candidates:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


FONT_BOLD_CANDIDATES = [
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
    "/System/Library/Fonts/SFNS.ttf",
]
FONT_REG_CANDIDATES = [
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
    "/System/Library/Fonts/SFNS.ttf",
]
FONT_MONO_CANDIDATES = [
    "/System/Library/Fonts/Menlo.ttc",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
]

FONT_BRAND = load_font(FONT_BOLD_CANDIDATES, 22)
FONT_SUBBRAND = load_font(FONT_MONO_CANDIDATES, 13)
FONT_PILL = load_font(FONT_MONO_CANDIDATES, 13)
FONT_CLOCK = load_font(FONT_MONO_CANDIDATES, 16)
FONT_SPK_NAME = load_font(FONT_BOLD_CANDIDATES, 25)
FONT_SPK_BADGE = load_font(FONT_MONO_CANDIDATES, 13)
FONT_SPK_CRED = load_font(FONT_REG_CANDIDATES, 14)
FONT_COHOST_NAME = load_font(FONT_BOLD_CANDIDATES, 17)
FONT_COHOST_ROLE = load_font(FONT_MONO_CANDIDATES, 11)
FONT_COHOST_STATE = load_font(FONT_MONO_CANDIDATES, 11)
FONT_CAP_TAG = load_font(FONT_MONO_CANDIDATES, 14)
FONT_CAP_TEXT = load_font(FONT_BOLD_CANDIDATES, 25)
FONT_TICKER = load_font(FONT_MONO_CANDIDATES, 20)
FONT_ONAIR = load_font(FONT_MONO_CANDIDATES, 13)
FONT_DISC_TITLE = load_font(FONT_BOLD_CANDIDATES, 42)
FONT_DISC_BODY = load_font(FONT_BOLD_CANDIDATES, 32)
FONT_DISC_FOOT = load_font(FONT_MONO_CANDIDATES, 16)


def build_disclaimer_card(title, lines):
    """Renders an iconic pure-black South Park-style TV fictional characters disclaimer card."""
    card = Image.new("RGB", (W, H), (0, 0, 0))
    d = ImageDraw.Draw(card)
    y_blocks = []
    if title:
        y_blocks.append(("title", title, FONT_DISC_TITLE, 34))
    for ln in lines:
        for wrapped in textwrap.wrap(ln, width=54):
            y_blocks.append(("body", wrapped, FONT_DISC_BODY, 14))
        y_blocks.append(("gap", "", FONT_DISC_BODY, 28))

    total_h = sum(
        (d.textbbox((0, 0), txt, font=fnt)[3] - d.textbbox((0, 0), txt, font=fnt)[1]) + pad
        if kind != "gap"
        else pad
        for kind, txt, fnt, pad in y_blocks
    )
    y = max(110, (H - total_h) // 2 - 12)
    for kind, txt, fnt, pad in y_blocks:
        if kind == "gap":
            y += pad
            continue
        bb = d.textbbox((0, 0), txt, font=fnt)
        tw = bb[2] - bb[0]
        th = bb[3] - bb[1]
        color = (255, 255, 255) if kind == "body" else (245, 245, 245)
        d.text(((W - tw) // 2, y), txt, font=fnt, fill=color)
        y += th + pad

    foot = "FANTASYQUANT  ·  MAYA SPORTS NETWORK  ·  ALL CHARACTERS PURELY IMAGINARY"
    fb = d.textbbox((0, 0), foot, font=FONT_DISC_FOOT)
    d.text(((W - (fb[2] - fb[0])) // 2, H - 72), foot, font=FONT_DISC_FOOT, fill=(115, 115, 115))
    return card


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def fmt_clock(sec):
    sec = max(0, int(sec))
    return f"{sec // 60:02d}:{sec % 60:02d}"


def build_rounded_mask(size, radius):
    mask = Image.new("L", size, 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255)
    return mask


def build_circle_mask(size):
    mask = Image.new("L", size, 0)
    d = ImageDraw.Draw(mask)
    d.ellipse((0, 0, size[0] - 1, size[1] - 1), fill=255)
    return mask


def paginate_turn_caption(word_timings, max_words_per_chunk=16):
    """Groups word timings into crisp 2-line readable subtitle pages."""
    if not word_timings:
        return []
    chunks = []
    cur = []
    for wt in word_timings:
        cur.append(wt)
        ends_sent = wt["w"].endswith((".", "!", "?"))
        if len(cur) >= max_words_per_chunk or (ends_sent and len(cur) >= 7):
            chunks.append({
                "start": cur[0]["start"],
                "end": cur[-1]["end"],
                "text": " ".join(x["w"] for x in cur),
            })
            cur = []
    if cur:
        chunks.append({
            "start": cur[0]["start"],
            "end": cur[-1]["end"],
            "text": " ".join(x["w"] for x in cur),
        })
    return chunks


def render_ticker_strip(ticker_text):
    """Pre-renders one seamless looping ticker image strip for ultra-fast slicing."""
    dummy = Image.new("RGB", (64, 64))
    d = ImageDraw.Draw(dummy)
    bbox = d.textbbox((0, 0), ticker_text, font=FONT_TICKER)
    tw = max(1920, int(bbox[2] - bbox[0]) + 40)
    strip = Image.new("RGB", (tw * 2, 62), (7, 13, 28))
    ds = ImageDraw.Draw(strip)
    ds.text((0, 19), ticker_text, font=FONT_TICKER, fill=(226, 232, 240))
    ds.text((tw, 19), ticker_text, font=FONT_TICKER, fill=(226, 232, 240))
    return strip, tw


def build_base_backdrop():
    """Creates the static deep studio background frame (1920x1080)."""
    base = Image.new("RGB", (W, H), (5, 10, 22))
    d = ImageDraw.Draw(base)
    # Subtle studio ambient gradient bands
    for y in range(0, H, 4):
        frac = y / H
        r = int(5 + 4 * (1 - abs(frac - 0.35)))
        g = int(10 + 10 * (1 - abs(frac - 0.3)))
        b = int(22 + 16 * (1 - abs(frac - 0.25)))
        d.rectangle((0, y, W, y + 4), fill=(r, g, b))
    # Top header bar container
    d.rectangle((0, 0, W, 68), fill=(7, 13, 28))
    d.rectangle((0, 66, W, 69), fill=(6, 182, 212))
    # Brand lockup
    d.rounded_rectangle((24, 15, 62, 53), radius=9, fill=(6, 182, 212))
    d.text((31, 21), "FQ", font=FONT_BRAND, fill=(4, 18, 31))
    d.text((74, 14), "FANTASYQUANT", font=FONT_BRAND, fill=(248, 250, 252))
    d.text((75, 41), "MAYA SPORTS NETWORK · WEEK 17", font=FONT_SUBBRAND, fill=(56, 189, 248))
    # Bottom ticker bar top accent line + label badge area
    d.rectangle((0, 996, W, 998), fill=(16, 185, 129))
    d.rectangle((0, 998, W, 1080), fill=(7, 13, 28))
    return base


def main():
    if len(sys.argv) < 2:
        raise SystemExit("Usage: render_week17_frames.py <manifest.json>")

    manifest_path = Path(sys.argv[1])
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    fps = int(manifest["fps"])
    total_frames = int(manifest["totalFrames"])
    total_dur = float(manifest["totalDurationSec"])
    master_wav = manifest["masterWav"]
    out_mp4 = manifest["outMp4"]
    ffmpeg_bin = manifest["ffmpegPath"]
    avatars = manifest["avatars"]
    chapters = manifest["chapters"]
    turns = manifest["turns"]
    energies = manifest["frameEnergies"]
    ticker_text = manifest["tickerText"]
    disclaimer_sec = float(manifest.get("disclaimerSec", 0.0))
    disclaimer_obj = manifest.get("disclaimer") or {}
    disclaimer_lines = disclaimer_obj.get("lines") or []
    disclaimer_frame = (
        build_disclaimer_card(disclaimer_obj.get("title", "FICTIONAL CHARACTERS DISCLOSURE"), disclaimer_lines)
        if disclaimer_sec > 0 and disclaimer_lines
        else None
    )

    avatar_map = {a["id"]: a for a in avatars}

    # Pre-load & crop portraits (large spotlight + small co-host circle)
    spot_size = (312, 312)
    spot_mask = build_rounded_mask(spot_size, 22)
    use_compact_cohosts = len(avatars) >= 5
    mini_size = (60, 60) if use_compact_cohosts else (72, 72)
    mini_mask = build_circle_mask(mini_size)
    portraits_hi = {}
    portraits_mini = {}
    for a in avatars:
        img = Image.open(a["portrait"]).convert("RGB")
        iw, ih = img.size
        # Trim the thin black bar along the bottom edge of Maya 3D avatar thumbnails
        img = img.crop((0, 0, iw, int(ih * 0.90)))
        # Crop slightly toward upper-center so head & shoulders sit cleanly in frame
        img_spot = ImageOps.fit(img, spot_size, centering=(0.5, 0.24), method=Image.Resampling.LANCZOS)
        portraits_hi[a["id"]] = img_spot
        img_mini = ImageOps.fit(img, mini_size, centering=(0.5, 0.20), method=Image.Resampling.LANCZOS)
        portraits_mini[a["id"]] = img_mini

    # Pre-load chapter data wall plates (1404x744)
    plates = [Image.open(ch["platePath"]).convert("RGB") for ch in chapters]

    # Pre-paginate captions per turn
    for t in turns:
        t["captionPages"] = paginate_turn_caption(t["wordTimings"], max_words_per_chunk=16)

    base_bg = build_base_backdrop()
    ticker_strip, ticker_loop_w = render_ticker_strip(ticker_text)
    total_clock_str = fmt_clock(total_dur)

    # Pre-compute header chapter pill geometry (with start timestamps, clear margin before clock)
    pill_x0 = 468
    pill_w = 200
    pill_gap = 10

    # Launch ffmpeg pipe for raw RGB24 -> H.264/AAC MP4 (with optional native MP4 chapters)
    chapters_ffmeta = manifest.get("chaptersFfmetaPath")
    has_chapters_meta = bool(chapters_ffmeta and Path(chapters_ffmeta).exists())
    ffmpeg_cmd = [
        ffmpeg_bin,
        "-loglevel", "warning",
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}",
        "-r", str(fps),
        "-i", "-",
        "-i", master_wav,
    ]
    if has_chapters_meta:
        ffmpeg_cmd.extend(["-i", chapters_ffmeta, "-map", "0:v:0", "-map", "1:a:0", "-map_metadata", "2", "-map_chapters", "2"])
    ffmpeg_cmd.extend([
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "48000",
        "-shortest",
        "-movflags", "+faststart",
        out_mp4,
    ])
    ffmpeg_log_path = manifest_path.parent / "ffmpeg_encode.log"
    ffmpeg_log_fp = open(ffmpeg_log_path, "wb")
    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stderr=ffmpeg_log_fp)

    # Cache static layer per (ch_idx, spk_id) so 8,141 frames composite cleanly & ~3x faster
    static_cache = {}
    card_x0, card_y0, card_x1, card_y1 = 24, 84, 468, 594
    px0, py0 = card_x0 + 66, card_y0 + 48

    def get_static_frame(ch_idx, spk_id):
        key = (ch_idx, spk_id)
        cached = static_cache.get(key)
        if cached is not None:
            return cached
        spk = avatar_map[spk_id]
        spk_rgb = hex_to_rgb(spk["accent"])
        sframe = base_bg.copy()
        sdraw = ImageDraw.Draw(sframe)

        # Header timestamped chapter pills
        for ci, ch in enumerate(chapters):
            px = pill_x0 + ci * (pill_w + pill_gap)
            is_cur = (ci == ch_idx)
            is_done = (ci < ch_idx)
            if is_cur:
                sdraw.rounded_rectangle((px, 18, px + pill_w, 50), radius=16, fill=spk_rgb, outline=spk_rgb, width=1)
                tf = (4, 18, 31)
            elif is_done:
                sdraw.rounded_rectangle((px, 18, px + pill_w, 50), radius=16, fill=(14, 45, 58), outline=(56, 189, 248), width=1)
                tf = (186, 230, 253)
            else:
                sdraw.rounded_rectangle((px, 18, px + pill_w, 50), radius=16, fill=(15, 23, 42), outline=(51, 65, 85), width=1)
                tf = (148, 163, 184)
            label = f"{fmt_clock(ch['startSec'])} · {ch['pill']}"
            bb = sdraw.textbbox((0, 0), label, font=FONT_PILL)
            lw = bb[2] - bb[0]
            sdraw.text((px + (pill_w - lw) // 2, 26), label, font=FONT_PILL, fill=tf)

        # Static Left Column card body + rock-steady Maya portrait
        sdraw.rounded_rectangle((card_x0, card_y0, card_x1, card_y1), radius=18, fill=(10, 18, 36), outline=spk_rgb, width=2)
        sframe.paste(portraits_hi[spk_id], (px0, py0), spot_mask)

        # Speaker identity text
        nm = spk["name"]
        nb = sdraw.textbbox((0, 0), nm, font=FONT_SPK_NAME)
        sdraw.text((card_x0 + (444 - (nb[2] - nb[0])) // 2, card_y0 + 416), nm, font=FONT_SPK_NAME, fill=(248, 250, 252))

        bd = spk["badge"]
        bb = sdraw.textbbox((0, 0), bd, font=FONT_SPK_BADGE)
        bw = bb[2] - bb[0] + 26
        bx0 = card_x0 + (444 - bw) // 2
        sdraw.rounded_rectangle((bx0, card_y0 + 448, bx0 + bw, card_y0 + 471), radius=11, fill=(15, 23, 42), outline=spk_rgb, width=1)
        sdraw.text((bx0 + 13, card_y0 + 452), bd, font=FONT_SPK_BADGE, fill=spk_rgb)

        cr = spk["credentials"]
        cb = sdraw.textbbox((0, 0), cr, font=FONT_SPK_CRED)
        sdraw.text((card_x0 + (444 - (cb[2] - cb[0])) // 2, card_y0 + 480), cr, font=FONT_SPK_CRED, fill=(148, 163, 184))

        # Co-Host Panel Cards (supports 3 or 4 co-hosts cleanly above the ticker at y=998)
        others = [a for a in avatars if a["id"] != spk_id]
        if use_compact_cohosts:
            for oi, co in enumerate(others):
                cy0 = 608 + oi * 93
                cy1 = cy0 + 85
                co_rgb = hex_to_rgb(co["accent"])
                sdraw.rounded_rectangle((24, cy0, 468, cy1), radius=12, fill=(10, 17, 34), outline=(30, 58, 95), width=1)
                sdraw.rectangle((24, cy0 + 12, 30, cy1 - 12), fill=co_rgb)
                sframe.paste(portraits_mini[co["id"]], (42, cy0 + 12), mini_mask)
                sdraw.ellipse((40, cy0 + 10, 104, cy0 + 74), outline=co_rgb, width=2)
                sdraw.text((120, cy0 + 14), co["name"], font=FONT_COHOST_NAME, fill=(241, 245, 249))
                sdraw.text((120, cy0 + 38), co["badge"], font=FONT_COHOST_ROLE, fill=co_rgb)
                sdraw.ellipse((120, cy0 + 60, 128, cy0 + 68), fill=(52, 211, 153))
                sdraw.text((135, cy0 + 57), "ON DESK · LISTENING", font=FONT_COHOST_STATE, fill=(148, 163, 184))
        else:
            for oi, co in enumerate(others):
                cy0 = 612 + oi * 122
                cy1 = cy0 + 108
                co_rgb = hex_to_rgb(co["accent"])
                sdraw.rounded_rectangle((24, cy0, 468, cy1), radius=14, fill=(10, 17, 34), outline=(30, 58, 95), width=1)
                sdraw.rectangle((24, cy0 + 16, 30, cy1 - 16), fill=co_rgb)
                sframe.paste(portraits_mini[co["id"]], (44, cy0 + 18), mini_mask)
                sdraw.ellipse((42, cy0 + 16, 118, cy0 + 92), outline=co_rgb, width=2)
                sdraw.text((134, cy0 + 24), co["name"], font=FONT_COHOST_NAME, fill=(241, 245, 249))
                sdraw.text((134, cy0 + 50), co["badge"], font=FONT_COHOST_ROLE, fill=co_rgb)
                sdraw.ellipse((134, cy0 + 74, 142, cy0 + 82), fill=(52, 211, 153))
                sdraw.text((149, cy0 + 71), "ON DESK · LISTENING", font=FONT_COHOST_STATE, fill=(148, 163, 184))

        # Chapter Data Wall Plate (1404x744)
        sframe.paste(plates[ch_idx], (492, 84))

        # Lower-Third Caption Shell + Speaker Tag
        sdraw.rounded_rectangle((492, 844, 1896, 976), radius=14, fill=(9, 17, 34), outline=spk_rgb, width=2)
        sdraw.rectangle((492, 844, 502, 976), fill=spk_rgb)
        tag = f"{spk['name'].upper()}  ·  {spk['badge']}"
        sdraw.text((522, 856), tag, font=FONT_CAP_TAG, fill=spk_rgb)

        # Left pinned ticker header badge
        sdraw.rectangle((0, 998, 210, 1080), fill=(16, 185, 129))
        sdraw.text((22, 1021), "WEEK 17 WIRE", font=FONT_BRAND, fill=(4, 18, 31))
        sdraw.text((24, 1048), "ALL 16 GAMES LIVE", font=FONT_SUBBRAND, fill=(6, 44, 34))

        static_cache[key] = sframe
        return sframe

    # Pointer caches for fast sequential lookup
    turn_idx_ptr = 0
    num_turns = len(turns)

    print(f"[Compositor] Encoding {total_frames} frames ({total_dur:.2f}s @ {fps}fps) -> {out_mp4}", flush=True)
    for f in range(total_frames):
        t = f / fps
        if disclaimer_frame is not None and t < disclaimer_sec:
            proc.stdin.write(disclaimer_frame.tobytes())
            if (f + 1) % 300 == 0 or f == total_frames - 1:
                pct = (f + 1) / total_frames * 100
                print(f"[Compositor] {f + 1}/{total_frames} frames ({pct:.1f}%)", flush=True)
            continue
        energy = float(energies[f]) if f < len(energies) else 0.0

        # Resolve active turn (hold last turn during outro pad)
        while turn_idx_ptr < num_turns - 1 and t >= turns[turn_idx_ptr]["endSec"]:
            turn_idx_ptr += 1
        active_turn = turns[turn_idx_ptr]
        is_speaking_now = (active_turn["startSec"] <= t <= active_turn["endSec"]) and (energy > 0.05)

        ch_idx = active_turn["chapterIdx"]
        spk_id = active_turn["speakerId"]
        spk = avatar_map[spk_id]
        spk_rgb = hex_to_rgb(spk["accent"])

        frame = get_static_frame(ch_idx, spk_id).copy()
        draw = ImageDraw.Draw(frame)

        # ---- 1. Dynamic Header: LIVE pulse dot & clock ----
        live_pulse = 0.55 + 0.45 * math.sin(t * 5.2)
        dot_color = (int(239 * live_pulse + 80 * (1 - live_pulse)), 48, 60)
        draw.rounded_rectangle((365, 20, 444, 48), radius=14, fill=(69, 10, 10), outline=(239, 68, 68), width=1)
        draw.ellipse((377, 29, 387, 39), fill=dot_color)
        draw.text((394, 26), "LIVE", font=FONT_ONAIR, fill=(254, 202, 202))

        clock_str = f"{fmt_clock(t)} / {total_clock_str}"
        draw.text((W - 180, 25), clock_str, font=FONT_CLOCK, fill=(203, 213, 225))

        # ---- 2. Dynamic Spotlight: Outer glow ring, ON AIR pill, 20-bar EQ ----
        glow_col = tuple(min(255, int(c * (0.55 + 0.45 * energy))) for c in spk_rgb)
        draw.rounded_rectangle((card_x0 - 2, card_y0 - 2, card_x1 + 2, card_y1 + 2), radius=20, outline=glow_col, width=3)
        draw.rounded_rectangle((card_x0 + 18, card_y0 + 14, card_x0 + 112, card_y0 + 40), radius=13, fill=(12, 24, 44), outline=spk_rgb, width=1)
        draw.ellipse((card_x0 + 28, card_y0 + 22, card_x0 + 38, card_y0 + 32), fill=spk_rgb if is_speaking_now else (100, 116, 139))
        draw.text((card_x0 + 45, card_y0 + 19), "ON AIR" if is_speaking_now else "READY", font=FONT_ONAIR, fill=(248, 250, 252))
        draw.rounded_rectangle((px0 - 4, py0 - 4, px0 + spot_size[0] + 4, py0 + spot_size[1] + 4), radius=24, outline=glow_col, width=3)

        # 20-bar animated voice spectrum equalizer directly under portrait
        eq_x0 = card_x0 + 65
        eq_y_mid = py0 + spot_size[1] + 28
        eq_bars = 20
        bar_w = 10
        bar_gap = 6
        for bi in range(eq_bars):
            phase = math.sin(t * 14.0 + bi * 0.72) * 0.5 + 0.5
            env_shape = 1.0 - abs(bi - (eq_bars - 1) / 2) / (eq_bars / 2) * 0.45
            amp = (0.14 + 0.86 * energy * (0.45 + 0.55 * phase) * env_shape) if is_speaking_now else (0.12 + 0.06 * phase)
            bh = max(4, int(amp * 32))
            bx = eq_x0 + bi * (bar_w + bar_gap)
            draw.rounded_rectangle((bx, eq_y_mid - bh // 2, bx + bar_w, eq_y_mid + bh // 2), radius=3, fill=spk_rgb if is_speaking_now else (51, 65, 85))

        # ---- 3. Dynamic Caption Text ----
        pages = active_turn["captionPages"]
        cur_page = pages[0]["text"] if pages else active_turn["text"]
        for pg in pages:
            if t >= pg["start"]:
                cur_page = pg["text"]
        wrapped = textwrap.wrap(cur_page, width=74)[:2]
        for li, line in enumerate(wrapped):
            draw.text((522, 886 + li * 36), line, font=FONT_CAP_TEXT, fill=(248, 250, 252))

        # ---- 4. Dynamic Bottom Scrolling Scoreboard Ticker ----
        scroll_x = int(f * 3.0) % ticker_loop_w
        ticker_crop = ticker_strip.crop((scroll_x, 0, scroll_x + (W - 210), 62))
        frame.paste(ticker_crop, (210, 1008))

        proc.stdin.write(frame.tobytes())
        if (f + 1) % 300 == 0 or f == total_frames - 1:
            pct = (f + 1) / total_frames * 100
            print(f"[Compositor] {f + 1}/{total_frames} frames ({pct:.1f}%)", flush=True)

    proc.stdin.close()
    ret = proc.wait()
    ffmpeg_log_fp.close()
    if ret != 0:
        stderr_out = ffmpeg_log_path.read_text(encoding="utf-8", errors="ignore")
        sys.stderr.write(stderr_out[-1500:] + "\n")
        raise SystemExit(f"ffmpeg failed with exit code {ret}")
    print("[Compositor] MP4 encode finished cleanly!", flush=True)


if __name__ == "__main__":
    main()
