# Artie job: follow up on a booking

This is a job in the artist workspace, not a chat prompt or another agent runtime. It runs on demand at `/app/booking-follow-up` and produces a draft for the artist to review and copy. It cannot send messages.

| Artie step | What happens |
| --- | --- |
| Listen | Parse visible first-block email headers in the browser. The artist checks the latest thread, confirms the recipient, and chooses one booking detail actually found in the paste. |
| Plan | Prepare a short follow-up with the selected booking detail and a press kit the artist already published. |
| Check | Require a signed-in artist, rate-limit the request, verify package ownership and confirm one matching public press-kit snapshot. |
| Work | Generate the finished message with no model call or external connector. Apply the existing harness checks against the supplied facts and press-kit URL. |
| Approve | Return `draft_pending_review`; the human-review check remains open. There is no send or approval-to-send endpoint in this job. |
| Deliver | Show the exact recipient, editable subject and message, and public press-kit link. The artist can copy them or leave without sending. |
| Remember | Save only the owner-scoped run ID, source type, timestamp, and outcome in the existing `agent_runs` table. No full thread, recipient, subject or message is retained by this job. |

## Next phase: recurring check-in

No Gmail connection or job scheduler ships with the manual-paste job. Connect Gmail only under a separate artist opt-in using the least available read scope. The recurring worker must bind the chosen mailbox and source label or watched threads to the authenticated artist, refresh the exact thread before putting anything in the digest, and omit threads with a newer answer or an already-reviewed draft. Track claimed runs idempotently, pause without canceling unrelated jobs, show verified last/next run, link back to the source thread, and put drafts in the artist's private review queue. Pause on lost authorization instead of switching accounts or models. No external send or automatically shared digest is implied by enabling mailbox reads.
