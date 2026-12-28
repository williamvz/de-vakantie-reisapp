"""De Vakantie-Reisapp: kleine server zonder externe afhankelijkheden."""
import base64
import binascii
import copy
import hashlib
import hmac
import json
import math
import mimetypes
import os
import re
import secrets
import threading
import time
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / "web"
DATA = Path(os.environ.get("DATA_DIR", ".data"))
MEDIA = DATA / "media"
INGRESS_IP = "172.30.32.2"
MAX_BODY = 12 * 1024 * 1024
MEDIA_TYPES = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg",
}
KEY_RE = re.compile(r"^[a-z]+(:[A-Za-z0-9_-]{1,40}){1,3}$")
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,40}$")
MEDIA_RE = re.compile(r"^[a-f0-9]{24}\.(jpg|png|webp|webm|m4a|ogg)$")
DATE_RE = re.compile(r"^\d{4}-\d\d-\d\d$")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("audio/webm", ".webm")
mimetypes.add_type("audio/mp4", ".m4a")


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def need(ok, message, status=400):
    if not ok:
        raise ApiError(status, message)


def options():
    try:
        return json.loads((DATA / "options.json").read_text())
    except (OSError, ValueError):
        return {}


class Store:
    """Alles in één JSON-bestand, atomair weggeschreven."""

    def __init__(self):
        MEDIA.mkdir(parents=True, exist_ok=True)
        self.path = DATA / "reisapp.json"
        self.lock = threading.RLock()
        self.db = {"family": [], "trips": [], "progress": {}, "pin": None, "mcp": None}
        if self.path.exists():
            # Bewust geen stille fallback: een onleesbaar bestand mag nooit overschreven worden.
            self.db.update(json.loads(self.path.read_text("utf-8")))

    def commit(self, change):
        """Voer change(db) uit op een kopie, zodat een fout halverwege niets achterlaat."""
        with self.lock:
            db = copy.deepcopy(self.db)
            result = change(db)
            tmp = self.path.with_suffix(".tmp")
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(db, f, ensure_ascii=False)
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp, self.path)
            self.db = db
            return result


def hash_pin(pin, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", pin.encode(), bytes.fromhex(salt), 200_000).hex()
    return {"salt": salt, "hash": digest}


def text(value, limit, name="tekst", required=False):
    value = "" if value is None else value
    need(isinstance(value, str), f"{name} moet tekst zijn")
    value = value.strip()
    need(len(value) <= limit, f"{name} is te lang")
    need(value or not required, f"{name} ontbreekt")
    return value


def number(value, low, high, name):
    need(isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value), f"{name} klopt niet")
    need(low <= value <= high, f"{name} klopt niet")
    return value


def ident(value):
    if value in (None, ""):
        return secrets.token_hex(5)
    need(isinstance(value, str) and ID_RE.match(value), "ongeldig id")
    return value


def media_name(value):
    if not value:
        return ""
    need(isinstance(value, str) and MEDIA_RE.match(value), "ongeldig bestand")
    return value


def items(value, limit, name):
    need(isinstance(value, list) and len(value) <= limit, f"{name} klopt niet")
    need(all(isinstance(v, dict) for v in value), f"{name} klopt niet")
    return value


def unique(entries):
    need(len({e["id"] for e in entries}) == len(entries), "dubbel id")
    return entries


def quiz(value, name="quizvraag"):
    """[vraag, [antwoorden], index van het goede antwoord]"""
    need(isinstance(value, list) and len(value) == 3 and isinstance(value[1], list), f"{name} klopt niet")
    opts = [text(o, 80, "antwoord", True) for o in value[1]]
    need(2 <= len(opts) <= 4 and type(value[2]) is int and 0 <= value[2] < len(opts), f"{name} klopt niet")
    return [text(value[0], 200, name, True), opts, value[2]]


