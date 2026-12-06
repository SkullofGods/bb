# -*- coding: utf-8 -*-
"""Каталог силовых баз операций из скриншотов разведки в выгрузке чата.

    py -3 tools/build_bases.py [путь к ChatExport_...]

Список BASES ниже собран вручную: название, уровень и очки силы прочитаны
с самих скриншотов. Чтобы добавить базу — положи скрин в webapp/img/bases
и допиши запись в webapp/content/bases.json (формат описан в README).
"""
import glob
import json
import os
import re
import sys
from replays import add_replays

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "webapp")
OUTDIR = os.path.join(APP, "img", "bases")
THUMBS = os.path.join(OUTDIR, "t")

# файл из выгрузки -> (название базы, уровень базы, максимум очков силы, № операций)
# Номера операций проставлены там, где это прямо следует из переписки:
# 13.12.2024 — «скрины двойных баз из дуплексности» (операция 24).
BASES = [
    ("photo_21@13-10-2024_18-00-28.jpg",   "Долгопят",           125, 190, []),
    ("photo_22@13-10-2024_18-00-28.jpg",   "Механический хруст", 125, 190, []),
    ("photo_94@17-10-2024_08-28-19.jpg",   "Мантикора",          161, 300, []),
    ("photo_106@18-10-2024_16-37-51.jpg",  "Лабиринт",           161, 300, []),
    ("photo_164@22-10-2024_19-51-37.jpg",  "Лабиринт",           153, 251, []),
    ("photo_211@26-10-2024_17-25-34.jpg",  "Квота",               96,  94, []),
    ("photo_254@29-10-2024_17-56-25.jpg",  "Броненосец",         109, 185, []),
    ("photo_324@10-11-2024_17-50-54.jpg",  "Троица",             170, 320, []),
    ("photo_325@10-11-2024_17-50-54.jpg",  "Дежавю",             177, 330, []),
    ("photo_327@10-11-2024_17-50-54.jpg",  "Гармония",           183, 350, []),
    ("photo_333@13-11-2024_12-53-20.jpg",  "Квота",               79, 118, []),
    ("photo_417@13-12-2024_16-45-18.jpg",  "Гармония",           170, 320, [24]),
    ("photo_418@13-12-2024_16-45-18.jpg",  "Подбородок",         177, 330, [24]),
    ("photo_419@13-12-2024_16-45-18.jpg",  "Материнская плата",  158, 300, [24]),
    ("photo_420@13-12-2024_16-45-18.jpg",  "Позвоночник",        170, 320, [24]),
    ("photo_421@13-12-2024_16-45-18.jpg",  "Дежавю",             183, 350, [24]),
    ("photo_423@13-12-2024_16-45-18.jpg",  "ВПП",                183, 350, [24]),
    ("photo_436@17-12-2024_18-50-43.jpg",  "Орбифольд",          125, 190, []),
    ("photo_781@30-10-2025_19-16-37.jpg",  "Хардкор",            164, 292, []),
    # 31.01.2025, London: «Яванец, 1 вариант», «Яванец, 2-й вариант»,
    # «Химера», «Каллисто» — со стрелками плана атаки. Уровень базы на
    # скринах Яванца/Каллисто читается плохо — оставлен пустым.
    ("photo_573@31-01-2025_14-29-35.jpg",  "Яванец",            None, 260, []),
    ("photo_574@31-01-2025_14-29-45.jpg",  "Яванец",            None, 260, []),
    ("photo_575@31-01-2025_14-29-57.jpg",  "Химера",            168, 315, []),
    ("photo_576@31-01-2025_14-30-07.jpg",  "Каллисто",          None, 173, []),
]

# Видео-разборы закрытия для баз из чата (slug -> (id видео, подпись)).
CHAT_VIDEOS = {
    "dezhavyu":          ("sOUndRAJmFY", "Соло на прототипах и лазерщицах (Дуплексность)"),
    "garmoniya":         ("Btr6CJz7oQY", "Двумя атаками топ-группой (Дуплексность)"),
    "vpp":               ("f-_fZDzpBhc", "Двумя атаками, эффектная концовка (Дуплексность)"),
    "podborodok":        ("QUo5bHRtZ_o", "Двумя атаками (Дуплексность)"),
    "troica":            ("dL0a3e1b3zI", "Четырьмя атаками: взлом и командная работа (Дуплексность)"),
    "pozvonochnik":      ("ImuzpPb3rug", "Двумя атаками (Дуплексность)"),
    "mantikora":         ("P42bgI3iyCU", "Соло (Дуплексность)"),
    "materinskaya-plata": ("V9tRsY4RRvQ", "Тремя атаками (Дуплексность)"),
    "labirint":          ("bfGtNvdVd84", "Соло без базук (Дуплексность)"),
    "kvota":             ("KAylxXom9wc", "Базуки: базовые принципы (операция Робкая надежда)"),
    "bronenosec":        ("Jh0pMJmF0z8", "Соло, 7 шоков, энергия на экране (Тупик)"),
    "dolgopyat":         ("pL2zL7XUfT4", "Энергия канонерки на экране (Масштабная атака)"),
    "hardkor":           ("hgM7HdNWfNk", "Соло (Масштабная атака)"),
}

