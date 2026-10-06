import json, uuid

def nid(wf, name):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"epk/{wf}/{name}"))

class WF:
    def __init__(self, key, name):
        self.key, self.name, self.nodes, self.conn = key, name, [], {}
    def node(self, name, type_, ver, params, pos, creds=None, **extra):
        n = {"parameters": params, "id": nid(self.key, name), "name": name, "type": type_, "typeVersion": ver, "position": list(pos)}
        if creds: n["credentials"] = creds
        n.update(extra)
        self.nodes.append(n)
        return name
    def link(self, a, b, out=0, kind="main", idx=0):
        arr = self.conn.setdefault(a, {}).setdefault(kind, [])
        while len(arr) <= out: arr.append([])
        arr[out].append({"node": b, "type": kind, "index": idx})
    def chain(self, *names):
        for a, b in zip(names, names[1:]): self.link(a, b)
    def sticky(self, text, pos, w=420, h=240, color=7):
        self.node(f"Note {len(self.nodes)}", "n8n-nodes-base.stickyNote", 1, {"content": text, "height": h, "width": w, "color": color}, pos)
    def dump(self):
        return {"name": self.name, "nodes": self.nodes, "pinData": {}, "connections": self.conn, "active": False,
                "settings": {"executionOrder": "v1"}, "versionId": str(uuid.uuid5(uuid.NAMESPACE_URL, self.key)), "meta": {"templateCredsSetupCompleted": False}, "tags": []}

# ---- shared builders -------------------------------------------------------
SERVICE_CRED = {"httpHeaderAuth": {"id": "", "name": "EPK Service Key"}}
SUPA_CRED = {"supabaseApi": {"id": "", "name": "EPK Supabase"}}
ANTHROPIC_CRED = {"anthropicApi": {"id": "", "name": "Anthropic"}}

def cfg(wf, pos, extra=None):
    a = [{"id": "c1", "name": "service_url", "value": "https://YOUR-EPK-SERVICE.example.com", "type": "string"},
         {"id": "c2", "name": "supabase_url", "value": "https://YOUR-PROJECT.supabase.co", "type": "string"},
         {"id": "c3", "name": "bucket", "value": "epk", "type": "string"},
         {"id": "c4", "name": "alert_webhook", "value": "", "type": "string"}]
    for i, (k, v) in enumerate((extra or {}).items()):
        a.append({"id": f"x{i}", "name": k, "value": v, "type": "string"})
    return wf.node("Config", "n8n-nodes-base.set", 3.4, {"assignments": {"assignments": a}, "includeOtherFields": True, "options": {}}, pos)

def C(name, field="service_url"):
    return f"$('Config').first().json.{field}"

def svc(wf, name, path, body_expr, pos, timeout=120000, retries=True):
    """Deterministic step: HTTP POST to the EPK service."""
    p = {"method": "POST", "url": f"={{{{ $('Config').first().json.service_url }}}}{path}", "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
         "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": f"={{{{ JSON.stringify({body_expr}) }}}}", "options": {"timeout": timeout}}
    extra = {"retryOnFail": True, "maxTries": 2, "waitBetweenTries": 3000} if retries else {}
    return wf.node(name, "n8n-nodes-base.httpRequest", 4.2, p, pos, SERVICE_CRED, **extra)

def sb(wf, name, method, rest, pos, body_expr=None, prefer=None, always=False, qs=None):
    """Supabase REST via HTTP Request using the Supabase credential."""
    p = {"method": method, "url": f"={{{{ $('Config').first().json.supabase_url }}}}/rest/v1/{rest}", "authentication": "predefinedCredentialType", "nodeCredentialType": "supabaseApi",
         "sendHeaders": True, "headerParameters": {"parameters": [{"name": "Prefer", "value": prefer or "return=representation"}]}, "options": {}}
    if body_expr:
        p.update({"sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": f"={{{{ JSON.stringify({body_expr}) }}}}"})
    extra = {"alwaysOutputData": True} if always else {}
    return wf.node(name, "n8n-nodes-base.httpRequest", 4.2, p, pos, SUPA_CRED, **extra)

def code(wf, name, js, pos, mode="runOnceForAllItems"):
    return wf.node(name, "n8n-nodes-base.code", 2, {"mode": mode, "language": "javaScript", "jsCode": js}, pos)

def if_(wf, name, left, op_type, op, right, pos):
    cond = {"id": "a1", "leftValue": left, "rightValue": right, "operator": {"type": op_type, "operation": op}}
    if op_type in ("boolean",) or op in ("exists", "notExists", "true", "false", "notEmpty", "empty"):
        cond["operator"]["singleValue"] = True
        cond.pop("rightValue", None)
    return wf.node(name, "n8n-nodes-base.if", 2.2, {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2}, "conditions": [cond], "combinator": "and"}, "looseTypeValidation": True, "options": {}}, pos)

def respond(wf, name, code_, body_expr, pos):
    return wf.node(name, "n8n-nodes-base.respondToWebhook", 1.1, {"respondWith": "json", "responseBody": f"={{{{ JSON.stringify({body_expr}) }}}}", "options": {"responseCode": code_}}, pos)

def webhook(wf, name, path, pos):
    return wf.node(name, "n8n-nodes-base.webhook", 2, {"httpMethod": "POST", "path": path, "authentication": "headerAuth", "responseMode": "responseNode", "options": {}}, pos,
                   {"httpHeaderAuth": {"id": "", "name": "EPK Webhook Key"}}, webhookId=nid(wf.key, path))

def model(wf, name, pos):
    return wf.node(name, "@n8n/n8n-nodes-langchain.lmChatAnthropic", 1.3, {"model": {"__rl": True, "mode": "id", "value": "claude-sonnet-4-20250514"}, "options": {"temperature": 0.3, "maxTokensToSample": 4096}}, pos, ANTHROPIC_CRED)

def parser(wf, name, example, pos):
    return wf.node(name, "@n8n/n8n-nodes-langchain.outputParserStructured", 1.2, {"schemaType": "fromJson", "jsonSchemaExample": json.dumps(example, indent=2), "autoFix": True}, pos)

def exec_wf(wf, name, placeholder, pos, mode="once"):
    return wf.node(name, "n8n-nodes-base.executeWorkflow", 1.1, {"source": "database", "workflowId": {"__rl": True, "value": placeholder, "mode": "id"}, "mode": mode, "options": {"waitForSubWorkflow": True}}, pos)

def callback(wf, name, url_expr, body_expr, pos):
    return wf.node(name, "n8n-nodes-base.httpRequest", 4.2, {"method": "POST", "url": f"={{{{ {url_expr} }}}}", "sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": f"={{{{ JSON.stringify({body_expr}) }}}}", "options": {"timeout": 15000}}, pos,
                   retryOnFail=True, maxTries=2, onError="continueRegularOutput")

def save(wf, name, sid_expr, body_expr, pos, **kw):
    return sb(wf, name, "PATCH", f"epk_submissions?id=eq.{{{{ {sid_expr} }}}}", pos, body_expr, prefer="return=minimal", **kw)
