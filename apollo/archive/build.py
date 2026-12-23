"""3D(apollo/index.html)に入っている公演と公式リンクを、ARCHIVE 用の data/*.json に書き出す。
3D の公演データを直したら動かす:  python -I -X utf8 apollo/archive/build.py"""
import json, pathlib, re
here = pathlib.Path(__file__).resolve().parent
src = (here.parent / "index.html").read_text(encoding="utf-8")
for name, out in (("EVENTS", "events"), ("LINKS", "links")):
    key = f"const {name} = "
    data, _ = json.JSONDecoder().raw_decode(src[src.index(key) + len(key):])
    if name == "EVENTS":   # 出演者名の頭に混じった告知文(【出演者変更有】など)を外す
        for e in data:
            e["b"] = [b for b in (re.sub(r"^(?:【[^】]*】|第[一二三四五六七八九十\d]+弾(?:アーティスト|出演者)?発表[\s:：]*)+", "", x).strip() for x in e["b"]) if b]
    rows = ("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False, separators=(",", ":")) for e in data) + "\n]\n"
            if isinstance(data, list) else json.dumps(data, ensure_ascii=False, indent=0) + "\n")
    (here / "data" / f"{out}.json").write_text(rows, encoding="utf-8", newline="\n")
    print(out, len(data))
