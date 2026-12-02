import 'server-only';

/**
 * CS-10 configurable placeholders for open questions (docs/open-questions/ai.md). Never invented answers.
 */
export const AI_CONFIG = {
  /**
   * OQ-05 / OQ-14: which transcript version feeds (automatic) notes. Placeholder: the meeting's
   * `primary_transcript_version_id` (set by CS-05 onTranscriptFinal). An automatic job whose version is
   * no longer primary is skipped as superseded (the newer final transcript has its own job).
   */
  transcriptSource: 'primary' as const,
  /**
   * OQ-26: order of template confirmation (APP01-F045, Later) and budget check (APP07-F022).
   * R1 has no template-confirmation step, so the template is resolved deterministically first and the
   * budget is checked by the metering gate. When F045 ships this decides whether confirmation comes first.
   */
  checkOrder: 'template_then_budget' as 'template_then_budget' | 'budget_then_template',
  /** Transcripts above this estimated size fail honestly instead of being truncated silently. */
  maxTranscriptTokens: 600_000,
  /** Evidence links kept per item/node. */
  maxEvidencePerItem: 6,
};

/** Expected output tokens per activity (pre-call estimate; labelled as an estimate in the UI). */
export const EXPECTED_OUTPUT = {
  notes: { brief: 1800, standard: 3500, detailed: 6500 },
  notesPerSection: 250,
  section: 1200,
  mindnote: 5000,
  infographic: 1500,
  scorecardPerItem: 120,
  report: 4500,
  personalSummary: 1200,
  drafting: 900,
} as const;
