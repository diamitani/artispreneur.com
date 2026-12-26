# KPIs and tracking

**This repository is public. Keep real numbers in the admin dashboard, not here.** Fill in baselines there on the day the switch goes on; the roster tables start at zero.

## North star

**Active rosters:** rosters with at least 2 artists sharing records, where the manager opened the dashboard in the last 7 days.

It counts only when a manager gets value and artists agreed to it.

## KPI tree

| KPI | Type | Target, 60 days after opening | Source | Cadence |
|---|---|---|---|---|
| Active rosters | Productivity | 5 | `label_workspaces` + `roster_members`, page views | Weekly |
| Managers who invite someone the day they create a roster | Adoption | 60% | `roster_invites.created_at` | Weekly |
| Invites accepted | Adoption | 50% | `roster_invites.status` | Weekly |
| Invited artists who are new to Artispreneur | Growth | 50% | `profiles.created_at` against `accepted_at` | Weekly |
| Songs with complete paperwork, across rosters | Time saved | Up each week | Dashboard tile | Weekly |
| Managers who would pay for a 4th artist | Revenue signal | 3 | Conversations | Weekly |
| Paid Label rosters | Revenue | 1 ($125 a month) | Stripe | Monthly |

Targets are goals I chose, not forecasts.

## Check adoption (Supabase, SQL editor)

```sql
select w.created_at::date as made,
       count(distinct m.id) filter (where m.status = 'active') as artists,
       count(distinct i.id) as invites,
       count(distinct i.id) filter (where i.status = 'accepted') as accepted
from label_workspaces w
left join roster_members m on m.workspace_id = w.id
left join roster_invites i on i.workspace_id = w.id
group by w.id order by made desc;
```

## Milestones

| When | What | Decide |
|---|---|---|
| Week 0 | Switch on, you are the first manager | Does it work with your own artists? |
| Week 2 | 3 managers you know using it | Which item on the list do they act on? |
| Week 6 | 5 active rosters | Turn on seat sales, or fix why not |
| Week 8 | First paid roster | Double down, or stop |

**Stop rule:** if fewer than 3 managers come back in week 6, leave seat sales off and go back to the single-artist product.

**Profit and loss owner:** Patrick Diamitani.
