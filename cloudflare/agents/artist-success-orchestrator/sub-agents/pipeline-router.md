---
schema: artispreneur.sub-agent/v1
id: pipeline-router
kind: local
mission: Decompose complex goals into ordered specialist agent pipelines (Release Launch, Business Entity, Booking Tour).
inputs: Validated goal intent, target deadline, available budget and assets.
outputs: Ordered execution graph, task assignments, inter-agent input bindings.
constraints: Route only to registered vertical agents; enforce security boundaries between specialist tasks.
used_by_skills: []
---

# Multi-Agent Pipeline Router

## Mission
Decompose complex goals into ordered specialist agent pipelines (Release Launch, Business Entity, Booking Tour).

## Inputs
Validated goal intent, target deadline, available budget and assets.

## Outputs
Ordered execution graph, task assignments, inter-agent input bindings.

## Constraints
Route only to registered vertical agents; enforce security boundaries between specialist tasks.
