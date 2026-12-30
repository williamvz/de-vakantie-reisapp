"""MCP server: lets Claude manage travel companions and trips.

Runs on its own port, so that only this part has to be exposed to the internet and not the app itself.
Stateless Streamable HTTP; speaks both the versions with `initialize` and 2026-07-28 (`server/discover`).
"""
import copy
import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26"]
MODERN = "2026-07-28"
META = "io.modelcontextprotocol/"
INFO = {"name": "little-expedition", "title": "Little Expedition", "version": "1.0.0"}
MAX_BODY = 2 * 1024 * 1024
WEB = Path(__file__).resolve().parent.parent / "web"
PLACES = json.loads((WEB / "data/places.json").read_text("utf-8"))
LANGUAGES = list(json.loads((WEB / "i18n/languages.json").read_text("utf-8")))
STORIES = {k: json.loads((WEB / f"i18n/{k}/stories.json").read_text("utf-8")) for k in LANGUAGES}
BY_ID = {p["id"]: p for p in PLACES}
TYPES = ["driving", "ferry", "plane", "train", "boat", "hiking", "city", "museum", "viking", "church",
         "theme_park", "animals", "beach", "swimming", "glacier", "camping", "sleeping", "food", "free", "home"]
BUDDIES = ["troll", "fox", "puffin", "moose", "polar_bear", "seal", "rabbit", "goat"]
ANIMALS = BUDDIES + ["whale", "reindeer"]
INTERESTS = ["history", "animals", "nature", "technology", "sport", "food", "art"]
LEVELS = ["spotter", "explorer", "adventurer"]

INSTRUCTIONS = """You manage a family's holiday app. Children follow their trip day by day, each at their own level:
- spotter (cannot read yet): pictures and one or two short sentences that are read aloud;
- explorer (just learning to read): two or three short sentences;
- adventurer (reads well, about 9+): real depth, with a timeline, facts and a quiz.
Start with overview. It also gives the family language: write all titles and stories in that language, unless the parent asks otherwise.
Use search_places: if a place already has a placeId, its whole story is already there in every language, so content is not needed.
If the place does not exist, write content yourself for all three levels, suited to the ages and interests of the children.
Only use facts you are sure of. Surprise activities stay closed for children until the day itself.
When changing something, pass the existing id; fields you leave out stay as they are. Ask the parent for permission before you delete anything."""


def obj(props, required=()):
    return {"type": "object", "properties": props, "required": list(required), "additionalProperties": False}


def s(desc, **extra):
    return {"type": "string", "description": desc, **extra}


QUIZ = obj({"question": s("The question"), "answers": {"type": "array", "items": {"type": "string"}, "minItems": 2, "maxItems": 4},
            "correct": {"type": "integer", "minimum": 0, "description": "Index (from 0) of the right answer"}},
           ["question", "answers", "correct"])
CONTENT = obj({
    "spotter": s("Sentence to read aloud to a child who cannot read yet"), "explorer": s("Short text for a beginning reader"),
    "adventurer": s("In-depth text for a good reader"),
    "animal": s("Animal that goes with this place", enum=ANIMALS),
    "quiz_explorer": QUIZ, "quiz_adventurer": {"type": "array", "items": QUIZ, "maxItems": 6},
    "timeline": {"type": "array", "maxItems": 10, "description": "For the time machine", "items": obj(
        {"year": {"type": "integer", "description": "Negative means BC"}, "title": s("Short"), "text": s("One or two sentences")},
        ["year", "title", "text"])},
    "facts": obj({i: s(f"Fact about {i}") for i in INTERESTS}),
    "missions": obj({k: s(f"Something to do for the {k}") for k in LEVELS}),
    "word": obj({"local": s("Word in the language of the country"), "translation": s("Translation")}, ["local", "translation"]),
})
ACT = obj({
    "id": s("Only when changing an existing activity"), "title": s("Title, at most 80 characters"),
    "type": s("Determines picture and sound", enum=TYPES), "part": s("Part of the day", enum=["morning", "afternoon", "evening"]),
    "time": s("Time hh:mm, optional"), "placeId": s("Id from search_places"),
    "note": s("Extra text for children who can read"), "say": s("Replaces the sentence that is read aloud"),
    "surprise": {"type": "boolean", "description": "Stays wrapped until the day itself"}, "content": CONTENT}, ["title"])
DAY = obj({
    "id": s("Only when changing an existing day"), "title": s("Cheerful title of the day, at most 80 characters"),
    "city": s("Place where they end the day or sleep"), "lat": {"type": "number"}, "lon": {"type": "number"},
    "acts": {"type": "array", "items": ACT, "maxItems": 20,
             "description": "The complete programme, in order. Whatever is not in here disappears from this day."}},
    ["title", "city", "lat", "lon", "acts"])


