"""Structural lint: unique names, valid connections, reachability, expression hygiene, node references, JS syntax of Code nodes."""
import json, os, re, subprocess, sys, tempfile, glob
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "workflows")
TRIG = ("webhook", "executeWorkflowTrigger", "errorTrigger")
bad = 0
def err(f, m):
    global bad; bad += 1; print(f"  {f}: {m}")
def strings(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for v in o.values(): yield from strings(v)
    elif isinstance(o, list):
        for v in o: yield from strings(v)
for p in sorted(glob.glob(os.path.join(D, "*.json"))):
    f = os.path.basename(p); wf = json.load(open(p))
    names = [n["name"] for n in wf["nodes"]]
    if len(names) != len(set(names)): err(f, "duplicate node names")
    ids = [n["id"] for n in wf["nodes"]]
    if len(ids) != len(set(ids)): err(f, "duplicate node ids")
    S = set(names)
    adj = {}
    for a, kinds in wf["connections"].items():
        if a not in S: err(f, f"connection from unknown node {a}")
        for kind, outs in kinds.items():
            for out in outs:
                for c in out:
                    if c["node"] not in S: err(f, f"{a} -> unknown node {c['node']}")
                    if kind == "main": adj.setdefault(a, set()).add(c["node"])
    # reachability over main links
    start = [n["name"] for n in wf["nodes"] if n["type"].split(".")[-1] in TRIG]
    if not start: err(f, "no trigger")
    seen, st = set(), list(start)
    while st:
        x = st.pop()
        if x in seen: continue
        seen.add(x); st += list(adj.get(x, []))
    ai_src = {a for a, k in wf["connections"].items() if any(t != "main" for t in k)}
    for n in wf["nodes"]:
        if n["type"].endswith("stickyNote") or n["name"] in ai_src: continue
        if n["name"] not in seen: err(f, f"unreachable node: {n['name']}")
    # AI sub-nodes must attach to something
    for a in ai_src:
        for kind, outs in wf["connections"][a].items():
            if kind != "main" and not any(outs): err(f, f"{a} has no {kind} target")
    # expression hygiene + references
    for n in wf["nodes"]:
        for s in strings(n["parameters"]):
            if "{{" in s:
                segs = s.split("{{")[1:]
                for seg in segs:
                    if seg.count("}}") != 1 or not seg.rstrip().endswith("}}") and "}}" in seg[:-2] and False:
                        pass
                    if "}}" not in seg: err(f, f"{n['name']}: unclosed {{{{ in {s[:70]}")
                    elif seg.index("}}") != seg.rindex("}}") : err(f, f"{n['name']}: stray '}}}}' inside an expression (add spaces): {seg[:80]}")
            for ref in re.findall(r"\$\('([^']+)'\)", s):
                if ref not in S: err(f, f"{n['name']}: references unknown node '{ref}'")
        if n["type"].endswith(".code"):
            js = n["parameters"]["jsCode"]
            with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as t:
                t.write("(async function(){\n" + js + "\n})")
            r = subprocess.run(["node", "--check", t.name], capture_output=True, text=True)
            if r.returncode: err(f, f"{n['name']}: JS syntax error: {r.stderr.splitlines()[0:4]}")
            os.unlink(t.name)
    # credential names used
    print(f"{f}: {len(wf['nodes'])} nodes, {sum(len(o) for k in wf['connections'].values() for ks in k.values() for o in ks)} links")
print("GRAPH LINT:", "clean" if not bad else f"{bad} problem(s)")
sys.exit(1 if bad else 0)
