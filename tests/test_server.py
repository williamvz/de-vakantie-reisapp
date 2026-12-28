import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

os.environ["DATA_DIR"] = tempfile.mkdtemp()
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "reisapp/server"))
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
        for p in ("/../server/app.py", "/%2e%2e/server/app.py", "/media/../reisapp.json", "/LICENSE"):
            self.assertEqual(self.req("GET", p)[0], 404, p)

    def test_only_ingress(self):
        h = server.Handler.__new__(server.Handler)
        for ip, ok in (("172.30.32.2", True), ("192.168.1.9", False)):
            h.client_address = (ip, 1)
            self.assertEqual(h.allowed(), ok)

    def test_progress_newest_wins_and_media(self):
        fam = self.req("PUT", "/api/family", {"family": [{"name": "Kind", "role": "kind", "age": 5}]}, self.token)[1]
        who = fam["family"][0]["id"]
        op = lambda v, at, key="mood:t:d": {"who": who, "key": key, "value": v, "at": at}  # noqa: E731
        self.req("POST", "/api/progress", {"ops": [op("blij", 20)]})
        s, r = self.req("POST", "/api/progress", {"ops": [op("boos", 10), op(PNG, 5, "draw:t:d"), op("x", 1, "../kwaad"),
                                                         {"who": "weg", "key": "a:b", "value": 1, "at": 1}]})
        self.assertEqual(s, 200)
        self.assertEqual(r["progress"][who]["mood:t:d"]["v"], "blij")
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

    def test_library_and_template_are_valid(self):
        for p in mcp_server.PLACES:
            c = server.clean_content({k: p[k] for k in ("k", "o", "a", "animal", "oq", "aq", "time", "facts", "mission", "word")})
            self.assertEqual(c["time"], p["time"], p["id"])
            self.assertIn(p["type"], mcp_server.TYPES)
            self.assertIn(p["animal"], mcp_server.ANIMALS)
            self.assertLessEqual(set(p["facts"]), set(mcp_server.INTERESTS))
        t = json.loads((server.WEB / "data/template.json").read_text("utf-8"))
        server.clean_trip({**t, "start": "2027-07-10"})
        for d in t["days"]:
            for a in d["acts"]:
                self.assertIn(a["type"], mcp_server.TYPES)
                self.assertTrue(a.get("placeId", "bergen") in mcp_server.BY_ID)


class McpTest(Base):
    def test_auth(self):
        self.assertEqual(self.rpc("tools/list", key="fout")[0], 401)
        self.assertEqual(self.rpc("tools/list", headers={"Origin": "https://evil.example"})[0], 403)
        self.assertEqual(self.req("GET", "/api/state", port=self.mcp.server_port)[0], 404)

    def test_versions(self):
        self.assertEqual(self.rpc("initialize", {"protocolVersion": "2025-06-18"})[1]["result"]["protocolVersion"], "2025-06-18")
        meta = {"_meta": {"io.modelcontextprotocol/protocolVersion": "2026-07-28"}}
        self.assertEqual(self.rpc("server/discover", meta)[0], 400)  # headers ontbreken
        s, r = self.rpc("server/discover", meta, headers={"MCP-Protocol-Version": "2026-07-28", "Mcp-Method": "server/discover"})
        self.assertEqual((s, r["result"]["resultType"]), (200, "complete"))

    def test_plan_a_trip(self):
        err, r = self.tool("bewaar_reisgenoot", name="Test", age=9, reads=True, interests=["geschiedenis"])
        self.assertFalse(err, r)
        pid = r["reisgenoot"]["id"]
        err, r = self.tool("bewaar_reisgenoot", id=pid, age=10)
        self.assertEqual((r["reisgenoot"]["age"], r["reisgenoot"]["interests"]), (10, ["geschiedenis"]))
        content = {"k": "Kijk!", "a": "Veel tekst", "tijdlijn": [{"jaar": 1900, "titel": "T", "tekst": "x"}],
                   "quiz_avonturier": [{"vraag": "?", "antwoorden": ["a", "b"], "goed": 1}]}
        day = {"title": "Dag", "city": "Odda", "lat": 60.07, "lon": 6.55,
               "acts": [{"title": "Bergen", "placeId": "bergen"}, {"title": "Eigen plek", "type": "wandelen", "content": content}]}
        err, r = self.tool("maak_reis", title="Reis", start="2027-07-10", days=[day])
        self.assertFalse(err, r)
        trip = r["reis"]
        acts = trip["days"][0]["acts"]
        self.assertEqual(acts[0]["type"], "stad")
        self.assertEqual(acts[1]["content"]["aq"], [["?", ["a", "b"], 1]])
        # wijzigen met alleen een id houdt de rest vast
        err, r = self.tool("bewaar_dag", reis_id=trip["id"], dag={"id": trip["days"][0]["id"], "acts": [{"id": acts[1]["id"], "title": "Nieuw"}]})
        self.assertFalse(err, r)
        self.assertEqual((r["dag"]["city"], r["dag"]["acts"][0]["content"]["k"]), ("Odda", "Kijk!"))
        err, r = self.tool("bewaar_dag", reis_id=trip["id"], positie=1, dag={**day, "acts": []})
        self.assertEqual(r["dagnummer"], 1)
        self.assertTrue(self.tool("bewaar_dag", reis_id=trip["id"], dag={"title": "x"})[0])
        self.assertTrue(self.tool("maak_reis", title="x", start="2027-07-10", days=[{**day, "acts": [{"title": "x", "placeId": "nep"}]}])[0])
        self.assertFalse(self.tool("verwijder_reis", id=trip["id"])[0])


if __name__ == "__main__":
    unittest.main()
