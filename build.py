#!/usr/bin/env python3
"""ball-battle.html を src/ から組み立てる。

  python3 build.py                     # ball-battle.html を作る
  python3 build.py --fragment OUT.html # 加えて <html>/<head>/<body> を含まない断片版も書き出す

- src/index.html の <!--STYLE--> に src/style.css を、<!--ART--> に assets/ の画像（base64）を、
  <!--SCRIPT--> に src/js/*.js（ファイル名順）を1つの即時関数にまとめて差し込む。
- <!--BODY--> より前が <head>、後ろが <body> の中身になる。
- 出来上がる ball-battle.html は画像も全部入りの1ファイルなので、そのままブラウザで開ける。
"""
import base64
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"

# キャラ画像（ART.<key> として埋め込む）
ART = {
    "hitori": "assets/denshi_hitori.png",
    "hitoriAttack": "assets/denshi_hitori_attack.png",
    "fuuka": "assets/tsukishima_fuuka.jpg",
    "fuukaCut": "assets/tsukishima_fuuka_cut.webp",
}
MIME = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}


def art_script() -> str:
    lines = ["<script>", "// キャラ画像（assets/ から build.py が埋め込み）", "const ART={};"]
    for key, rel in ART.items():
        p = ROOT / rel
        b64 = base64.b64encode(p.read_bytes()).decode()
        lines.append(f"ART.{key}='data:{MIME[p.suffix.lower()]};base64,{b64}';")
    lines.append("</script>")
    return "\n".join(lines)


def main() -> None:
    template = (SRC / "index.html").read_text(encoding="utf-8")
    head, body = template.split("<!--BODY-->")
    css = (SRC / "style.css").read_text(encoding="utf-8")
    js_parts = []
    for f in sorted((SRC / "js").glob("*.js")):
        js_parts.append(f"// ===== {f.name} =====\n" + f.read_text(encoding="utf-8"))
    js = "<script>\n(()=>{\n\"use strict\";\n" + "\n".join(js_parts) + "\n})();\n</script>"
    head = head.replace("<!--STYLE-->", "<style>\n" + css + "</style>")
    body = body.replace("<!--ART-->", art_script()).replace("<!--SCRIPT-->", js)
    full = ("<!doctype html>\n<html lang=\"ja\">\n<head>\n<meta charset=\"utf-8\">\n"
            "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">\n"
            + head + "</head>\n<body>\n" + body + "</body>\n</html>\n")
    (ROOT / "ball-battle.html").write_text(full, encoding="utf-8")
    print(f"ball-battle.html: {len(full)//1024} KB")
    if "--fragment" in sys.argv:
        out = pathlib.Path(sys.argv[sys.argv.index("--fragment") + 1])
        out.write_text(head + body, encoding="utf-8")
        print(f"{out}: fragment")


if __name__ == "__main__":
    main()
