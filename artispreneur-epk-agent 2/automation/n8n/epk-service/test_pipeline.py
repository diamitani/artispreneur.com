"""Run: python test_pipeline.py   (from this folder). Golden test: rebuilds Pat Dia's kit from raw platform data."""
import json, copy, pathlib, sys
import pipeline as P
from render import derive
from brief import brief
HERE=pathlib.Path(__file__).parent
gold=json.load(open(HERE.parent/'test-payloads'/'state.pat-dia.json'))
ok=True
def t(name,cond,detail=''):
    global ok; ok&=bool(cond); print(('PASS ' if cond else 'FAIL ')+name, detail)

# --- 1 merge_facts from raw jobs
def apple_job(profile,url):
    rows=[{"release":r["release"],"format":r["format"],"date":r["date"],"track":r["track"],"sec":r["sec"],"genre":r["genre"],"preview":f"https://audio-ssl.itunes.apple.com/x/{i}.m4a"} for i,r in enumerate(gold["facts"]["catalog"]) if r["profile"]==profile]
    return {"platform":"apple","url":url,"ok":True,"data":{"profile":profile,"rows":rows,"genre_tags":[]}}
jobs=[apple_job("Patrick Diamitani","https://music.apple.com/us/artist/patrick-diamitani/1361774146"),apple_job("Pat Dia","https://music.apple.com/us/artist/pat-dia/1739866561"),
 {"platform":"spotify","url":"https://open.spotify.com/artist/1ioo8TqdBc8RIzvSYkUS1y","ok":True,"data":{"profile":"Pat Dia","followers":None,"releases":[]}},
 {"platform":"youtube","url":"https://www.youtube.com/@patrickdiamitanimusic6241","ok":True,"data":{"title":"Patrick Diamitani Music","subs":3,"videos":6,"views":156,"likes":None,"comments":None,"credits":[{"label":"Production credit","value":"\"NO LIE (COLD WORLD),\" Dexter Curry (TruTunez) Ft. Marty Baller"}]}},
 {"platform":"other","url":"https://x.com/someone","ok":False,"skipped":"blocked by policy"}]
seed={"submission_id":"t1","slug":"pat-dia","artist":{"name":"Patrick Diamitani","alias":"Pat Dia","city":"Chicago"},"contact":{"email":"gptpat123@gmail.com"},"input":{"city":"Chicago"},"audiences":["general","booking","media","brand"]}
m=P.merge_facts(seed,jobs); st=m["state"]; d=derive(st)
t("merge: 23 releases",d["releases"]==23,d["releases"]); t("merge: 40 recordings (dupe flagged)",d["recordings"]==40,d["recordings"])
t("merge: 12 previews, one wave",len(m["previews"])==12 and sum(1 for p in m["previews"] if p.get("wave"))==1,len(m["previews"]))
t("merge: skipped link becomes open item",any("skipped" in x for x in st["open_items"]))
t("merge: two Apple profiles flagged",any("Two Apple" in x for x in st["open_items"]))
# --- 2 engagement
st=P.engagement(st); t("engagement: insufficient_data with 0 platforms with data",st["engagement"]["status"]=="insufficient_data")
syn=copy.deepcopy(st); syn["facts"]["platforms"]["youtube"]=[{"title":"A","subs":100,"videos":10,"views":1000,"likes":50,"comments":10,"posts_30d":4},{"title":"B","subs":200,"videos":5,"views":500,"likes":20,"comments":5,"posts_30d":2}]
sc=P.engagement(syn)["engagement"]; t("engagement: scored with 2 platforms",sc["status"]=="scored" and 0<=sc["score"]<=100,sc.get("score"))
# --- 3 analysis + assemble from the golden prose
audio={"sound_rows":[{"track":r["track"],"key":r["key"],"key_conf":r["key_conf"],"bpm_detected":r["bpm_detected"],"bpm_felt":r["bpm_felt"],"centroid":r["centroid"]} for r in gold["analysis"]["sound_rows"]],"wave":gold["analysis"]["wave"],"wave_caption":gold["analysis"]["wave_caption"]}
st=P.apply_analysis(st,{"themes":gold["analysis"]["themes"],"reading":gold["analysis"]["reading"],"lead":gold["analysis"]["lead"]},audio)
t("analysis: genre tags from catalog",set(st["analysis"]["genre_tags"])>={"Downtempo","Alternative","Electronic"},st["analysis"]["genre_tags"])
writer={"meta_description":gold["copy"]["meta_description"],"bio_short":gold["copy"]["bio_short"],"bio_std":gold["copy"]["bio_std"],"bio_long":gold["copy"]["bio_long"],"storyline":gold["storyline"],
        "views":{k:{x:v[x] for x in ("kicker","tagline","cta1","cta2","about_heading","about_pull","about_body","contact_title","contact_text","contact_btn","angles") if x in v} for k,v in gold["copy"]["views"].items()}}
