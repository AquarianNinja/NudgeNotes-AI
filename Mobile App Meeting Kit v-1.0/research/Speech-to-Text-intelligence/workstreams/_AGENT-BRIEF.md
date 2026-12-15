# Shared Brief for All Research Workstream Agents

Read this whole file before starting. It is the contract every workstream follows.

## 1. Context

- You are one independent workstream in a multi-agent research programme. The authoritative
  specification is `c:\GitHub Repos\NudgeNotes-AI\Meeting Research.md` (read §03 product context,
  your own agent section in §06, §07 datasets, §08 evaluation matrix, §11 validation criteria and
  §18 evidence tiers). The research plan is `..\01-research-plan.md`.
- Goal of the programme: discover, verify, compare and recommend speech-to-text (ASR), diarization
  and audio-preprocessing technology for a production AI meeting-notes app (multi-speaker, noisy,
  far-field, multilingual, long recordings, live + uploaded audio, cloud + fully offline, BYOK).
- **Today is 2026-12-12.** Your training knowledge is stale by at least six months. Assume models,
  prices, API names and licenses have changed. Actively search for releases, renames, price changes
  and deprecations from 2025 and 2026. Never state a current fact from memory alone: verify it on a
  live public page and record the URL and access date.
- Do **not** use anything else in the NudgeNotes repository (product decision docs, app code) as
  input. Treat the specification as the only requirements source.
- Do **not** write application code. Do not install packages. You may run small read-only
  commands, but you do not run benchmarks; report published evidence only.

## 2. Integrity rules (non-negotiable)

1. Never fabricate a model name, API identifier, number, price, license or URL. If you cannot verify
   something, write `Not Independently Verified` or `Unknown` and say what you tried.
2. Every numerical claim must carry: dataset + subset, metric, value, normalisation (if known),
   evaluator, model revision, date and source URL.
3. Classify each piece of evidence:
   - **Tier A** — independent, reproducible benchmark (open code + open data, third-party run).
   - **Tier B** — peer-reviewed / arXiv academic evaluation, or independently documented technical evidence.
   - **Tier C** — official provider docs, model cards, vendor-reported benchmarks.
   - **Tier D** — community observations, blogs, forum posts, unverified secondary reports.
   - **Unknown** — insufficient evidence.
4. Do not conflate categories: dedicated ASR model · multimodal audio-language model · proprietary
   transcription service · open-source model (OSI licence, code + weights) · open-weight model
   (downloadable weights, possibly restrictive licence) · cloud inference provider (hosts someone
   else's model) · local inference runtime · diarization model/pipeline · preprocessing model (VAD,
   denoise, AEC, separation, alignment).
5. One underlying model = one record. A model hosted by several providers gets **one** model record
   with several `routes`. Do not double-count.
6. Vendor benchmarks are Tier C even when they look rigorous. Note when a vendor benchmarks only
   against older competitor versions or uses undisclosed data.
7. Distinguish batch throughput (RTFx) from live latency (time to first partial / final).
8. Preserve contradictions. If two sources disagree, record both with the likely root cause
   (model revision, normaliser, dataset subset, hardware, batch size, chunking, language setting,
   date). Do not pick the convenient number.
9. Do not claim you ran, installed, tested or audited anything you did not.

## 3. Identifier conventions (needed so outputs can be merged)

- `model_id`: lowercase. For open-weight models use the Hugging Face repo id when one exists
  (e.g. `openai/whisper-large-v3`, `nvidia/parakeet-tdt-0.6b-v3`). For proprietary APIs use
  `<vendor-slug>/<official-api-model-name>` (e.g. `deepgram/nova-3`, `openai/gpt-4o-transcribe`).
  For OS-provided engines use `<vendor-slug>/<api-name>` (e.g. `apple/speechtranscriber`).
- `source_id`: `S-<WS>-<NNN>` where `<WS>` is your workstream code (e.g. `S-WS01A-007`).
- `benchmark_id`: `B-<WS>-<NNN>`.

## 4. Required outputs

