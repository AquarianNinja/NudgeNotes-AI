# Integration family: table decisions W20, W25, W26, W27, W29 (2026-12-14)

Scope: `integration-cloud.d` and `integration-diarization.d` only. Rules: `data/scoring/wiring-decisions.md`
(W17–W30 table), `workstreams/_SCORING-BRIEF.md` §5, and the reviews `review-cloud-checklist.md`,
`review-diarization.md`, `review-local.md`, `review-prices.md`. Attempt 1.

Method: every shard file was backed up to a scratch folder outside the repo before any edit. Edits were applied by a
Python script (csv module) that asserted the old status before writing, kept each file's header, column order and line
ending, and wrote no BOM. Every edited row's note starts `[W<n> 2026-12-14] was <old>; `. Pages were fetched live on
2026-12-14 with `curl --ssl-no-revoke` and the quoted text was searched in the extracted page text.

(Sections are filled in as the work proceeds.)