# Схемы не из выгрузки чата, а отдельными файлами (например, присланные скрины
# с разметкой атаки). Лежат в tools/bases_src/, переживают пересборку.
# (файл, название, уровень, очки силы, № операций, дата)
LOCAL_SHOTS = [
    ("yavanec-3.png", "Яванец", 144, 229, [], "06.12.2026"),
]

# Базы без скринов из чата: схема берётся кадром из видео-разбора на YouTube
# (i.ytimg.com/vi/<id>/maxres1.jpg — чистый кадр 720p с начала атаки).
# Кадр скачивается один раз и лежит в webapp/img/bases; пересборка не качает заново.
# (slug-имя, название, id видео, подпись к видео, № операций)
VIDEO_BASES = [
    ("winged",       "Winged",       "JCpCGlvEMac", "Соло на прототипах и лазерщицах", [24]),
    ("green-court",  "Green Court",  "1aXJJZDnl1k", "Тремя атаками: командная работа", [24]),
    ("humblepie",    "Humblepie",   "dJgZ__0kFD0", "Двумя атаками", [24]),
    ("redline",      "Redline",      "hQGIhCgixt0", "Двумя атаками", [24]),
    ("outworks",     "Outworks",     "-N84cI_Znso", "Зачистка горячим котлом", [24]),
    ("titan",        "Titan",        "sJZuK1gsBpE", "Соло", [24]),
    ("titanic",      "Titanic",      "6k6VVCfyGlY", "Соло: заход по правому краю", [24]),
    ("torrent",      "Torrent",      "x3d53u-6rFY", "Соло от топовой группы", [24]),
    ("rogue",        "Rogue",        "g-Nz0wKYlX0", "Соло от топовой группы", [24]),
    ("boomtown",     "Boomtown",     "OSTSqUbJDAE", "Соло на вертолётах с Руддеро", [24]),
    ("strategize",   "Strategize",   "DuGVdjzxZzk", "Топовой группой", [24]),
]

TRANSLIT = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e", "ж": "zh",
    "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o",
    "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "h", "ц": "c",
    "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "", "ы": "y", "ь": "", "э": "e",
    "ю": "yu", "я": "ya", " ": "-", "-": "-",
}


def slug(name):
    s = "".join(TRANSLIT.get(ch, ch if ch.isalnum() else "-") for ch in name.lower())
    return re.sub(r"-+", "-", s).strip("-")


def find_export():
    for p in sorted(glob.glob(os.path.join(ROOT, "ChatExport_*")), reverse=True):
        if os.path.isdir(p):
            return p
    return ""


