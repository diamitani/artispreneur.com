# End-of-sprint sequence (J-AR1 gated)

1. Fix loop until Testing Agent written PASS (fresh QA checkout: /home/hatch/workspace/ap-pricing-ladder-qa).
2. Merge current main into branch; conflicts per J-AR1; log each.
3. Full gate re-run on merged tree by Testing Agent.
4. Push branch -> PREVIEW -> smoke -> owner sees preview first.
5. PR -> merge -> delete branch -> production verification (0-diff).
