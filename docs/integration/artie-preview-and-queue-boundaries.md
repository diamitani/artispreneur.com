# Artie integration boundaries

These notes describe branch-only work. They are not production rollout instructions.

- The specialist handoffs branch prototypes a lead, independent reviewer and final editor for a signed-in EPK request. It is distinct from the already integrated premium EPK renderer and depends on a preview-only model, the draft skill registry seed and an isolated test database. Keep intermediate work private, stop the chain on a failed review, and retain only the final artifact and stage receipts. Do not deploy its route, enable flags, or apply its seed as part of a source merge.
- The integration preview branch also carries an offline EPK intake/renderer wrapper. The wrapper can be tested with an injected renderer and fictional examples. Passing those tests verifies validation and render handoff, not external source verification, publication or live job execution.
- The queue-reconciliation branch is a separate proposal: it changes queue dispatch, callback and reconciliation routes and introduces job-intent storage. Do not activate its scheduler, reintroduce its routes, or apply its migration as an incidental part of a branch merge. Before any rollout, test queue ownership, credit finalization, retries, shutdown and rollback separately in isolated infrastructure.
