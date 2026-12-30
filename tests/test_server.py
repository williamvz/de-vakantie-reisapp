import json
import os
import re
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

os.environ["DATA_DIR"] = tempfile.mkdtemp()
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "little_expedition/server"))
import app as server  # noqa: E402
import mcp_server  # noqa: E402

PNG = "data:image/png;base64,iVBORw0KGgo="


class Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.web = server.serve(0, "127.0.0.1")
        cls.app = server.Handler.app
        cls.mcp = mcp_server.serve(cls.app, 0, "127.0.0.1")
        for s in (cls.web, cls.mcp):
            threading.Thread(target=s.serve_forever, daemon=True).start()
        cls.token = cls.req("POST", "/api/login", {"pin": "1234"})[1]["token"]
        cls.key = cls.req("POST", "/api/mcp-key", {}, cls.token)[1]["key"]

    @classmethod
    def req(cls, method, path, body=None, token="", port=None, headers=None):
        port = port or cls.web.server_port
        r = urllib.request.Request(f"http://127.0.0.1:{port}{path}", method=method,
                                   data=None if body is None else json.dumps(body).encode(),
                                   headers={"Content-Type": "application/json", "X-Parent-Token": token, **(headers or {})})
        try:
            with urllib.request.urlopen(r) as f:
                status, raw = f.status, f.read()
        except urllib.error.HTTPError as e:
            status, raw = e.code, e.read()
        try:
            return status, json.loads(raw)
        except ValueError:
            return status, raw

    def rpc(self, method, params=None, key=None, headers=None):
        return self.req("POST", "/mcp", {"jsonrpc": "2.0", "id": 1, "method": method, "params": params or {}},
                        port=self.mcp.server_port, headers={"Authorization": f"Bearer {key or self.key}", **(headers or {})})

    def tool(self, tool, /, **args):
        r = self.rpc("tools/call", {"name": tool, "arguments": args})[1]["result"]
        t = r["content"][0]["text"]
        return r["isError"], (t if r["isError"] else json.loads(t))


class WebTest(Base):
    def test_parent_only(self):
        self.assertEqual(self.req("PUT", "/api/family", {"family": []})[0], 401)
        self.assertEqual(self.req("POST", "/api/mcp-key", {})[0], 401)
        self.assertEqual(self.req("POST", "/api/login", {"pin": "9999"})[0], 403)

    def test_no_traversal(self):
        for p in ("/../server/app.py", "/%2e%2e/server/app.py", "/media/../expedition.json", "/LICENSE"):
            self.assertEqual(self.req("GET", p)[0], 404, p)

    def test_only_ingress(self):
        h = server.Handler.__new__(server.Handler)
        for ip, ok in (("172.30.32.2", True), ("192.168.1.9", False)):
            h.client_address = (ip, 1)
            self.assertEqual(h.allowed(), ok)

    def test_progress_newest_wins_and_media(self):
        fam = self.req("PUT", "/api/family", {"family": [{"name": "Kid", "role": "child", "age": 5}]}, self.token)[1]
        who = fam["family"][0]["id"]
        op = lambda v, at, key="mood:t:d": {"who": who, "key": key, "value": v, "at": at}  # noqa: E731
        self.req("POST", "/api/progress", {"ops": [op("nice", 20)]})
        s, r = self.req("POST", "/api/progress", {"ops": [op("angry", 10), op(PNG, 5, "draw:t:d"), op("x", 1, "../evil"),
                                                         {"who": "gone", "key": "a:b", "value": 1, "at": 1}]})
        self.assertEqual(s, 200)
        self.assertEqual(r["progress"][who]["mood:t:d"]["v"], "nice")
        name = r["progress"][who]["draw:t:d"]["v"]["media"]
        self.assertEqual(self.req("GET", "/media/" + name)[0], 200)
        self.assertEqual(len(r["progress"][who]), 2)

    def test_upload_types(self):
        self.assertEqual(self.req("POST", "/api/upload", {"data": "data:image/svg+xml;base64,PHN2Zz4="}, self.token)[0], 400)

    def test_trip_conflict(self):
        trip = {"title": "R", "start": "2027-07-10", "days": [{"title": "d", "lat": 1, "lon": 1, "acts": []}]}
        t = self.req("PUT", "/api/trip", trip, self.token)[1]["trip"]
        self.assertEqual(self.req("PUT", "/api/trip", t, self.token)[1]["trip"]["rev"], 2)
        self.assertEqual(self.req("PUT", "/api/trip", t, self.token)[0], 409)
        self.assertEqual(self.req("PUT", "/api/trip", {**trip, "start": "2027-13-40"}, self.token)[0], 400)

    def test_weather_is_cached_and_optional(self):
        calls, real = [], server.fetch_json
        self.addCleanup(setattr, server, "fetch_json", real)

        def fake(url):
            calls.append(url)
            return {"daily": {"time": ["2027-07-10"], "weather_code": [61], "temperature_2m_max": [17.2],
                              "temperature_2m_min": [9.1], "precipitation_probability_max": [80]}}
        server.fetch_json = fake
        for _ in range(2):
            s, r = self.req("GET", "/api/weather?lat=60.39&lon=5.32")
            self.assertEqual((s, r["days"]["2027-07-10"]["code"]), (200, 61))
        self.assertEqual(len(calls), 1)

        def broken(url):
            raise OSError
        server.fetch_json = broken
        self.assertEqual(self.req("GET", "/api/weather?lat=1&lon=1")[0], 502)
        self.assertEqual(self.req("GET", "/api/weather?lat=nan&lon=1")[0], 400)

    def test_errors_have_a_code_the_app_can_translate(self):
        s, r = self.req("PUT", "/api/family", {"family": [{"name": "", "role": "child", "age": 5}]}, self.token)
        self.assertEqual((s, r["code"], r["field"]), (400, "missing", "name"))
        source = (Path(server.__file__)).read_text("utf-8")
        used = set(re.findall(r'(?:need\(.+?, |ApiError\(\d+, |"code": )"([a-z_]+)",? ?["f})]', source))
        internal = {"not_found", "method", "json", "weather_off", "no_weather", "too_many"}
        self.assertLessEqual(used - internal, set(UI["en"]["errors"]))
        self.assertLessEqual({"wrong_pin", "conflict", "too_long"}, used)

    def test_language(self):
        self.assertEqual(self.req("PUT", "/api/language", {"lang": "nl"})[0], 401)
        self.assertEqual(self.req("PUT", "/api/language", {"lang": "nl"}, self.token)[1]["lang"], "nl")
        for bad in ("xx", None, ["nl"]):
            self.assertEqual(self.req("PUT", "/api/language", {"lang": bad}, self.token)[0], 400)
        member = {"name": "Kid", "role": "child", "age": 5, "lang": "en"}
        self.assertEqual(self.req("PUT", "/api/family", {"family": [member]}, self.token)[1]["family"][0]["lang"], "en")
        self.assertEqual(self.req("PUT", "/api/family", {"family": [{**member, "lang": "xx"}]}, self.token)[0], 400)


