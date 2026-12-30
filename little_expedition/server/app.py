"""Little Expedition: a small server without external dependencies."""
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
import sys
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
LEVELS = ("spotter", "explorer", "adventurer")
MEDIA_TYPES = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg",
}
KEY_RE = re.compile(r"^[a-z]+(:[A-Za-z0-9_-]{1,40}){1,3}$")
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,40}$")
MEDIA_RE = re.compile(r"^[a-f0-9]{24}\.(jpg|png|webp|webm|m4a|ogg)$")
LANGUAGES = json.loads((WEB / "i18n/languages.json").read_text("utf-8"))
DATE_RE = re.compile(r"^\d{4}-\d\d-\d\d$")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("audio/webm", ".webm")
mimetypes.add_type("audio/mp4", ".m4a")


class ApiError(Exception):
    """The message is English, for Claude and logs. The app shows its own text, based on code and field."""

    def __init__(self, status, code, message, field=""):
        super().__init__(message)
        self.status, self.code, self.field = status, code, field


def need(ok, code, message, status=400, field=""):
    if not ok:
        raise ApiError(status, code, message, field)


def valid(ok, field):
    need(ok, "invalid", f"{field} is not valid", field=field)


def options():
    try:
        return json.loads((DATA / "options.json").read_text())
    except (OSError, ValueError):
        return {}


class Store:
    """Everything in one JSON file, written atomically."""

    def __init__(self):
        MEDIA.mkdir(parents=True, exist_ok=True)
        self.path = DATA / "expedition.json"
        self.lock = threading.RLock()
        self.db = {"family": [], "trips": [], "progress": {}, "lang": None, "pin": None, "mcp": None}
        if self.path.exists():
            # No silent fallback on purpose: an unreadable file must never be overwritten.
            self.db.update(json.loads(self.path.read_text("utf-8")))

    def commit(self, change):
        """Run change(db) on a copy, so an error halfway leaves nothing behind."""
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


def text(value, limit, field="text", required=False):
    value = "" if value is None else value
    valid(isinstance(value, str), field)
    value = value.strip()
    need(len(value) <= limit, "too_long", f"{field} is too long (at most {limit} characters)", field=field)
    need(value or not required, "missing", f"{field} is missing", field=field)
    return value


def number(value, low, high, field):
    valid(isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value), field)
    valid(low <= value <= high, field)
    return value


def ident(value):
    if value in (None, ""):
        return secrets.token_hex(5)
    valid(isinstance(value, str) and ID_RE.match(value), "id")
    return value


def media_name(value):
    if not value:
        return ""
    valid(isinstance(value, str) and MEDIA_RE.match(value), "file")
    return value


def items(value, limit, field):
    valid(isinstance(value, list) and len(value) <= limit, field)
    valid(all(isinstance(v, dict) for v in value), field)
    return value


def unique(entries):
    valid(len({e["id"] for e in entries}) == len(entries), "id")
    return entries


def quiz(value, field):
    """[question, [answers], index of the right answer]"""
    valid(isinstance(value, list) and len(value) == 3 and isinstance(value[1], list), field)
    opts = [text(o, 80, field, True) for o in value[1]]
    valid(2 <= len(opts) <= 4 and type(value[2]) is int and 0 <= value[2] < len(opts), field)
    return [text(value[0], 200, field, True), opts, value[2]]


def clean_content(c):
    """A story written for one activity, in the same shape as web/i18n/*/stories.json."""
    if not c:
        return None
    valid(isinstance(c, dict), "content")
    out = {k: text(c.get(k), n, k) for k, n in (("spotter", 400), ("explorer", 800), ("adventurer", 1500), ("animal", 20))}
    out = {k: v for k, v in out.items() if v}
    if c.get("quiz_explorer"):
        out["quiz_explorer"] = quiz(c["quiz_explorer"], "quiz_explorer")
    if c.get("quiz_adventurer"):
        valid(isinstance(c["quiz_adventurer"], list) and len(c["quiz_adventurer"]) <= 6, "quiz_adventurer")
        out["quiz_adventurer"] = [quiz(q, "quiz_adventurer") for q in c["quiz_adventurer"]]
    if c.get("timeline"):
        valid(isinstance(c["timeline"], list) and len(c["timeline"]) <= 10, "timeline")
        rows = []
        for row in c["timeline"]:
            valid(isinstance(row, list) and len(row) == 3, "timeline")
            rows.append([int(number(row[0], -5_000_000_000, 3000, "timeline")),
                         text(row[1], 60, "timeline", True), text(row[2], 500, "timeline", True)])
        out["timeline"] = sorted(rows, key=lambda x: x[0])
    for key, limit, allowed in (("facts", 500, None), ("missions", 300, LEVELS)):
        if c.get(key):
            valid(isinstance(c[key], dict) and len(c[key]) <= 10, key)
            valid(allowed is None or set(c[key]) <= set(allowed), key)
            out[key] = {text(k, 20, key, True): text(v, limit, key, True) for k, v in c[key].items()}
    if c.get("word"):
        valid(isinstance(c["word"], list) and len(c["word"]) == 2, "word")
        out["word"] = [text(w, 60, "word", True) for w in c["word"]]
    return out or None