def tool(name, title, desc, schema, read=False, destroy=False):
    return {"name": name, "title": title, "description": desc, "inputSchema": schema,
            "annotations": {"title": title, "readOnlyHint": read, "destructiveHint": destroy, "openWorldHint": False}}


TOOLS = [
    tool("overview", "View family and trips", "The family language, all companions and all trips with id, date, days and programme. Start here.",
         obj({}), read=True),
    tool("search_places", "Search places", "Places in Scandinavia for which the app already has stories, quizzes and timelines.",
         obj({"query": s("Name, country (NO, SE, DK, FI) or type. Empty returns everything.")}), read=True),
    tool("save_companion", "Add or change companion",
         "Add a family member, or change one by passing the id.",
         obj({"id": s("Only when changing"), "name": s("First name"), "role": s("Role", enum=["child", "parent"]),
              "age": {"type": "integer", "minimum": 0, "maximum": 120}, "reads": {"type": "boolean", "description": "Can read on their own"},
              "level": s("Experience; auto chooses by age and reading", enum=["auto", *LEVELS]),
              "lang": s("Language of the app for this person; empty is the family language", enum=["", *LANGUAGES]),
              "interests": {"type": "array", "items": {"type": "string", "enum": INTERESTS}},
              "buddy": s("Animal that travels along", enum=BUDDIES), "color": s("Hex colour, e.g. #e8553d")})),
    tool("delete_companion", "Delete companion", "Deletes a profile.", obj({"id": s("Id")}, ["id"]), destroy=True),
    tool("create_trip", "Create new trip", "Creates a trip with all its days. Day 1 is the start date, every next day counts on from there.",
         obj({"title": s("Name of the trip"), "start": s("Start date yyyy-mm-dd"),
              "days": {"type": "array", "items": DAY, "minItems": 1, "maxItems": 120}}, ["title", "start", "days"])),
    tool("update_trip", "Rename or move trip", "Changes the name or the start date; the programme stays as it is.",
         obj({"trip_id": s("Trip id"), "title": s("New name"), "start": s("New start date yyyy-mm-dd")}, ["trip_id"])),
    tool("save_day", "Add or change day",
         "Changes a day (pass day.id) or adds one. Keep the ids of activities that stay, otherwise children lose their stickers.",
         obj({"trip_id": s("Trip id"), "position": {"type": "integer", "minimum": 1, "description": "Day number for a new day; empty means at the end"},
              "day": {**DAY, "required": []}}, ["trip_id", "day"]), destroy=True),
    tool("delete_day", "Delete day", "Removes a day; later days move forward by one day.",
         obj({"trip_id": s("Trip id"), "day_id": s("Day id")}, ["trip_id", "day_id"]), destroy=True),
    tool("delete_trip", "Delete trip", "Deletes a whole trip.", obj({"trip_id": s("Trip id")}, ["trip_id"]), destroy=True),
]


class Mistake(Exception):
    """An error that Claude can read and correct."""


def content_in(c):
    """From the readable objects in the schema to the compact lists of stories.json."""
    if not c:
        return None
    out = dict(c)

    def q(v):
        return [v["question"], v["answers"], v["correct"]]
    if c.get("quiz_explorer"):
        out["quiz_explorer"] = q(c["quiz_explorer"])
    if c.get("quiz_adventurer"):
        out["quiz_adventurer"] = [q(v) for v in c["quiz_adventurer"]]
    if c.get("timeline"):
        out["timeline"] = [[v["year"], v["title"], v["text"]] for v in c["timeline"]]
    if c.get("word"):
        out["word"] = [c["word"]["local"], c["word"]["translation"]]
    return out


def merge_day(new, old=None):
    old = old or {}
    had = {a["id"]: a for a in old.get("acts", [])}
    day = {**old, **{k: v for k, v in new.items() if k != "acts"}}
    if "acts" in new:
        day["acts"] = []
        for a in new["acts"]:
            if a.get("id") and a["id"] not in had:
                raise Mistake(f"Activity {a['id']} does not exist on this day. Leave out the id for a new activity.")
            if a.get("placeId") and a["placeId"] not in BY_ID:
                raise Mistake(f"placeId {a['placeId']} does not exist. Use search_places, or leave it out and write content.")
            act = {**had.get(a.get("id"), {}), **a}
            if "content" in a:
                act["content"] = content_in(a["content"])
            if not act.get("type") and act.get("placeId"):
                act["type"] = BY_ID[act["placeId"]]["type"]
            day["acts"].append(act)
    day.setdefault("acts", [])
    return day