def fetch_video_frame(vid, dst):
    """Чистый кадр 720p с 25% видео. Скачиваем один раз."""
    import urllib.request
    if os.path.exists(dst) and os.path.getsize(dst) > 300:
        return True
    try:
        d = urllib.request.urlopen(urllib.request.Request(
            f"https://i.ytimg.com/vi/{vid}/maxres1.jpg",
            headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read()
        open(dst, "wb").write(d)
        return len(d) > 3000
    except Exception as e:
        print("  кадр не скачался:", vid, e)
        return False


def main():
    try:
        from PIL import Image
    except ImportError:
        raise SystemExit("Нужен Pillow:  py -3 -m pip install pillow")
    export = sys.argv[1] if len(sys.argv) > 1 else find_export()
    if not export or not os.path.isdir(export):
        raise SystemExit("Не нашёл папку выгрузки чата рядом с проектом")

    os.makedirs(THUMBS, exist_ok=True)
    bases = {}
    for fname, name, lvl, fp, ops in BASES:
        src = os.path.join(export, "photos", fname)
        if not os.path.exists(src):
            print("  нет файла:", fname)
            continue
        key = slug(name)
        b = bases.setdefault(key, {"id": key, "name": name, "ops": [], "note": "", "shots": []})
        for o in ops:
            if o not in b["ops"]:
                b["ops"].append(o)
        out = f"{key}-{len(b['shots']) + 1}"
        im = Image.open(src).convert("RGB")
        big = im.copy()
        big.thumbnail((1600, 1600), Image.LANCZOS)
        big.save(os.path.join(OUTDIR, out + ".webp"), "WEBP", quality=80, method=5)
        sm = im.copy()
        sm.thumbnail((420, 420), Image.LANCZOS)
        sm.save(os.path.join(THUMBS, out + ".webp"), "WEBP", quality=70, method=5)
        date = re.search(r"@(\d{2}-\d{2}-\d{4})", fname)
        b["shots"].append({
            "img": "img/bases/" + out + ".webp",
            "thumb": "img/bases/t/" + out + ".webp",
            "lvl": lvl, "fp": fp,
            "date": date.group(1).replace("-", ".") if date else "",
        })

    # схемы отдельными файлами (присланные скрины с разметкой атаки)
    srcdir = os.path.join(ROOT, "tools", "bases_src")
    for fname, name, lvl, fp, ops, date in LOCAL_SHOTS:
        src = os.path.join(srcdir, fname)
        if not os.path.exists(src):
            print("  нет файла:", fname)
            continue
        key = slug(name)
        b = bases.setdefault(key, {"id": key, "name": name, "ops": [], "note": "", "shots": []})
        for o in ops:
            if o not in b["ops"]:
                b["ops"].append(o)
        out = f"{key}-{len(b['shots']) + 1}"
        im = Image.open(src).convert("RGB")
        big = im.copy(); big.thumbnail((1600, 1600), Image.LANCZOS)
        big.save(os.path.join(OUTDIR, out + ".webp"), "WEBP", quality=80, method=5)
        sm = im.copy(); sm.thumbnail((420, 420), Image.LANCZOS)
        sm.save(os.path.join(THUMBS, out + ".webp"), "WEBP", quality=70, method=5)
        b["shots"].append({
            "img": "img/bases/" + out + ".webp",
            "thumb": "img/bases/t/" + out + ".webp",
            "lvl": lvl, "fp": fp, "date": date,
        })
        print(f"  локальная схема: {name} ({fname})")

    # базы со схемой из видео: кадры уже скачаны в img/bases/tmp_video/
    os.makedirs(os.path.join(OUTDIR, "tmp_video"), exist_ok=True)
    for key, (vid, vtitle) in CHAT_VIDEOS.items():
        if key in bases:
            bases[key]["video"] = {"u": "https://youtu.be/" + vid, "t": vtitle}
    for key, name, vid, vtitle, ops in VIDEO_BASES:
        if key in bases:   # если база уже известна из чата — только видеo допишем ниже
            continue
        raw = os.path.join(OUTDIR, "tmp_video", key + ".jpg")
        if not fetch_video_frame(vid, raw):
            continue
        im = Image.open(raw).convert("RGB")
        out = key + "-1"
        big = im.copy(); big.thumbnail((1600, 1600), Image.LANCZOS)
        big.save(os.path.join(OUTDIR, out + ".webp"), "WEBP", quality=80, method=5)
        sm = im.copy(); sm.thumbnail((420, 420), Image.LANCZOS)
        sm.save(os.path.join(THUMBS, out + ".webp"), "WEBP", quality=70, method=5)
        bases[key] = {
            "id": key, "name": name, "ops": list(ops),
            "note": "",
            "from": "video",
            "shots": [{
                "img": "img/bases/" + out + ".webp",
                "thumb": "img/bases/t/" + out + ".webp",
                "lvl": None, "fp": None, "date": "",
            }],
            "video": {"u": "https://youtu.be/" + vid, "t": vtitle},
        }
        print(f"  видео-база: {name} (кадр из {vid})")

    add_replays(bases)
    # Русские подписи в архиве; английские имена остаются в поиске.
    for key, name in {"winged": "Крылатый", "green-court": "Зелёный двор", "humblepie": "Унижение",
                      "redline": "Предел", "outworks": "Передовые укрепления", "titan": "Титан",
                      "torrent": "Поток", "rogue": "Бродяга"}.items():
        if key in bases:
            bases[key]["alias"] = [bases[key]["name"]]
            bases[key]["name"] = name
    out = sorted(bases.values(), key=lambda b: -max((s["fp"] or 0) for s in b["shots"]))
    json.dump(out, open(os.path.join(APP, "content", "bases.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(f"баз: {len(out)}, скринов: {sum(len(b['shots']) for b in out)} -> data/bases.json")
    for b in out:
        print(f"  {b['name']:22} {len(b['shots'])} скрин(ов), очки силы: "
              f"{', '.join(str(s['fp'] or '—') for s in b['shots'])}, операции: {b['ops'] or '—'}")


if __name__ == "__main__":
    main()
