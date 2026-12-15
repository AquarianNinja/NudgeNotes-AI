# Appendix — Complete model-provider comparison matrix (deliverable 8)

This appendix lists every record in `data/model-catalog.json`, one row per underlying model (hosting providers are
routes, listed per model in the cloud route matrix of [09-pricing-and-licensing.md](09-pricing-and-licensing.md)).
It is generated from the catalogue, so it matches the machine-readable files exactly:
[`data/matrices/model-matrix.csv`](data/matrices/model-matrix.csv) (all columns, full text) and
[`data/model-catalog.json`](data/model-catalog.json) (all fields, sources and benchmark references).

How to read it:

- **Category** follows the report taxonomy: dedicated ASR, ASR + diarization service, audio-LLM, OS engine,
  diarization, alignment, VAD, preprocessing. Categories are never merged.
- **Openness**: `open-source` only when the weights and code licences are both OSI-approved without added conditions.
  `open-weight` means the weights can be downloaded under any other licence. `proprietary` means API-only (see
  wiring decision W16 and `data/reconcile/openness-normalisation.md`).
- **Verification**: `official-verified` means the model identity was confirmed on an official page;
  `leaderboard-only` means it is known only from a leaderboard or paper (never ranked, shown as provisional).
- **Distinct = no** marks build or route records (for example a Core ML conversion) and version-ambiguous family
  labels. They are kept for their evidence, but they are never ranked or counted separately (wiring decision W14).
- `?` means the catalogue has no value. That is unknown, not "no".

<!-- include: generated/matrix-models.md -->
