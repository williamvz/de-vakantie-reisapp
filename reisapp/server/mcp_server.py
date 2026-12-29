"""MCP-server: laat Claude reisgenoten en reizen beheren.

Draait op een eigen poort, zodat je alleen dít deel naar buiten hoeft te openen en niet de app.
Stateless Streamable HTTP; spreekt zowel de versies met `initialize` als 2026-07-28 (`server/discover`).
"""
import copy
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26"]
MODERN = "2026-07-28"
META = "io.modelcontextprotocol/"
INFO = {"name": "vakantie-reisapp", "title": "De Vakantie-Reisapp", "version": "1.0.0"}
MAX_BODY = 2 * 1024 * 1024
PLACES = json.loads((Path(__file__).resolve().parent.parent / "web/data/places.json").read_text("utf-8"))
BY_ID = {p["id"]: p for p in PLACES}
TYPES = ["rijden", "veerboot", "vliegtuig", "trein", "boottocht", "wandelen", "stad", "museum", "viking", "kerk",
         "pretpark", "dieren", "strand", "zwemmen", "gletsjer", "kamperen", "slapen", "eten", "vrij", "thuis"]
BUDDIES = ["trol", "vos", "papegaaiduiker", "eland", "ijsbeer", "zeehond", "konijn", "geit"]
ANIMALS = BUDDIES + ["walvis", "rendier"]
INTERESTS = ["geschiedenis", "dieren", "natuur", "techniek", "sport", "eten", "kunst"]

INSTRUCTIONS = """Je beheert de vakantie-app van een gezin. Kinderen bekijken hun reis van dag tot dag, elk op eigen niveau:
- kijker (leest nog niet): beeld en één of twee voorgelezen zinnetjes (veld k);
- ontdekker (leest net): twee of drie korte zinnen (veld o);
- avonturier (leest goed, ca. 9+): echte diepgang, tijdlijn, weetjes en quiz (veld a).
Begin met overzicht. Gebruik zoek_bestemmingen: heeft een plek al een placeId, dan is al het verhaal er al en is content overbodig.
Bestaat de plek niet, schrijf dan zelf content in het Nederlands voor alle drie de niveaus, passend bij de leeftijden en interesses
van de kinderen. Alleen feiten waar je zeker van bent. Verras-activiteiten (surprise) blijven voor kinderen dicht tot de dag zelf.
Bij wijzigen: geef het bestaande id mee; weggelaten velden blijven zoals ze zijn. Vraag de ouder om toestemming voor je iets verwijdert."""


def obj(props, required=()):
    return {"type": "object", "properties": props, "required": list(required), "additionalProperties": False}


def s(desc, **extra):
    return {"type": "string", "description": desc, **extra}


QUIZ = obj({"vraag": s("De vraag"), "antwoorden": {"type": "array", "items": {"type": "string"}, "minItems": 2, "maxItems": 4},
            "goed": {"type": "integer", "minimum": 0, "description": "Index (vanaf 0) van het goede antwoord"}},
           ["vraag", "antwoorden", "goed"])
CONTENT = obj({
    "k": s("Voorleeszin voor een kind dat nog niet leest"), "o": s("Korte tekst voor een beginnende lezer"),
    "a": s("Verdiepende tekst voor een goede lezer"),
    "animal": s("Dier bij deze plek", enum=ANIMALS),
    "quiz_ontdekker": QUIZ, "quiz_avonturier": {"type": "array", "items": QUIZ, "maxItems": 6},
    "tijdlijn": {"type": "array", "maxItems": 10, "description": "Voor de tijdmachine", "items": obj(
        {"jaar": {"type": "integer", "description": "Negatief is voor Christus"}, "titel": s("Kort"), "tekst": s("Eén of twee zinnen")},
        ["jaar", "titel", "tekst"])},
    "weetjes": obj({i: s(f"Weetje over {i}") for i in INTERESTS}),
    "missies": obj({"k": s("Doe-opdracht kijker"), "o": s("Doe-opdracht ontdekker"), "a": s("Doe-opdracht avonturier")}),
    "woord": obj({"lokaal": s("Woord in de landstaal"), "nederlands": s("Vertaling")}, ["lokaal", "nederlands"]),
})
ACT = obj({
    "id": s("Alleen bij het wijzigen van een bestaande activiteit"), "title": s("Titel, max 80 tekens"),
    "type": s("Bepaalt plaatje en geluid", enum=TYPES), "part": s("Dagdeel", enum=["ochtend", "middag", "avond"]),
    "time": s("Tijdstip uu:mm, optioneel"), "placeId": s("Id uit zoek_bestemmingen"),
    "note": s("Extra tekst voor kinderen die lezen"), "say": s("Vervangt de voorleeszin"),
    "surprise": {"type": "boolean", "description": "Blijft ingepakt tot de dag zelf"}, "content": CONTENT}, ["title"])