def find(rows, key, what):
    for r in rows:
        if r["id"] == key:
            return copy.deepcopy(r)
    raise Mistake(f"{what} {key} does not exist. Look at the overview first.")


def call(app, name, args):
    db = app.store.db
    lang = db["lang"] or LANGUAGES[0]
    if name == "overview":
        return {"family_language": lang, "companions": db["family"], "trips": db["trips"]}
    if name == "search_places":
        q, found = args.get("query", "").lower().strip(), []
        for p in PLACES:
            told = [STORIES[k][p["id"]] for k in LANGUAGES]
            if q in " ".join([p["country"], p["type"], *(t[k] for t in told for k in ("name", "explorer"))]).lower():
                story = STORIES[lang][p["id"]]
                found.append({"placeId": p["id"], "name": story["name"], **{k: p[k] for k in ("country", "type", "lat", "lon")},
                              "about": story["explorer"]})
        return {"places": found}
    if name == "save_companion":
        with app.store.lock:
            family = copy.deepcopy(app.store.db["family"])
            if args.get("id"):
                find(family, args["id"], "Companion")
                family = [{**m, **args} if m["id"] == args["id"] else m for m in family]
            else:
                if args.get("role", "child") == "child" and "age" not in args:
                    raise Mistake("Pass the age of the child: it determines the experience.")
                if any(m["name"].lower() == str(args.get("name", "")).strip().lower() for m in family):
                    raise Mistake("There already is a companion with this name. Pass the id to change it.")
                family.append({"role": "child", "reads": args.get("age", 99) >= 7, "buddy": BUDDIES[len(family) % 6], **args})
            app.put_family({"family": family})
            saved = app.store.db["family"]
        return {"companion": next(m for m in saved if m["id"] == args["id"]) if args.get("id") else saved[-1]}
    if name == "delete_companion":
        with app.store.lock:
            find(app.store.db["family"], args["id"], "Companion")
            app.put_family({"family": [m for m in app.store.db["family"] if m["id"] != args["id"]]})
        return {"deleted": args["id"]}
    if name == "create_trip":
        return {"trip": app.put_trip({"title": args.get("title"), "start": args.get("start"),
                                      "days": [merge_day({k: v for k, v in d.items() if k != "id"}) for d in args.get("days", [])]})["trip"]}
    if name == "delete_trip":
        find(db["trips"], args["trip_id"], "Trip")
        app.delete_trip(args["trip_id"])
        return {"deleted": args["trip_id"]}
    with app.store.lock:
        trip = find(app.store.db["trips"], args["trip_id"], "Trip")
        if name == "update_trip":
            trip.update({k: args[k] for k in ("title", "start") if k in args})
            app.put_trip(trip)
            return {"trip": {k: trip[k] for k in ("id", "title", "start")}}
        if name == "delete_day":
            find(trip["days"], args["day_id"], "Day")
            trip["days"] = [d for d in trip["days"] if d["id"] != args["day_id"]]
            app.put_trip(trip)
            return {"deleted": args["day_id"]}
        new = args["day"]
        if new.get("id"):
            old = find(trip["days"], new["id"], "Day")
            at = [d["id"] for d in trip["days"]].index(new["id"])
            trip["days"][at] = merge_day(new, old)
        else:
            at = min(args.get("position", len(trip["days"]) + 1) - 1, len(trip["days"]))
            trip["days"].insert(at, merge_day(new))
        return {"day_number": at + 1, "day": app.put_trip(trip)["trip"]["days"][at]}


def check(schema, value, where="input"):
    """The small part of JSON Schema that our tools use."""
    kinds = {"object": dict, "array": list, "string": str, "boolean": bool, "integer": int, "number": (int, float)}
    kind = schema["type"]
    if not isinstance(value, kinds[kind]) or (kind in ("integer", "number") and isinstance(value, bool)):
        raise Mistake(f"{where}: expected {kind}")
    if "enum" in schema and value not in schema["enum"]:
        raise Mistake(f"{where}: choose from {', '.join(schema['enum'])}")
    if kind in ("integer", "number") and not schema.get("minimum", value) <= value <= schema.get("maximum", value):
        raise Mistake(f"{where}: out of range")
    if kind == "array":
        if not schema.get("minItems", 0) <= len(value) <= schema.get("maxItems", 10_000):
            raise Mistake(f"{where}: wrong number of items")
        for i, v in enumerate(value):
            check(schema["items"], v, f"{where}[{i}]")
    if kind == "object":
        for k in schema["required"]:
            if k not in value:
                raise Mistake(f"{where}: {k} is missing")
        for k, v in value.items():
            if k not in schema["properties"]:
                raise Mistake(f"{where}: unknown field {k}")
            check(schema["properties"][k], v, f"{where}.{k}")