def clean_member(m):
    role = m.get("role")
    valid(role in ("child", "parent"), "role")
    level = m.get("level") or "auto"
    valid(level in ("auto", *LEVELS), "level")
    interests = m.get("interests") or []
    valid(isinstance(interests, list) and len(interests) <= 12, "interests")
    lang = m.get("lang") or ""  # empty: the family language
    valid(lang == "" or isinstance(lang, str) and lang in LANGUAGES, "language")
    age = m.get("age")
    return {
        "id": ident(m.get("id")), "name": text(m.get("name"), 30, "name", True), "role": role,
        "age": int(number(age, 0, 120, "age")) if role == "child" or age not in (None, "") else None,
        "reads": bool(m.get("reads")), "level": level, "lang": lang,
        "buddy": text(m.get("buddy"), 20, "buddy") or "troll",
        "color": m["color"] if re.match(r"^#[0-9a-f]{6}$", str(m.get("color"))) else "#e8553d",
        "interests": [text(i, 20, "interests") for i in interests],
    }


def clean_trip(t):
    start = t.get("start")
    valid(isinstance(start, str) and DATE_RE.match(start), "start")
    try:
        time.strptime(start, "%Y-%m-%d")
    except ValueError:
        raise ApiError(400, "invalid", "start is not valid", "start") from None
    days = []
    for d in items(t.get("days"), 120, "days"):
        acts = []
        for a in items(d.get("acts") or [], 20, "acts"):
            act = {
                "id": ident(a.get("id")), "type": text(a.get("type"), 20, "type") or "free",
                "title": text(a.get("title"), 80, "title", True),
                "part": a.get("part") if a.get("part") in ("morning", "afternoon", "evening") else "morning",
                "time": text(a.get("time"), 5, "time"), "placeId": text(a.get("placeId"), 40, "placeId"),
                "say": text(a.get("say"), 400, "say"), "note": text(a.get("note"), 1500, "note"),
                "photo": media_name(a.get("photo")), "audio": media_name(a.get("audio")),
                "surprise": bool(a.get("surprise")), "content": clean_content(a.get("content")),
            }
            acts.append(act)
        days.append({
            "id": ident(d.get("id")), "title": text(d.get("title"), 80, "day_title", True),
            "city": text(d.get("city"), 60, "city"), "lat": number(d.get("lat"), -85, 85, "location"),
            "lon": number(d.get("lon"), -180, 180, "location"), "acts": unique(acts),
        })
    need(days, "missing", "days is missing: a trip needs at least one day", field="days")
    return {"id": ident(t.get("id")), "title": text(t.get("title"), 80, "trip_name", True),
            "start": start, "days": unique(days)}


def save_media(data_url, prefixes=("image/", "audio/")):
    valid(isinstance(data_url, str) and data_url.startswith("data:") and "," in data_url, "file")
    head, body = data_url[5:].split(",", 1)
    kind = head.split(";")[0].lower()
    need(kind in MEDIA_TYPES and kind.startswith(prefixes) and head.endswith("base64"), "file_type", "this type of file is not supported")
    try:
        raw = base64.b64decode(body, validate=True)
    except (binascii.Error, ValueError):
        raise ApiError(400, "invalid", "file is not valid", "file") from None
    need(raw and len(raw) <= 8 * 1024 * 1024, "too_big", "the file is too big", 413)
    name = f"{hashlib.sha256(raw).hexdigest()[:24]}.{MEDIA_TYPES[kind]}"
    if not (MEDIA / name).exists():
        tmp = MEDIA / f"{name}.{secrets.token_hex(4)}.tmp"
        tmp.write_bytes(raw)
        os.replace(tmp, MEDIA / name)
    return name


def fetch_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": "little-expedition"})
    with urllib.request.urlopen(req, timeout=8) as r:
        return json.loads(r.read(1_000_000))