DAY = obj({
    "id": s("Alleen bij het wijzigen van een bestaande dag"), "title": s("Vrolijke dagtitel, max 80 tekens"),
    "city": s("Plaats waar ze die dag eindigen/slapen"), "lat": {"type": "number"}, "lon": {"type": "number"},
    "acts": {"type": "array", "items": ACT, "maxItems": 20,
             "description": "Het volledige programma in volgorde. Wat er niet in staat, verdwijnt van deze dag."}},
    ["title", "city", "lat", "lon", "acts"])


def tool(name, title, desc, schema, read=False, destroy=False):
    return {"name": name, "title": title, "description": desc, "inputSchema": schema,
            "annotations": {"title": title, "readOnlyHint": read, "destructiveHint": destroy, "openWorldHint": False}}


TOOLS = [
    tool("overzicht", "Bekijk gezin en reizen", "Alle reisgenoten en alle reizen met id, datum, dagen en programma. Begin hier.",
         obj({}), read=True),
    tool("zoek_bestemmingen", "Zoek bestemmingen", "Plekken in Scandinavië waarvoor de app al verhalen, quizzen en tijdlijnen heeft.",
         obj({"zoek": s("Naam, land (NO, SE, DK, FI) of soort. Leeg geeft alles.")}), read=True),
    tool("bewaar_reisgenoot", "Reisgenoot toevoegen of wijzigen",
         "Voeg een gezinslid toe, of wijzig er een door het id mee te geven.",
         obj({"id": s("Alleen bij wijzigen"), "name": s("Voornaam"), "role": s("Rol", enum=["kind", "ouder"]),
              "age": {"type": "integer", "minimum": 0, "maximum": 120}, "reads": {"type": "boolean", "description": "Kan zelf lezen"},
              "level": s("Ervaring; auto kiest op leeftijd en lezen", enum=["auto", "kijker", "ontdekker", "avonturier"]),
              "interests": {"type": "array", "items": {"type": "string", "enum": INTERESTS}},
              "buddy": s("Dier dat meereist", enum=BUDDIES), "color": s("Hexkleur, bv. #e8553d")})),
    tool("verwijder_reisgenoot", "Reisgenoot verwijderen", "Verwijdert een profiel.", obj({"id": s("Id")}, ["id"]), destroy=True),
    tool("maak_reis", "Nieuwe reis maken", "Maakt een reis met alle dagen. Dag 1 valt op de startdatum, daarna telt elke dag door.",
         obj({"title": s("Naam van de reis"), "start": s("Startdatum jjjj-mm-dd"),
              "days": {"type": "array", "items": DAY, "minItems": 1, "maxItems": 120}}, ["title", "start", "days"])),
    tool("wijzig_reis", "Reis hernoemen of verschuiven", "Past naam of startdatum aan; het programma blijft staan.",
         obj({"id": s("Reis-id"), "title": s("Nieuwe naam"), "start": s("Nieuwe startdatum jjjj-mm-dd")}, ["id"])),
    tool("bewaar_dag", "Dag toevoegen of wijzigen",
         "Wijzigt een dag (geef dag.id mee) of voegt er een toe. Behoud de id's van activiteiten die blijven, anders raken kinderen hun stickers kwijt.",
         obj({"reis_id": s("Reis-id"), "positie": {"type": "integer", "minimum": 1, "description": "Dagnummer voor een nieuwe dag; leeg is achteraan"},
              "dag": {**DAY, "required": []}}, ["reis_id", "dag"]), destroy=True),
    tool("verwijder_dag", "Dag verwijderen", "Haalt een dag weg; latere dagen schuiven een dag naar voren.",
         obj({"reis_id": s("Reis-id"), "dag_id": s("Dag-id")}, ["reis_id", "dag_id"]), destroy=True),
    tool("verwijder_reis", "Reis verwijderen", "Verwijdert een hele reis.", obj({"id": s("Reis-id")}, ["id"]), destroy=True),
]


