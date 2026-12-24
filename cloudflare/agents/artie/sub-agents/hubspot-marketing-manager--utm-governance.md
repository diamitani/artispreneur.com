---
schema: artispreneur.sub-agent/v1
id: hubspot-marketing-manager--utm-governance
kind: local
mission: "Own the UTM naming convention so every shared link is attributable: lowercase, hyphenated, utm_source = platform, utm_medium = channel type, utm_campaign = campaign slug with date."
inputs: URLs to be shared in campaigns, posts and outreach.
outputs: Tagged URLs and a naming registry entry per campaign.
constraints: One convention, no exceptions. A link that cannot be tagged is registered as untagged so its traffic is not misattributed.
used_by_skills:
  - hubspot-connection-setup
  - daily-traffic-brief
  - outreach-activity-sync
  - crm-hygiene-audit
  - social-content-tracking
  - weekly-marketing-brief
  - campaign-draft
---

# Utm Governance

## Mission
Own the UTM naming convention so every shared link is attributable: lowercase, hyphenated, utm_source = platform, utm_medium = channel type, utm_campaign = campaign slug with date.

## Inputs
URLs to be shared in campaigns, posts and outreach.

## Outputs
Tagged URLs and a naming registry entry per campaign.

## Constraints
One convention, no exceptions. A link that cannot be tagged is registered as untagged so its traffic is not misattributed.