st=P.assemble(st,writer)
t("assemble: 4 views with stats",set(st["copy"]["views"])=={"general","booking","media","brand"} and all(len(v["stats"])==4 for v in st["copy"]["views"].values()))
t("assemble: 3 featured cards",len(st["featured"])==3,[c["title"] for c in st["featured"]])
t("assemble: general release stat = 23",st["copy"]["views"]["general"]["stats"][0]["value"]==23)
# --- 4 audit
a=P.audit(st); t("audit: golden prose passes (only email warning)",a["pass"] and all(f["check"]=="email_unconfirmed" for f in a["findings"]),a["findings"])
bad=copy.deepcopy(st); bad["copy"]["bio_short"]=bad["copy"]["bio_short"].replace("23 releases","47 releases")
a2=P.audit(bad); t("audit: unsupported number caught",any(f["check"]=="unsupported_number" and "47" in f["detail"] for f in a2["findings"]))
bad2=copy.deepcopy(st); bad2["copy"]["views"]["media"]["tagline"]="A passionate, groundbreaking producer."
a3=P.audit(bad2); t("audit: banned phrases caught",sum(f["check"]=="banned_phrase" for f in a3["findings"])==2)
# --- 5 patch
r=P.patch(st,[{"op":"replace","path":"/contact/email","value":"book@patdia.com"}]); t("patch: email edit -> rerun render",r["rerun_from"]=="render" and r["state"]["contact"]["email"]=="book@patdia.com")
r=P.patch(st,[{"op":"replace","path":"/facts/catalog/0/track","value":"x"}]); t("patch: protected path rejected",len(r["rejected"])==1 and not r["applied"] and r["rerun_from"]=="none")
r=P.patch(st,[{"op":"replace","path":"/artist/city","value":"Brooklyn"}]); t("patch: city edit -> rerun write",r["rerun_from"]=="write")
r=P.patch(st,[{"op":"add","path":"/links/-","value":{"url":"https://soundcloud.com/x"}}],"render"); t("patch: new link -> rerun extract",r["rerun_from"]=="extract" or r["rejected"])
r=P.patch(st,[{"op":"replace","path":"/contact/email","value":"not-an-email"}]); t("patch: bad email rejected",len(r["rejected"])==1)
r=P.patch(st,[{"op":"replace","path":"/copy/views/booking/tagline","value":"New tagline."}]); t("patch: copy edit applied, minimal rerun render",r["rerun_from"]=="render" and r["state"]["copy"]["views"]["booking"]["tagline"]=="New tagline.")
t("next_incomplete resumes at write",P.next_incomplete({"phase_done":["extract","analyze"]})=="write")
# --- 6 package parity with delivered brief numbers
b=brief(st); t("brief: all 7 sections",all(f"## {i}." in b for i in range(1,8)))
sm=P.summary(st); t("summary: counts from code",sm["counts"]["releases"]==23 and sm["sound"]["bpm_median"]==78 and sm["sound"]["minor"]==10,(sm["counts"]["releases"],sm["sound"]["bpm_median"]))
t("summary: no follower counts leak","followers" not in json.dumps(sm))
# --- 7 output contract end to end: every run yields HTML, a PDF per view, the brief and the CSV
import os, base64
os.environ["EPK_SERVICE_KEY"]="k"
try:
    from fastapi.testclient import TestClient
    import app as A; A.KEY="k"
    cl=TestClient(A.app); H={"X-EPK-Key":"k"}
    r=cl.post("/package",json={"state":copy.deepcopy(st)},headers=H); t("package: 200",r.status_code==200,r.status_code)
    j=r.json(); names={f["name"]:base64.b64decode(f["b64"]) for f in j["files"]}
    t("package: html + brief + csv present",all(any(n.endswith(x) for n in names) for x in ("_epk.html","_brief.md","_discography.csv")),sorted(names))
    pdfs={n:v for n,v in names.items() if n.endswith(".pdf")}
    t("package: one real PDF per audience view",len(pdfs)==4 and all(v.startswith(b"%PDF") and len(v)>5000 for v in pdfs.values()),sorted(pdfs))
    t("package: manifest lists every required output",set(j["manifest"]["required"])=={"html","brief","pdf_general","pdf_booking","pdf_media","pdf_brand"})
    nog=copy.deepcopy(st); nog["copy"]["views"].pop("general")
    t("package: refuses a kit with no general view (500)",cl.post("/package",json={"state":nog},headers=H).status_code==500)
    t("package: rejects a bad key (401)",cl.post("/package",json={"state":st},headers={"X-EPK-Key":"x"}).status_code==401)
except ImportError as e:
    t("package e2e (needs fastapi, httpx, playwright)",False,e)
print("ALL PASS" if ok else "FAILURES"); sys.exit(0 if ok else 1)