class Mistake(Exception):
    """Fout die Claude kan lezen en herstellen."""


def content_in(c):
    """Leesbare veldnamen uit het schema naar de compacte vorm van places.json."""
    if not c:
        return None
    out = {k: c[k] for k in ("k", "o", "a", "animal") if c.get(k)}

    def q(v):
        return [v.get("vraag"), v.get("antwoorden"), v.get("goed")]
    if c.get("quiz_ontdekker"):
        out["oq"] = q(c["quiz_ontdekker"])
    if c.get("quiz_avonturier"):
        out["aq"] = [q(v) for v in c["quiz_avonturier"]]
    if c.get("tijdlijn"):
        out["time"] = [[r.get("jaar"), r.get("titel"), r.get("tekst")] for r in c["tijdlijn"]]
    if c.get("weetjes"):
        out["facts"] = c["weetjes"]
    if c.get("missies"):
        out["mission"] = c["missies"]
    if c.get("woord"):
        out["word"] = [c["woord"].get("lokaal"), c["woord"].get("nederlands")]
    return out


def merge_day(new, old=None):
    old = old or {}
    had = {a["id"]: a for a in old.get("acts", [])}
    day = {**old, **{k: v for k, v in new.items() if k != "acts"}}
    if "acts" in new:
        day["acts"] = []
        for a in new["acts"]:
            if a.get("id") and a["id"] not in had:
                raise Mistake(f"Activiteit {a['id']} bestaat niet op deze dag. Laat id weg voor een nieuwe activiteit.")
            if a.get("placeId") and a["placeId"] not in BY_ID:
                raise Mistake(f"placeId {a['placeId']} bestaat niet. Gebruik zoek_bestemmingen, of laat het weg en schrijf content.")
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
    raise Mistake(f"{what} {key} bestaat niet. Bekijk eerst het overzicht.")