def flat(value, path=""):
    """All texts with their path, so two languages can be compared."""
    if isinstance(value, dict) and not {"one", "other"} <= set(value):
        return {k: v for key, x in value.items() for k, v in flat(x, f"{path}.{key}".strip(".")).items()}
    return {path: value}


UI = {k: json.loads((server.WEB / f"i18n/{k}/ui.json").read_text("utf-8")) for k in mcp_server.LANGUAGES}


class LanguageTest(unittest.TestCase):
    def test_interface_is_complete(self):
        en = flat(UI["en"])
        for lang in mcp_server.LANGUAGES:
            ui = flat(UI[lang])
            self.assertEqual(set(en) ^ set(ui), set(), lang)
            for key, value in ui.items():
                self.assertTrue(value, f"{lang} {key}")
                holes = [set(re.findall(r"\{\w+\}", json.dumps(v))) for v in (en[key], value)]
                self.assertEqual(*holes, f"{lang} {key}")
            self.assertEqual(set(ui_types := UI[lang]["types"]), set(mcp_server.TYPES))
            self.assertTrue(all(set(t) >= {"name", *server.LEVELS, "missions"} for t in ui_types.values()))
            self.assertLessEqual({*mcp_server.ANIMALS, *(p["icon"] for p in mcp_server.PLACES)}, set(UI[lang]["words"]))
            self.assertEqual(set(UI[lang]["interests"]), set(mcp_server.INTERESTS))
            self.assertEqual(len(UI[lang]["ranks"]), 6)

    def test_every_text_in_the_code_exists(self):
        known = set()
        for key in flat(UI["en"]):
            parts = key.split(".")
            known |= {".".join(parts[:i + 1]) for i in range(len(parts))}
        for file in (server.WEB / "js").glob("*.js"):
            names = "tr|entry" if file.name == "art.js" else "L|entry"  # in art.js, L draws a line
            for key in re.findall(rf"\b(?:{names})\('([^']+)'", file.read_text("utf-8")):
                self.assertIn(key.rstrip("."), known, file.name)

    def test_stories(self):
        ids = {p["id"] for p in mcp_server.PLACES}
        for p in mcp_server.PLACES:
            self.assertIn(p["type"], mcp_server.TYPES)
            self.assertIn(p["animal"], mcp_server.ANIMALS)
        en = mcp_server.STORIES["en"]
        for lang, stories in mcp_server.STORIES.items():
            self.assertEqual(set(stories), ids)
            for key, story in stories.items():
                c = server.clean_content(story)
                self.assertEqual({**c, "name": story["name"]}, story, f"{lang} {key}")
                self.assertEqual([t[0] for t in c["timeline"]], [t[0] for t in en[key]["timeline"]], f"{lang} {key}")
                self.assertEqual([len(q[1]) for q in c["quiz_adventurer"]], [len(q[1]) for q in en[key]["quiz_adventurer"]])
                self.assertEqual([q[2] for q in c["quiz_adventurer"]], [q[2] for q in en[key]["quiz_adventurer"]], f"{lang} {key}")
                self.assertEqual(c["quiz_explorer"][2], en[key]["quiz_explorer"][2], f"{lang} {key}")
                self.assertEqual(set(c["facts"]), set(en[key]["facts"]))
                self.assertLessEqual(set(c["facts"]), set(mcp_server.INTERESTS))
                self.assertEqual(set(c["missions"]), set(server.LEVELS))

    def test_example_trip(self):
        for lang in mcp_server.LANGUAGES:
            t = json.loads((server.WEB / f"i18n/{lang}/trip.json").read_text("utf-8"))
            server.clean_trip({**t, "start": "2027-07-10"})
            for d in t["days"]:
                for a in d["acts"]:
                    self.assertIn(a["type"], mcp_server.TYPES)
                    self.assertIn(a["part"], UI["en"]["parts"])
                    self.assertIn(a.get("placeId", "bergen"), mcp_server.BY_ID)


