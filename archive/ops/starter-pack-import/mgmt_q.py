import json, urllib.request, socket, sys, time, os
socket.setdefaulttimeout(90)
# Management access token comes from the SUPABASE_MGMT_TOKEN env var
# (stored in Patrick's Drive "API Keys" doc). Never printed or committed.
TOKEN = os.environ["SUPABASE_MGMT_TOKEN"]
REF = "nzkhlyqikntykqnlerkj"
def q(sql, tries=5):
    body = json.dumps({"query": sql}).encode()
    for a in range(tries):
        try:
            r = urllib.request.Request(
                f"https://api.supabase.com/v1/projects/{REF}/database/query/read-only",
                data=body,
                headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"})
            with urllib.request.urlopen(r, timeout=90) as resp:
                return json.loads(resp.read().decode())
        except Exception:
            if a == tries - 1:
                raise
            time.sleep(3)
if __name__ == "__main__":
    print(json.dumps(q(sys.argv[1]))[:4000])