class App:
    def __init__(self):
        self.store = Store()
        self.sessions = {}
        self.fails = []
        self.weather = {}
        self.options = options()
        if self.options.get("reset_pin"):
            self.store.commit(lambda db: db.update(pin=None))
            print("Parent PIN cleared. Turn the option 'reset_pin' off again.")
        files = sorted(p for p in WEB.rglob("*") if p.is_file())
        digest = hashlib.sha256()
        for p in files:
            digest.update(p.relative_to(WEB).as_posix().encode() + p.read_bytes())
        self.version = digest.hexdigest()[:12]
        self.files = [p.relative_to(WEB).as_posix() for p in files if p.name not in ("sw.js", "LICENSE.txt")]

    # --- parents ---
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
            if stored is None:  # first time, or after a reset: this PIN becomes the new one
                self.set_pin(pin)
                if body.get("lang") in list(LANGUAGES):
                    self.set_language(body["lang"])
            else:
                now = time.time()
                self.fails = [t for t in self.fails if now - t < 60]
                need(len(self.fails) < 5, "wait", "too many attempts, try again in a minute", 429)
                if not hmac.compare_digest(hash_pin(pin, stored["salt"])["hash"], stored["hash"]):
                    self.fails.append(now)
                    raise ApiError(403, "wrong_pin", "the PIN is not correct")
        return {"token": self.session()}

    def set_pin(self, pin):
        need(re.fullmatch(r"\d{4,8}", pin), "pin_format", "the PIN must have 4 to 8 digits")
        self.store.commit(lambda db: db.update(pin=hash_pin(pin)))
        self.sessions = {}

    def set_language(self, lang):
        valid(isinstance(lang, str) and lang in LANGUAGES, "language")
        self.store.commit(lambda db: db.update(lang=lang))
        return self.state()

    def new_mcp_key(self):
        """The key itself is shown once; only its hash is stored."""
        key = "le_" + secrets.token_urlsafe(32)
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

    # --- reading ---
    def state(self):
        with self.store.lock:
            db = self.store.db
            return {"lang": db["lang"], "family": db["family"], "trips": db["trips"], "progress": db["progress"],
                    "pinSet": db["pin"] is not None, "mcpSet": db["mcp"] is not None, "version": self.version,
                    "weather": self.options.get("weather", True)}

    # --- writing ---
    def put_family(self, body):
        family = unique([clean_member(m) for m in items(body.get("family"), 20, "family")])
        self.store.commit(lambda db: db.update(family=family))
        return self.state()

    def put_trip(self, body):
        trip = clean_trip(body)

        def change(db):
            for i, t in enumerate(db["trips"]):
                if t["id"] == trip["id"]:
                    # Claude and a parent can be busy at the same time: never silently overwrite each other’s work.
                    need(body.get("rev") == t["rev"], "conflict", "this trip has been changed elsewhere in the meantime", 409)
                    trip["rev"] = t["rev"] + 1
                    db["trips"][i] = trip
                    return
            trip["rev"] = 1
            need(len(db["trips"]) < 100, "too_many", "too many trips")
            db["trips"].append(trip)
        self.store.commit(change)
        return {"trip": trip}

    def delete_trip(self, trip_id):
        self.store.commit(lambda db: db.update(trips=[t for t in db["trips"] if t["id"] != trip_id]))
        return {"ok": True}

    def progress(self, body):
        """Children send single changes, also from hours ago (offline). The newest time wins."""
        ops = items(body.get("ops"), 200, "ops")
        members = {m["id"] for m in self.store.db["family"]}
        clean = []
        for op in ops:
            who, key, value = op.get("who"), op.get("key"), op.get("value")
            if who not in members or not (isinstance(key, str) and KEY_RE.match(key)):
                continue  # e.g. a deleted profile: skip it, otherwise the queue gets stuck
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
            # A tablet with its clock in the future must not block later changes.
            clean.append((who, key, value, min(at, time.time() * 1000 + 60_000)))

        def change(db):
            for who, key, value, at in clean:
                mine = db["progress"].setdefault(who, {})
                if (key in mine or len(mine) < 5000) and mine.get(key, {}).get("at", -1) <= at:
                    mine[key] = {"v": value, "at": at}
            return db["progress"]
        return {"progress": self.store.commit(change)}

    # --- outside world ---
    def get_weather(self, query):
        need(self.options.get("weather", True), "weather_off", "the weather is turned off", 404)
        try:
            lat, lon = (round(float(query[k][0]), 2) for k in ("lat", "lon"))
        except (KeyError, ValueError):
            raise ApiError(400, "invalid", "location is not valid", "location") from None
        number(lat, -90, 90, "location")
        number(lon, -180, 180, "location")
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
        except Exception as e:  # network or shape of the answer: the weather is never essential
            if hit:
                return hit[1]
            raise ApiError(502, "no_weather", "no weather forecast") from e
        if len(self.weather) > 200:
            self.weather.clear()
        self.weather[(lat, lon)] = (time.time(), {"days": days})
        return {"days": days}

    def geocode(self, query):
        q = text((query.get("q") or [""])[0], 80, "city", True)
        lang = (query.get("lang") or [""])[0]
        params = urllib.parse.urlencode({"name": q, "count": 6, "language": lang if lang in LANGUAGES else "en"})
        try:
            found = fetch_json(f"https://geocoding-api.open-meteo.com/v1/search?{params}").get("results") or []
            return {"results": [{"name": r["name"], "region": r.get("admin1", ""), "country": r.get("country", ""),
                                 "lat": r["latitude"], "lon": r["longitude"]} for r in found]}
        except Exception as e:
            raise ApiError(502, "search", "searching is not possible right now") from e


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 60
    app = None

    def log_message(self, fmt, *args):
        pass

    def allowed(self):
        ip = self.client_address[0].removeprefix("::ffff:")
        return ip in (INGRESS_IP, "127.0.0.1") or self.app.options.get("direct_access") is True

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
                return self.json({"error": "open the app through Home Assistant", "code": "ingress"}, 403)
            url = urllib.parse.urlsplit(self.path)
            path = urllib.parse.unquote(url.path)
            if path.startswith("/api/"):
                return self.json(self.api(path[5:], urllib.parse.parse_qs(url.query)))
            need(self.command in ("GET", "HEAD"), "method", "method not allowed", 405)
            if path.startswith("/media/"):
                name = path[7:]
                need(MEDIA_RE.match(name) and (MEDIA / name).is_file(), "not_found", "not found", 404)
                return self.send_file(MEDIA / name, "private, max-age=31536000, immutable")
            return self.static(path)
        except ApiError as e:
            self.json({"error": str(e), "code": e.code, "field": e.field}, e.status)
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            self.close_connection = True
        except Exception as e:
            print(f"Error in {self.command} {self.path.split('?')[0]}: {e!r}")
            self.close_connection = True
            self.json({"error": "something went wrong on the server", "code": "server"}, 500)

    do_GET = do_HEAD = do_POST = do_PUT = do_DELETE = handle_any

    def static(self, path):
        rel = path.lstrip("/") or "index.html"
        if rel == "sw.js":
            js = (WEB / "sw.js").read_text("utf-8").replace("__VERSION__", self.app.version)
            js = js.replace('"__FILES__"', json.dumps(self.app.files))
            return self.send(200, js.encode(), "text/javascript; charset=utf-8")
        need(rel in self.app.files, "not_found", "not found", 404)
        return self.send_file(WEB / rel, "no-cache")

    def send_file(self, file, cache):
        ctype = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
        if ctype.startswith(("text/", "application/json")):
            ctype += "; charset=utf-8"
        data = file.read_bytes()
        # Safari only plays audio when the server supports Range.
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
            raise ApiError(413, "too_big", "the request is too big")
        raw = self.rfile.read(size)
        # Another domain cannot send JSON without CORS permission; this prevents CSRF.
        need(self.headers.get("Content-Type", "").startswith("application/json"), "json", "JSON expected", 415)
        try:
            data = json.loads(raw)
        except ValueError:
            raise ApiError(400, "json", "invalid JSON") from None
        need(isinstance(data, dict), "json", "invalid JSON")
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
        need(app.is_parent(self.headers.get("X-Parent-Token", "")), "login", "log in again as a parent", 401)
        if route == ("GET", "geocode"):
            return app.geocode(query)
        if route == ("PUT", "family"):
            return app.put_family(body)
        if route == ("PUT", "language"):
            return app.set_language(body.get("lang"))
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
        raise ApiError(404, "not_found", "not found")


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):  # a tablet that hung up is not an error
            super().handle_error(request, client_address)


def serve(port=8099, host="0.0.0.0"):
    Handler.app = App()
    return Server((host, port), Handler)


if __name__ == "__main__":
    import mcp_server

    port = int(os.environ.get("PORT", 8099))
    app_server = serve(port)
    mcp = mcp_server.serve(Handler.app, int(os.environ.get("MCP_PORT", 8098)))
    threading.Thread(target=mcp.serve_forever, daemon=True).start()
    print(f"Little Expedition is running on port {port}")
    app_server.serve_forever()