class McpTest(Base):
    def test_auth(self):
        self.assertEqual(self.rpc("tools/list", key="wrong")[0], 401)
        self.assertEqual(self.rpc("tools/list", headers={"Origin": "https://evil.example"})[0], 403)
        self.assertEqual(self.req("GET", "/api/state", port=self.mcp.server_port)[0], 404)

    def test_versions(self):
        self.assertEqual(self.rpc("initialize", {"protocolVersion": "2025-06-18"})[1]["result"]["protocolVersion"], "2025-06-18")
        meta = {"_meta": {"io.modelcontextprotocol/protocolVersion": "2026-07-28"}}
        self.assertEqual(self.rpc("server/discover", meta)[0], 400)  # headers missing
        s, r = self.rpc("server/discover", meta, headers={"MCP-Protocol-Version": "2026-07-28", "Mcp-Method": "server/discover"})
        self.assertEqual((s, r["result"]["resultType"]), (200, "complete"))

    def test_plan_a_trip(self):
        err, r = self.tool("save_companion", name="Test", age=9, reads=True, interests=["history"])
        self.assertFalse(err, r)
        pid = r["companion"]["id"]
        err, r = self.tool("save_companion", id=pid, age=10)
        self.assertEqual((r["companion"]["age"], r["companion"]["interests"]), (10, ["history"]))
        content = {"spotter": "Look!", "adventurer": "Lots of text", "timeline": [{"year": 1900, "title": "T", "text": "x"}],
                   "quiz_adventurer": [{"question": "?", "answers": ["a", "b"], "correct": 1}],
                   "word": {"local": "hus", "translation": "house"}}
        day = {"title": "Day", "city": "Odda", "lat": 60.07, "lon": 6.55,
               "acts": [{"title": "Bergen", "placeId": "bergen"}, {"title": "Own place", "type": "hiking", "content": content}]}
        err, r = self.tool("create_trip", title="Trip", start="2027-07-10", days=[day])
        self.assertFalse(err, r)
        trip = r["trip"]
        acts = trip["days"][0]["acts"]
        self.assertEqual(acts[0]["type"], "city")
        self.assertEqual(acts[1]["content"]["quiz_adventurer"], [["?", ["a", "b"], 1]])
        self.assertEqual(acts[1]["content"]["word"], ["hus", "house"])
        # changing with only an id keeps everything else
        err, r = self.tool("save_day", trip_id=trip["id"], day={"id": trip["days"][0]["id"], "acts": [{"id": acts[1]["id"], "title": "New"}]})
        self.assertFalse(err, r)
        self.assertEqual((r["day"]["city"], r["day"]["acts"][0]["content"]["spotter"]), ("Odda", "Look!"))
        err, r = self.tool("save_day", trip_id=trip["id"], position=1, day={**day, "acts": []})
        self.assertEqual(r["day_number"], 1)
        self.assertFalse(self.tool("update_trip", trip_id=trip["id"], title="Other")[0])
        self.assertTrue(self.tool("save_day", trip_id=trip["id"], day={"title": "x"})[0])
        self.assertTrue(self.tool("create_trip", title="x", start="2027-07-10", days=[{**day, "acts": [{"title": "x", "placeId": "fake"}]}])[0])
        self.assertFalse(self.tool("delete_trip", trip_id=trip["id"])[0])

    def test_places_in_the_family_language(self):
        self.addCleanup(self.app.store.commit, lambda db: db.update(lang=None))
        for lang, word in (("en", "waterfall"), ("nl", "waterval")):
            self.app.set_language(lang)
            self.assertEqual(self.tool("overview")[1]["family_language"], lang)
            found = {p["placeId"]: p for p in self.tool("search_places", query=word)[1]["places"]}
            self.assertEqual(found["flam"]["about"], mcp_server.STORIES[lang]["flam"]["explorer"])
        self.assertEqual(len(self.tool("search_places")[1]["places"]), len(mcp_server.PLACES))


if __name__ == "__main__":
    unittest.main()