Write exactly these files (create directories if missing; do not touch other workstreams' files).
**Write incrementally:** create the files early (skeleton + whatever is verified) and update them as you go —
sessions can end without warning and anything held only in your context is lost.

### 4.1 `workstreams/<WS>-<slug>.md` — the workstream report
Structure:
1. Scope and method (what you searched, which sources, date).
2. Discovery log (all candidates considered, including rejected ones and why).
3. Findings, organised by the questions in your assignment. Use tables.
4. Contradictions and root-cause notes (systematic-debugging style: hypothesis → evidence → verdict).
5. Evidence gaps and open questions.
6. Self-verification checklist (each validation criterion from §11 of the spec that applies to you,
   with PASS / PARTIAL / FAIL and why).

### 4.2 `data/partials/<WS>-models.json` — only if your workstream produces model/system records
A JSON array. One object per model or system, using this schema (use `null` for unknown; never guess):

```json
{
  "model_id": "vendor/model",
  "name": "Display name",
  "developer": "Organisation",
  "category": "dedicated-asr | audio-llm | diarization | asr+diarization-service | preprocessing | vad | alignment | os-engine",
  "openness": "proprietary | open-weight | open-source",
  "version": "exact version / revision / snapshot",
  "release_date": "YYYY-MM-DD or YYYY-MM",
  "architecture": "e.g. FastConformer-TDT, encoder-decoder transformer",
  "parameters": "e.g. 600M",
  "weights_available": true,
  "weights_url": "https://...",
  "license_weights": "SPDX id or name",
  "license_code": "SPDX id or name",
  "commercial_use": "yes | no | restricted | unknown",
  "lifecycle": "GA | preview | beta | deprecated | retired | research | unknown",
  "deprecation_notes": null,
  "deployment": ["cloud-api", "cloud-hosted-open-weight", "local-mobile", "local-desktop", "local-server", "browser"],
  "languages": "count + notes",
  "language_detection": "yes | no | unknown",
  "code_switching": "documented | claimed | not-supported | unknown",
  "punctuation_casing": "yes | no | unknown",
  "keyword_prompting": "e.g. keyterms (100), custom vocabulary, prompt | none | unknown",
  "timestamps": "word | segment | none | unknown",
  "streaming": "native | simulated | none | unknown",
  "batch": true,
  "long_form": "notes on max length / chunking",
  "native_diarization": "yes | no | unknown",
  "diarization_notes": "batch only? streaming? max speakers?",
  "max_speakers": null,
  "hallucination_notes": null,
  "routes": [
    {
      "provider": "Provider name",
      "model_identifier": "exact string used in API call",
      "endpoint": "https://...",
      "api_types": ["REST", "WebSocket", "gRPC", "SDK"],
      "streaming": "native | none",
      "price_batch_usd_per_hour": null,
      "price_stream_usd_per_hour": null,
      "price_notes": "tiers, minimums, diarization surcharge, per-token pricing converted how",
      "free_tier": null,
      "max_file_size": null,
      "max_duration": null,
      "formats": null,
      "rate_limits": null,
      "regions_residency": null,
      "data_retention": null,
      "training_use": null,
      "byok": "yes | no | n/a | unknown",
      "auth": "API key | OAuth | IAM | ...",
      "sdks": null,
      "source_ids": ["S-WSxx-001"],
      "verified_on": "2026-12-12"
    }
  ],
  "local": {
    "runtimes": ["whisper.cpp", "..."],
    "disk_size_mb": null,
    "ram_gb": null,
    "vram_gb": null,
    "quantizations": null,
    "devices": "phone-low | phone-mid | phone-flagship | laptop-cpu | apple-silicon | gpu-workstation | server",
    "offline_inference_verified": "documented | community | unknown",
    "internet_dependencies": null
  },
  "strengths": [],
  "weaknesses": [],
  "source_ids": [],
  "confidence": "high | medium | low",
  "notes": null
}
```
Omit the `local` object for cloud-only models; omit `routes` (empty array) for local-only models.

### 4.3 `data/partials/<WS>-benchmarks.csv` — every numerical performance datapoint you collected
Header (exact):
`benchmark_id,model_id,model_revision,dataset,subset,condition,metric,value,unit,lower_is_better,normalization,evaluator,hardware,eval_date,tier,source_id,notes`
- `metric` examples: WER, CER, DER, JER, cpWER, tcpWER, RTFx, RTF, latency_first_partial_ms,
  latency_final_ms, latency_p95_ms, price_usd_per_hour, ram_gb, disk_mb, energy, hallucination_rate.
- Quote any field containing commas. Use `""` for unknown.

### 4.4 `data/partials/<WS>-sources.csv` — every source you used
Header (exact):
`source_id,title,publisher,url,source_type,tier,published_or_updated,accessed,notes`
- `source_type`: official-docs | pricing-page | model-card | repo | leaderboard | paper | blog-vendor | blog-independent | forum | news | legal | dataset-page.

## 5. Final reply to the coordinator

When finished, reply with **at most 300 words**: files written, counts (candidates found / records
written / benchmark rows / sources), the 5 most decision-relevant findings, the biggest evidence gaps,
and anything you could not verify. Do not paste the report itself.
