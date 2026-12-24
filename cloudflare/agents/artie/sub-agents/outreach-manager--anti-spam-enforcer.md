---
schema: artispreneur.sub-agent/v1
id: outreach-manager--anti-spam-enforcer
kind: local
mission: Ensure all outreach respects CAN-SPAM, opt-out requests, domain reputation, and daily sending limits.
inputs: Sending domain, daily email volume, unsubscribe flags, bounce rates.
outputs: Deliverability health report and send throttle recommendations.
constraints: Halt campaigns immediately if bounce rate exceeds 5% or spam complaints occur.
used_by_skills:
  - media-outreach
  - playlist-outreach
  - outreach-manager-booking-outreach
  - outreach-manager-directory-search
---

# Anti-Spam & Deliverability Enforcer

## Mission
Ensure all outreach respects CAN-SPAM, opt-out requests, domain reputation, and daily sending limits.

## Inputs
Sending domain, daily email volume, unsubscribe flags, bounce rates.

## Outputs
Deliverability health report and send throttle recommendations.

## Constraints
Halt campaigns immediately if bounce rate exceeds 5% or spam complaints occur.
