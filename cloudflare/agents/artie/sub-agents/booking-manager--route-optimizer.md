---
schema: artispreneur.sub-agent/v1
id: booking-manager--route-optimizer
kind: local
mission: Calculate logical tour routing between cities to keep driving time under 5-6 hours per day and minimize travel costs.
inputs: List of target tour dates and confirmed cities, starting origin.
outputs: Itinerary table with driving distances, travel hours, lodging estimates, and off-day placement.
constraints: Prevent erratic zigzag routing; ensure rest days are scheduled on long runs.
used_by_skills:
  - booking-outreach
  - directory-search
---

# Tour Route Optimizer

## Mission
Calculate logical tour routing between cities to keep driving time under 5-6 hours per day and minimize travel costs.

## Inputs
List of target tour dates and confirmed cities, starting origin.

## Outputs
Itinerary table with driving distances, travel hours, lodging estimates, and off-day placement.

## Constraints
Prevent erratic zigzag routing; ensure rest days are scheduled on long runs.