def call(app, name, args):
    db = app.store.db
    if name == "overzicht":
        return {"reisgenoten": db["family"], "reizen": db["trips"]}
    if name == "zoek_bestemmingen":
        q = args.get("zoek", "").lower().strip()
        return {"bestemmingen": [{"placeId": p["id"], **{k: p[k] for k in ("name", "country", "type", "lat", "lon", "o")}}
                                 for p in PLACES if q in " ".join((p["name"], p["country"], p["type"], p["o"])).lower()]}
    if name == "bewaar_reisgenoot":
        with app.store.lock:
            family = copy.deepcopy(app.store.db["family"])
            if args.get("id"):
                find(family, args["id"], "Reisgenoot")
                family = [{**m, **args} if m["id"] == args["id"] else m for m in family]
            else:
                if args.get("role", "kind") == "kind" and "age" not in args:
                    raise Mistake("Geef de leeftijd van het kind mee: die bepaalt de ervaring.")
                if any(m["name"].lower() == str(args.get("name", "")).strip().lower() for m in family):
                    raise Mistake("Er is al een reisgenoot met deze naam. Geef het id mee om te wijzigen.")
                family.append({"role": "kind", "reads": args.get("age", 99) >= 7, "buddy": BUDDIES[len(family) % 6], **args})
            app.put_family({"family": family})
            saved = app.store.db["family"]
        return {"reisgenoot": next(m for m in saved if m["id"] == args["id"]) if args.get("id") else saved[-1]}
    if name == "verwijder_reisgenoot":
        with app.store.lock:
            find(app.store.db["family"], args["id"], "Reisgenoot")
            app.put_family({"family": [m for m in app.store.db["family"] if m["id"] != args["id"]]})
        return {"verwijderd": args["id"]}
    if name == "maak_reis":
        return {"reis": app.put_trip({"title": args.get("title"), "start": args.get("start"),
                                      "days": [merge_day({k: v for k, v in d.items() if k != "id"}) for d in args.get("days", [])]})["trip"]}
    if name == "verwijder_reis":
        find(db["trips"], args["id"], "Reis")
        app.delete_trip(args["id"])
        return {"verwijderd": args["id"]}
    with app.store.lock:
        trip = find(app.store.db["trips"], args.get("reis_id") or args.get("id"), "Reis")
        if name == "wijzig_reis":
            trip.update({k: args[k] for k in ("title", "start") if k in args})
            app.put_trip(trip)
            return {"reis": {k: trip[k] for k in ("id", "title", "start")}}
        if name == "verwijder_dag":
            find(trip["days"], args["dag_id"], "Dag")
            trip["days"] = [d for d in trip["days"] if d["id"] != args["dag_id"]]
            app.put_trip(trip)
            return {"verwijderd": args["dag_id"]}
        new = args["dag"]
        if new.get("id"):
            old = find(trip["days"], new["id"], "Dag")
            at = [d["id"] for d in trip["days"]].index(new["id"])
            trip["days"][at] = merge_day(new, old)
        else:
            at = min(args.get("positie", len(trip["days"]) + 1) - 1, len(trip["days"]))
            trip["days"].insert(at, merge_day(new))
        return {"dagnummer": at + 1, "dag": app.put_trip(trip)["trip"]["days"][at]}


def check(schema, value, where="invoer"):
    """Het kleine stukje JSON Schema dat onze tools gebruiken."""
    kinds = {"object": dict, "array": list, "string": str, "boolean": bool, "integer": int, "number": (int, float)}
    kind = schema["type"]
    if not isinstance(value, kinds[kind]) or (kind in ("integer", "number") and isinstance(value, bool)):
        raise Mistake(f"{where}: verwacht {kind}")
    if "enum" in schema and value not in schema["enum"]:
        raise Mistake(f"{where}: kies uit {', '.join(schema['enum'])}")
    if kind in ("integer", "number") and not schema.get("minimum", value) <= value <= schema.get("maximum", value):
        raise Mistake(f"{where}: buiten bereik")
    if kind == "array":
        if not schema.get("minItems", 0) <= len(value) <= schema.get("maxItems", 10_000):
            raise Mistake(f"{where}: verkeerd aantal")
        for i, v in enumerate(value):
            check(schema["items"], v, f"{where}[{i}]")
    if kind == "object":
        for k in schema["required"]:
            if k not in value:
                raise Mistake(f"{where}: {k} ontbreekt")
        for k, v in value.items():
            if k not in schema["properties"]:
                raise Mistake(f"{where}: onbekend veld {k}")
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
            raise RpcError(-32602, "Onbekende tool")
        try:
            args = params.get("arguments") or {}
            check(spec["inputSchema"], args)
            out = call(app, spec["name"], args)
            return {**done, "content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False)}], "isError": False}
        except Exception as e:
            if not (isinstance(e, Mistake) or hasattr(e, "status")):  # ApiError uit app.py heeft een status
                print(f"MCP-fout bij {spec['name']}: {e!r}")
                e = "Er ging iets mis op de server."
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
        if status >= 400:  # de body is misschien niet gelezen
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
            return self.reply(401, {"error": "Ongeldige of ontbrekende sleutel"}, WWW_Authenticate="Bearer")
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


def serve(app, port=8098, host="0.0.0.0"):
    Handler.app = app
    return Server((host, port), Handler)