def clean_content(c):
    """Eigen verhaal bij een activiteit, in dezelfde vorm als web/data/places.json."""
    if not c:
        return None
    need(isinstance(c, dict), "inhoud klopt niet")
    out = {k: text(c.get(k), n, "verhaal") for k, n in (("k", 400), ("o", 800), ("a", 1500), ("animal", 20))}
    out = {k: v for k, v in out.items() if v}
    if c.get("oq"):
        out["oq"] = quiz(c["oq"])
    if c.get("aq"):
        need(isinstance(c["aq"], list) and len(c["aq"]) <= 6, "quiz klopt niet")
        out["aq"] = [quiz(q) for q in c["aq"]]
    if c.get("time"):
        need(isinstance(c["time"], list) and len(c["time"]) <= 10, "tijdlijn klopt niet")
        rows = []
        for row in c["time"]:
            need(isinstance(row, list) and len(row) == 3, "tijdlijn klopt niet")
            rows.append([int(number(row[0], -5_000_000_000, 3000, "jaartal")),
                         text(row[1], 60, "tijdlijn", True), text(row[2], 500, "tijdlijn", True)])
        out["time"] = sorted(rows, key=lambda x: x[0])
    for key, limit, allowed in (("facts", 500, None), ("mission", 300, ("k", "o", "a"))):
        if c.get(key):
            need(isinstance(c[key], dict) and len(c[key]) <= 10, f"{key} klopt niet")
            need(allowed is None or set(c[key]) <= set(allowed), f"{key} klopt niet")
            out[key] = {text(k, 20, key, True): text(v, limit, key, True) for k, v in c[key].items()}
    if c.get("word"):
        need(isinstance(c["word"], list) and len(c["word"]) == 2, "woord klopt niet")
        out["word"] = [text(w, 60, "woord", True) for w in c["word"]]
    return out or None


def clean_member(m):
    role = m.get("role")
    need(role in ("kind", "ouder"), "rol klopt niet")
    level = m.get("level") or "auto"
    need(level in ("auto", "kijker", "ontdekker", "avonturier"), "ervaring klopt niet")
    interests = m.get("interests") or []
    need(isinstance(interests, list) and len(interests) <= 12, "interesses kloppen niet")
    age = m.get("age")
    return {
        "id": ident(m.get("id")), "name": text(m.get("name"), 30, "naam", True), "role": role,
        "age": int(number(age, 0, 120, "leeftijd")) if role == "kind" or age not in (None, "") else None,
        "reads": bool(m.get("reads")), "level": level,
        "buddy": text(m.get("buddy"), 20, "maatje") or "trol",
        "color": m["color"] if re.match(r"^#[0-9a-f]{6}$", str(m.get("color"))) else "#e8553d",
        "interests": [text(i, 20) for i in interests],
    }


def clean_trip(t):
    start = t.get("start")
    need(isinstance(start, str) and DATE_RE.match(start), "startdatum klopt niet")
    try:
        time.strptime(start, "%Y-%m-%d")
    except ValueError:
        raise ApiError(400, "startdatum klopt niet") from None
    days = []
    for d in items(t.get("days"), 120, "dagen"):
        acts = []
        for a in items(d.get("acts") or [], 20, "programma"):
            act = {
                "id": ident(a.get("id")), "type": text(a.get("type"), 20) or "vrij",
                "title": text(a.get("title"), 80, "titel", True),
                "part": a.get("part") if a.get("part") in ("ochtend", "middag", "avond") else "ochtend",
                "time": text(a.get("time"), 5), "placeId": text(a.get("placeId"), 40),
                "say": text(a.get("say"), 400, "voorleestekst"), "note": text(a.get("note"), 1500, "extra tekst"),
                "photo": media_name(a.get("photo")), "audio": media_name(a.get("audio")),
                "surprise": bool(a.get("surprise")), "content": clean_content(a.get("content")),
            }
            acts.append(act)
        days.append({
            "id": ident(d.get("id")), "title": text(d.get("title"), 80, "dagtitel", True),
            "city": text(d.get("city"), 60), "lat": number(d.get("lat"), -85, 85, "locatie"),
            "lon": number(d.get("lon"), -180, 180, "locatie"), "acts": unique(acts),
        })
    need(days, "een reis heeft minstens één dag nodig")
    return {"id": ident(t.get("id")), "title": text(t.get("title"), 80, "naam van de reis", True),
            "start": start, "days": unique(days)}


def save_media(data_url, prefixes=("image/", "audio/")):
    need(isinstance(data_url, str) and data_url.startswith("data:") and "," in data_url, "bestand klopt niet")
    head, body = data_url[5:].split(",", 1)
    kind = head.split(";")[0].lower()
    need(kind in MEDIA_TYPES and kind.startswith(prefixes) and head.endswith("base64"), "dit bestandstype kan niet")
    try:
        raw = base64.b64decode(body, validate=True)
    except (binascii.Error, ValueError):
        raise ApiError(400, "bestand klopt niet") from None
    need(raw and len(raw) <= 8 * 1024 * 1024, "bestand is te groot", 413)
    name = f"{hashlib.sha256(raw).hexdigest()[:24]}.{MEDIA_TYPES[kind]}"
    if not (MEDIA / name).exists():
        tmp = MEDIA / f"{name}.{secrets.token_hex(4)}.tmp"
        tmp.write_bytes(raw)
        os.replace(tmp, MEDIA / name)
    return name


