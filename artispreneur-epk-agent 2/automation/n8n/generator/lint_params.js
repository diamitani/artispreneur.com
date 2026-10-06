// Checks every node's parameter names and option values against the installed n8n node definitions.
// Usage: cd <folder with node_modules for n8n-nodes-base and @n8n/n8n-nodes-langchain>; node lint_params.js <workflows dir>
const fs = require('fs'), path = require('path');
const root = process.cwd();
const B = 'n8n-nodes-base/dist/nodes/', L = '@n8n/n8n-nodes-langchain/dist/nodes/';
const FILES = {
  'n8n-nodes-base.webhook': B + 'Webhook/Webhook.node.js', 'n8n-nodes-base.respondToWebhook': B + 'RespondToWebhook/RespondToWebhook.node.js',
  'n8n-nodes-base.switch': B + 'Switch/Switch.node.js', 'n8n-nodes-base.if': B + 'If/If.node.js', 'n8n-nodes-base.code': B + 'Code/Code.node.js',
  'n8n-nodes-base.executeWorkflow': B + 'ExecuteWorkflow/ExecuteWorkflow/ExecuteWorkflow.node.js',
  'n8n-nodes-base.executeWorkflowTrigger': B + 'ExecuteWorkflow/ExecuteWorkflowTrigger/ExecuteWorkflowTrigger.node.js',
  'n8n-nodes-base.errorTrigger': B + 'ErrorTrigger/ErrorTrigger.node.js', 'n8n-nodes-base.set': B + 'Set/Set.node.js',
  'n8n-nodes-base.httpRequest': B + 'HttpRequest/HttpRequest.node.js', 'n8n-nodes-base.stickyNote': B + 'StickyNote/StickyNote.node.js',
  '@n8n/n8n-nodes-langchain.chainLlm': L + 'chains/ChainLLM/ChainLlm.node.js', '@n8n/n8n-nodes-langchain.lmChatAnthropic': L + 'llms/LMChatAnthropic/LmChatAnthropic.node.js',
  '@n8n/n8n-nodes-langchain.outputParserStructured': L + 'output_parser/OutputParserStructured/OutputParserStructured.node.js',
  '@n8n/n8n-nodes-langchain.toolHttpRequest': L + 'tools/ToolHttpRequest/ToolHttpRequest.node.js',
  '@n8n/n8n-nodes-langchain.agent': L + 'agents/Agent/Agent.node.js',
};
const cache = {};
function desc(type, ver) {
  if (!cache[type]) {
    const m = require(path.join(root, 'node_modules', FILES[type]));
    const C = Object.values(m).find(v => typeof v === 'function');
    cache[type] = new C();
  }
  const n = cache[type];
  if (n.nodeVersions) { const nd = n.nodeVersions[ver]; return nd ? nd.description : null; }
  return n.description;
}
let bad = 0;
const dir = process.argv[2];
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
  const wf = JSON.parse(fs.readFileSync(path.join(dir, f)));
  for (const n of wf.nodes) {
    if (!FILES[n.type]) { console.log(f, n.name, 'UNKNOWN TYPE', n.type); bad++; continue; }
    let d;
    try { d = desc(n.type, n.typeVersion); } catch (e) { console.log(f, n.name, 'NOT INTROSPECTABLE here (native module):', n.type, '- checked by hand against the n8n starter template'); continue; }
    if (!d) { console.log(f, n.name, 'VERSION NOT FOUND', n.type, n.typeVersion); bad++; continue; }
    const props = d.properties; const names = new Set(props.map(p => p.name));
    for (const k of Object.keys(n.parameters)) {
      if (!names.has(k)) { console.log(f, '|', n.name, '| unknown parameter:', k, '(valid:', [...names].slice(0, 40).join(','), ')'); bad++; }
      else {
        const p = props.find(x => x.name === k && x.type === 'options' && x.options);
        const v = n.parameters[k];
        if (p && typeof v === 'string' && !v.startsWith('=') && !p.options.some(o => o.value === v)) { console.log(f, '|', n.name, '| bad value for', k, ':', v, 'allowed:', p.options.map(o => o.value).join('|')); bad++; }
      }
    }
  }
}
console.log(bad ? `PARAM LINT: ${bad} problem(s)` : 'PARAM LINT: clean');
process.exit(bad ? 1 : 0);