class RpcError(Exception):
    def __init__(self, code, message, status=200, data=None):
        super().__init__(message)
        self.code, self.status, self.data = code, status, data


def dispatch(app, method, params):
    meta = params.get("_meta") if isinstance(params.get("_meta"), dict) else {}
    version = meta.get(META + "protocolVersion")
    if version is not None and version != MODERN and version not in LEGACY:
        raise RpcError(-32022, "Unsupported protocol version", 400,
                       {"supported": [MODERN, *LEGACY], "requested": version})
    modern = version == MODERN
    done = {"resultType": "complete"} if modern else {}
    if method == "initialize":
        asked = params.get("protocolVersion")
        return {"protocolVersion": asked if asked in LEGACY else LEGACY[0], "capabilities": {"tools": {}},
                "serverInfo": INFO, "instructions": INSTRUCTIONS}
    if method == "server/discover":
        return {"resultType": "complete", "supportedVersions": [MODERN, *LEGACY], "capabilities": {"tools": {}},
                "instructions": INSTRUCTIONS, "ttlMs": 3_600_000, "cacheScope": "private", "_meta": {META + "serverInfo": INFO}}
    if method == "ping":
        return done
    if method == "tools/list":
        return {**done, "tools": TOOLS, **({"ttlMs": 3_600_000, "cacheScope": "private"} if modern else {})}
    if method == "tools/call":
        spec = next((t for t in TOOLS if t["name"] == params.get("name")), None)
        if not spec:
            raise RpcError(-32602, "Unknown tool")
        try:
            args = params.get("arguments") or {}
            check(spec["inputSchema"], args)
            out = call(app, spec["name"], args)
            return {**done, "content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False)}], "isError": False}
        except Exception as e:
            if not (isinstance(e, Mistake) or hasattr(e, "status")):  # ApiError from app.py has a status
                print(f"MCP error in {spec['name']}: {e!r}")
                e = "Something went wrong on the server."
            return {**done, "content": [{"type": "text", "text": str(e)}], "isError": True}
    raise RpcError(-32601, "Method not found", 404 if modern else 200)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 60
    app = None

    def log_message(self, fmt, *args):
        pass

    def reply(self, status, data=None, **headers):
        raw = b"" if data is None else json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        if raw:
            self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        for k, v in headers.items():
            self.send_header(k.replace("_", "-"), v)
        if status >= 400:  # the body may not have been read
            self.close_connection = True
            self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(raw)

    def other(self):
        self.reply(405 if self.path.split("?")[0] == "/mcp" else 404, Allow="POST")

    do_GET = do_DELETE = do_PUT = other

    def do_POST(self):
        if self.path.split("?")[0] != "/mcp":
            return self.reply(404)
        if self.headers.get("Origin") not in (None, "https://claude.ai", "https://claude.com"):
            return self.reply(403)
        if not self.app.mcp_allowed(self.headers.get("Authorization", "")):
            return self.reply(401, {"error": "Invalid or missing key"}, WWW_Authenticate="Bearer")
        try:
            size = int(self.headers.get("Content-Length", ""))
        except ValueError:
            return self.reply(411)
        if not 0 < size <= MAX_BODY:
            return self.reply(413)
        rid = None
        try:
            try:
                msg = json.loads(self.rfile.read(size))
            except ValueError:
                raise RpcError(-32700, "Parse error", 400) from None
            if not isinstance(msg, dict) or not isinstance(msg.get("method"), str):
                raise RpcError(-32600, "Invalid Request", 400)
            if "id" not in msg:
                return self.reply(202)
            rid = msg["id"]
            params = msg.get("params") or {}
            if not isinstance(params, dict):
                raise RpcError(-32602, "Invalid params")
            meta = params.get("_meta") if isinstance(params.get("_meta"), dict) else {}
            if meta.get(META + "protocolVersion") == MODERN:
                if (self.headers.get("MCP-Protocol-Version") != MODERN
                        or self.headers.get("Mcp-Method") != msg["method"]):
                    raise RpcError(-32020, "Header mismatch", 400)
            self.reply(200, {"jsonrpc": "2.0", "id": rid, "result": dispatch(self.app, msg["method"], params)})
        except RpcError as e:
            err = {"code": e.code, "message": str(e), **({"data": e.data} if e.data else {})}
            self.reply(e.status, {"jsonrpc": "2.0", "id": rid, "error": err})
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            self.close_connection = True


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):  # a tablet that hung up is not an error
            super().handle_error(request, client_address)


def serve(app, port=8098, host="0.0.0.0"):
    Handler.app = app
    return Server((host, port), Handler)
