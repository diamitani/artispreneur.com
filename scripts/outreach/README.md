# Daily outreach preparation

Runs at 7:17 a.m. America/Chicago on the default branch or by manual dispatch. It chooses one editorial task, outlines an unpublished newsletter and prints a review-only status. The workflow deliberately does not read contact lists, notifications, account health or provider credentials. Unverified channels stay on hold; unmeasured results are null. It does not send, post, enroll, rotate accounts, act on a restriction, or claim the outreach engine is fully live. Do not put lead lists, private targets, credentials, business metrics or provider fixtures in this public repository. The separate private daily report owns verified metrics and access to its already authorized sources. The decision logic can be tested with a private, local aggregate file; the public workflow passes no inputs.

Local check: `python3 -m unittest discover -s scripts/outreach -p 'test_*.py'`.