def fetch_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": "vakantie-reisapp"})
    with urllib.request.urlopen(req, timeout=8) as r:
        return json.loads(r.read(1_000_000))


class App:
    def __init__(self):
        self.store = Store()
        self.sessions = {}
        self.fails = []
        self.weather = {}
        self.options = options()
        if self.options.get("pin_resetten"):
            self.store.commit(lambda db: db.update(pin=None))
            print("Ouder-pincode gewist. Zet de optie 'pin_resetten' weer uit.")
        files = sorted(p for p in WEB.rglob("*") if p.is_file())
        digest = hashlib.sha256()
        for p in files:
            digest.update(p.relative_to(WEB).as_posix().encode() + p.read_bytes())
        self.version = digest.hexdigest()[:12]
        self.files = [p.relative_to(WEB).as_posix() for p in files if p.name not in ("sw.js", "LICENSE.txt")]

    # --- ouders ---
    def is_parent(self, token):
        with self.store.lock:
            return self.sessions.get(token, 0) > time.time()

    def session(self):
        token = secrets.token_urlsafe(24)
        with self.store.lock:
            now = time.time()
            self.sessions = {k: v for k, v in self.sessions.items() if v > now}
            self.sessions[token] = now + 12 * 3600
        return token

    def login(self, body):
        pin = str(body.get("pin", ""))
        with self.store.lock:
            stored = self.store.db["pin"]
            if stored is None:  # eerste keer, of na resetten: deze pincode wordt de nieuwe
                self.set_pin(pin)
            else:
                now = time.time()
                self.fails = [t for t in self.fails if now - t < 60]
                need(len(self.fails) < 5, "Even wachten: probeer het over een minuut opnieuw.", 429)
                if not hmac.compare_digest(hash_pin(pin, stored["salt"])["hash"], stored["hash"]):
                    self.fails.append(now)
                    raise ApiError(403, "Die pincode klopt niet.")
        return {"token": self.session()}

    def set_pin(self, pin):
        need(re.fullmatch(r"\d{4,8}", pin), "Kies een pincode van 4 tot 8 cijfers.")
        self.store.commit(lambda db: db.update(pin=hash_pin(pin)))
        self.sessions = {}

    def new_mcp_key(self):
        """De sleutel zelf wordt één keer getoond; we bewaren alleen de hash."""
        key = "reis_" + secrets.token_urlsafe(32)
        self.store.commit(lambda db: db.update(mcp=hashlib.sha256(key.encode()).hexdigest()))
        return {"key": key}

    def drop_mcp_key(self):
        self.store.commit(lambda db: db.update(mcp=None))
        return {"ok": True}

    def mcp_allowed(self, header):
        stored = self.store.db["mcp"]
        scheme, _, key = header.partition(" ")
        return bool(stored) and scheme.lower() == "bearer" and hmac.compare_digest(
            hashlib.sha256(key.strip().encode()).hexdigest(), stored)

    # --- lezen ---
    def state(self):
        with self.store.lock:
            db = self.store.db
            return {"family": db["family"], "trips": db["trips"], "progress": db["progress"],
                    "pinSet": db["pin"] is not None, "mcpSet": db["mcp"] is not None, "version": self.version,
                    "weather": self.options.get("weer", True)}

    # --- schrijven ---
    def put_family(self, body):
        family = unique([clean_member(m) for m in items(body.get("family"), 20, "gezin")])
        self.store.commit(lambda db: db.update(family=family))
        return self.state()

    def put_trip(self, body):
        trip = clean_trip(body)

        def change(db):
            for i, t in enumerate(db["trips"]):
                if t["id"] == trip["id"]:
                    # Claude en een ouder kunnen tegelijk bezig zijn: nooit stil elkaars werk overschrijven.
                    need(body.get("rev") == t["rev"], "Deze reis is intussen ergens anders aangepast.", 409)
                    trip["rev"] = t["rev"] + 1
                    db["trips"][i] = trip
                    return
            trip["rev"] = 1
            need(len(db["trips"]) < 100, "te veel reizen")
            db["trips"].append(trip)
        self.store.commit(change)
        return {"trip": trip}

    def delete_trip(self, trip_id):
        self.store.commit(lambda db: db.update(trips=[t for t in db["trips"] if t["id"] != trip_id]))
        return {"ok": True}

    def progress(self, body):
        """Kinderen sturen losse wijzigingen, ook van uren geleden (offline). Nieuwste tijd wint."""
        ops = items(body.get("ops"), 200, "wijzigingen")
        members = {m["id"] for m in self.store.db["family"]}
        clean = []
        for op in ops:
            who, key, value = op.get("who"), op.get("key"), op.get("value")
            if who not in members or not (isinstance(key, str) and KEY_RE.match(key)):
                continue  # bv. een verwijderd profiel: overslaan, anders blijft de wachtrij hangen
            if isinstance(value, str) and value.startswith("data:"):
                try:
                    value = {"media": save_media(value, ("image/",))}
                except ApiError:
                    continue
            if len(json.dumps(value)) > 4000:
                continue
            at = op.get("at")
            if isinstance(at, bool) or not isinstance(at, (int, float)) or not math.isfinite(at):
                at = 0
            # Een tablet met een klok in de toekomst mag latere wijzigingen niet blokkeren.
            clean.append((who, key, value, min(at, time.time() * 1000 + 60_000)))

        def change(db):
            for who, key, value, at in clean:
                mine = db["progress"].setdefault(who, {})
                if (key in mine or len(mine) < 5000) and mine.get(key, {}).get("at", -1) <= at:
                    mine[key] = {"v": value, "at": at}
            return db["progress"]
        return {"progress": self.store.commit(change)}

    # --- buitenwereld ---
    def get_weather(self, query):
        need(self.options.get("weer", True), "weer staat uit", 404)
        try:
            lat, lon = (round(float(query[k][0]), 2) for k in ("lat", "lon"))
        except (KeyError, ValueError):
            raise ApiError(400, "locatie klopt niet") from None
        number(lat, -90, 90, "lat")
        number(lon, -180, 180, "lon")
        hit = self.weather.get((lat, lon))
        if hit and time.time() - hit[0] < 3600:
            return hit[1]
        params = urllib.parse.urlencode({
            "latitude": lat, "longitude": lon, "timezone": "auto", "forecast_days": 16,
            "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"})
        try:
            d = fetch_json(f"https://api.open-meteo.com/v1/forecast?{params}")["daily"]
            days = {day: {"code": c, "max": hi, "min": lo, "rain": r} for day, c, hi, lo, r in zip(
                d["time"], d["weather_code"], d["temperature_2m_max"], d["temperature_2m_min"],
                d["precipitation_probability_max"])}
        except Exception as e:  # netwerk of vorm van het antwoord: het weer is nooit onmisbaar
            if hit:
                return hit[1]
            raise ApiError(502, "geen weerbericht") from e
        if len(self.weather) > 200:
            self.weather.clear()
        self.weather[(lat, lon)] = (time.time(), {"days": days})
        return {"days": days}

    def geocode(self, query):
        q = text((query.get("q") or [""])[0], 80, "plaats", True)
        params = urllib.parse.urlencode({"name": q, "count": 6, "language": "nl"})
        try:
            found = fetch_json(f"https://geocoding-api.open-meteo.com/v1/search?{params}").get("results") or []
            return {"results": [{"name": r["name"], "region": r.get("admin1", ""), "country": r.get("country", ""),
                                 "lat": r["latitude"], "lon": r["longitude"]} for r in found]}
        except Exception as e:
            raise ApiError(502, "Zoeken lukt nu niet. Is er internet?") from e


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 60
    app = None

    def log_message(self, fmt, *args):
        pass

    def allowed(self):
        ip = self.client_address[0].removeprefix("::ffff:")
        return ip in (INGRESS_IP, "127.0.0.1") or self.app.options.get("directe_toegang") is True

    def send(self, status, body, ctype, cache="no-cache"):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob: data:; "
                         "style-src 'self' 'unsafe-inline'; frame-ancestors 'self'")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def json(self, data, status=200):
        self.send(status, json.dumps(data, ensure_ascii=False).encode(), "application/json; charset=utf-8", "no-store")

    def handle_any(self):
        try:
            if not self.allowed():
                self.close_connection = True
                return self.json({"error": "Open de app via Home Assistant."}, 403)
            url = urllib.parse.urlsplit(self.path)
            path = urllib.parse.unquote(url.path)
            if path.startswith("/api/"):
                return self.json(self.api(path[5:], urllib.parse.parse_qs(url.query)))
            need(self.command in ("GET", "HEAD"), "kan niet", 405)
            if path.startswith("/media/"):
                name = path[7:]
                need(MEDIA_RE.match(name) and (MEDIA / name).is_file(), "niet gevonden", 404)
                return self.send_file(MEDIA / name, "private, max-age=31536000, immutable")
            return self.static(path)
        except ApiError as e:
            self.json({"error": str(e)}, e.status)
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            self.close_connection = True
        except Exception as e:
            print(f"Fout bij {self.command} {self.path.split('?')[0]}: {e!r}")
            self.close_connection = True
            self.json({"error": "Er ging iets mis op de server."}, 500)

    do_GET = do_HEAD = do_POST = do_PUT = do_DELETE = handle_any

    def static(self, path):
        rel = path.lstrip("/") or "index.html"
        if rel == "sw.js":
            js = (WEB / "sw.js").read_text("utf-8").replace("__VERSION__", self.app.version)
            js = js.replace('"__FILES__"', json.dumps(self.app.files))
            return self.send(200, js.encode(), "text/javascript; charset=utf-8")
        need(rel in self.app.files, "niet gevonden", 404)
        return self.send_file(WEB / rel, "no-cache")

    def send_file(self, file, cache):
        ctype = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
        if ctype.startswith(("text/", "application/json")):
            ctype += "; charset=utf-8"
        data = file.read_bytes()
        # Safari speelt audio alleen af als de server Range ondersteunt.
        m = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        if m and int(m[1]) < len(data):
            a, b = int(m[1]), min(int(m[2] or len(data) - 1), len(data) - 1)
            if b >= a:
                self.send_response(206)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Range", f"bytes {a}-{b}/{len(data)}")
                self.send_header("Content-Length", str(b - a + 1))
                self.send_header("Accept-Ranges", "bytes")
                self.end_headers()
                if self.command != "HEAD":
                    self.wfile.write(data[a:b + 1])
                return None
        return self.send(200, data, ctype, cache)

    def body(self):
        try:
            size = int(self.headers.get("Content-Length", 0))
        except ValueError:
            size = -1
        if not 0 <= size <= MAX_BODY:
            self.close_connection = True
            raise ApiError(413, "te groot")
        raw = self.rfile.read(size)
        # Een ander domein kan geen JSON sturen zonder CORS-toestemming; dit houdt CSRF tegen.
        need(self.headers.get("Content-Type", "").startswith("application/json"), "JSON verwacht", 415)
        try:
            data = json.loads(raw)
        except ValueError:
            raise ApiError(400, "ongeldige JSON") from None
        need(isinstance(data, dict), "ongeldige JSON")
        return data

    def api(self, path, query):
        app, method = self.app, self.command
        body = self.body() if method in ("POST", "PUT") else {}
        route = (method, path)
        if route == ("GET", "state"):
            return app.state()
        if route == ("GET", "weather"):
            return app.get_weather(query)
        if route == ("POST", "progress"):
            return app.progress(body)
        if route == ("POST", "login"):
            return app.login(body)
        need(app.is_parent(self.headers.get("X-Parent-Token", "")), "Log opnieuw in als ouder.", 401)
        if route == ("GET", "geocode"):
            return app.geocode(query)
        if route == ("PUT", "family"):
            return app.put_family(body)
        if route == ("PUT", "trip"):
            return app.put_trip(body)
        if method == "DELETE" and path.startswith("trip/"):
            return app.delete_trip(path[5:])
        if route == ("POST", "upload"):
            return {"name": save_media(body.get("data"))}
        if route == ("POST", "mcp-key"):
            return app.new_mcp_key()
        if route == ("DELETE", "mcp-key"):
            return app.drop_mcp_key()
        if route == ("POST", "pin"):
            app.set_pin(str(body.get("pin", "")))
            return {"token": app.session()}
        raise ApiError(404, "onbekend")


class Server(ThreadingHTTPServer):
    daemon_threads = True


def serve(port=8099, host="0.0.0.0"):
    Handler.app = App()
    return Server((host, port), Handler)


if __name__ == "__main__":
    import mcp_server

    port = int(os.environ.get("PORT", 8099))
    app_server = serve(port)
    mcp = mcp_server.serve(Handler.app, int(os.environ.get("MCP_PORT", 8098)))
    threading.Thread(target=mcp.serve_forever, daemon=True).start()
    print(f"De Vakantie-Reisapp draait op poort {port}")
    app_server.serve_forever()
