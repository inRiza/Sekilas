"""Ekspor akun demo ke fe/public/demo: snapshot respons API + video, frame, dan aset 3D.

FE memakai snapshot ini saat "Lihat akun demo" dipilih, sehingga demo jalan tanpa backend
(misalnya di Vercel). Hanya membaca DB; mode terverifikasi menjalankan ulang agen (memanggil LLM).

    cd be && PYTHONPATH=. uv run python scripts/export_demo.py ../fe/public/demo --verified
"""
import itertools, json, pathlib, re, sys, urllib.request
from fastapi.testclient import TestClient
from app.main import app

UID = "1ca43af6-63dd-4e43-9bf6-0ab0d24393ba"
BIZ = "biz_1ca43af663dd"
AIDS = ["anl_f87983ca7730", "anl_956f1a5403db"]  # yang sudah selesai; urutan = terbaru dulu
OUT = pathlib.Path(sys.argv[1])
VERIFIED = "--verified" in sys.argv
c = TestClient(app)
H = {"X-User-Id": UID}


def get(path):
    r = c.get(f"/api/v1{path}", headers=H)
    r.raise_for_status()
    return r.json()


def download(url, rel):
    dest = OUT / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        urllib.request.urlretrieve(url, dest)
    print("  aset", rel, dest.stat().st_size)
    return f"/demo/{rel}"


api = {}
biz = get(f"/businesses/{BIZ}")
biz["primary_analysis_id"] = AIDS[0]
analyses = [a for a in get(f"/businesses/{BIZ}/analyses") if a["id"] in AIDS]
analyses.sort(key=lambda a: AIDS.index(a["id"]))
api["/businesses"] = [biz]
api[f"/businesses/{BIZ}"] = biz
api[f"/businesses/{BIZ}/analyses"] = analyses
api["/analyses"] = analyses

whatif = {}
for aid in AIDS:
    print(aid)
    api[f"/analyses/{aid}"] = next(a for a in analyses if a["id"] == aid)
    for sub in ["/context", "/video/processing", "/simulation", "/simulation/agents", "/measurement-plan"]:
        api[f"/analyses/{aid}{sub}"] = get(f"/analyses/{aid}{sub}")
    dash = get(f"/analyses/{aid}/dashboard?require_existing=true")
    api[f"/analyses/{aid}/dashboard?require_existing=true"] = dash

    video = get(f"/analyses/{aid}/video")
    ext = pathlib.Path(video["storage_key"]).suffix
    video["public_url"] = download(video["public_url"], f"{aid}/video{ext}")
    api[f"/analyses/{aid}/video"] = video

    transcript = get(f"/analyses/{aid}/transcript")
    for seg in transcript:
        keys = []
        for i, u in enumerate(seg.get("frame_keys") or []):
            name = re.sub(r"\?.*$", "", u).rsplit("/", 1)[-1]
            keys.append(download(u, f"{aid}/frames/{name}"))
        seg["frame_keys"] = keys
    api[f"/analyses/{aid}/transcript"] = transcript

    twin = get(f"/analyses/{aid}/twin")
    assets = twin.get("assets") or {}
    for field in ("splat_url", "ply_url"):
        u = assets.get(field)
        if not u:
            continue
        name = u.rsplit("/", 1)[-1]
        stem = name.rsplit(".", 1)[0]
        base = u.rsplit("/", 1)[0]
        assets[field] = download(u, f"{aid}/twin/{name}")
        for sib in (".json", ".path.json"):
            try:
                download(f"{base}/{stem}{sib}", f"{aid}/twin/{stem}{sib}")
            except Exception as exc:  # pendamping opsional
                print("  (tanpa", stem + sib, exc, ")")
    api[f"/analyses/{aid}/twin"] = twin

    rec_ids = [r["id"] for r in dash.get("recommendations") or []]
    modes = ["estimasi_cepat"] + (["terverifikasi_simulasi"] if VERIFIED else [])
    whatif[aid] = {}
    for mode in modes:
        whatif[aid][mode] = {}
        for n in range(len(rec_ids) + 1):
            for combo in itertools.combinations(rec_ids, n):
                if mode == "terverifikasi_simulasi" and not combo:
                    continue
                for _ in range(3):  # LLM kadang membalas 502; ulangi
                    r = c.post(f"/api/v1/analyses/{aid}/dashboard/what-if", headers=H,
                               json={"checked_recommendation_ids": list(combo), "mode": mode})
                    print("  what-if", mode, combo, r.status_code)
                    if r.status_code == 200:
                        break
                if r.status_code == 200:
                    whatif[aid][mode][",".join(sorted(combo))] = r.json()

snap = {"user": {"id": "demo", "name": "Akun Demo", "email": "demo@sekilas.id"}, "api": api, "whatif": whatif}
(OUT / "snapshot.json").write_text(json.dumps(snap, ensure_ascii=False))
print("ok", (OUT / "snapshot.json").stat().st_size)
