/**
 * State Machine Registry definitions (X-05). One machine per domain; display labels use the
 * spec's own status words. OQ-42 (one unified vocabulary) is still open, so labels are data here
 * and can be renamed without code changes. Shared by server (validation) and client (labels).
 */
export type Tone = 'neutral' | 'info' | 'progress' | 'success' | 'warning' | 'danger';

interface StateDef {
  label: string;
  tone: Tone;
  /** Requirement IDs that define this status. */
  req: string;
}

interface Machine {
  initial: readonly string[];
  states: Record<string, StateDef>;
  transitions: Record<string, readonly string[]>;
}

const s = (label: string, tone: Tone, req: string): StateDef => ({ label, tone, req });

export const MACHINES = {
  /** Recording session lifecycle (APP01-F007, APP01-F060, APP07-F023). */
  recording: {
    initial: ['consent_pending', 'ready'],
    states: {
      consent_pending: s('Consent needed', 'warning', 'APP07-F016'),
      ready: s('Ready', 'neutral', 'APP01-F055'),
      recording: s('Recording', 'progress', 'APP01-F060'),
      paused: s('Paused', 'warning', 'APP01-F060'),
      interrupted: s('Interrupted', 'warning', 'APP01-F007.6'),
      saved: s('Saved', 'success', 'APP01-F060'),
      recovery_available: s('Recovery Available', 'warning', 'APP01-F007.4'),
      recovered: s('Recovered', 'success', 'APP01-F007.4'),
      failed: s('Failed', 'danger', 'APP01-F055.1'),
      cancelled: s('Cancelled', 'neutral', 'APP01-F055.1'),
    },
    transitions: {
      consent_pending: ['ready', 'cancelled', 'failed'],
      ready: ['recording', 'cancelled', 'failed'],
      recording: ['paused', 'interrupted', 'saved', 'recovery_available', 'failed'],
      paused: ['recording', 'saved', 'interrupted', 'recovery_available'],
      interrupted: ['recording', 'saved', 'recovery_available'],
      recovery_available: ['recovered', 'saved', 'cancelled'],
      recovered: ['saved', 'recording'],
      saved: ['recording'],
      failed: ['ready', 'cancelled'],
      cancelled: [],
    },
  },

  /** Background processing per meeting/job (APP01-F007.1, F007.2, F007.6). */
  processing: {
    initial: ['pending', 'calculating_estimate', 'waiting_to_start', 'saved_locally', 'waiting_for_connection'],
    states: {
      pending: s('Pending', 'neutral', 'APP01-F007.1'),
      calculating_estimate: s('Calculating Estimate', 'info', 'APP01-F007.2'),
      waiting_to_start: s('Waiting to Start', 'neutral', 'APP01-F007.2'),
      saved_locally: s('Saved locally', 'neutral', 'APP01-F007.2'),
      waiting_for_connection: s('Waiting for connection', 'warning', 'APP01-F007.2'),
      needs_approval: s('Needs Your Approval', 'warning', 'APP01-F007.6'),
      transcribing: s('Transcribing', 'progress', 'APP01-F007.1'),
      transcript_ready: s('Transcript Ready', 'success', 'APP01-F007.2'),
      generating_notes: s('Generating Notes', 'progress', 'APP01-F007.1'),
      notes_ready: s('AI Notes Ready', 'success', 'APP01-F007.2'),
      automatically_recovering: s('Automatically Recovering', 'progress', 'APP01-F007.6'),
      paused: s('Paused', 'warning', 'APP01-F007.1'),
      completed: s('Completed', 'success', 'APP01-F007.1'),
      failed: s('Failed', 'danger', 'APP01-F007.1'),
      recovery_unavailable: s('Recovery Unavailable', 'danger', 'APP01-F007.6'),
    },
    transitions: {
      pending: ['calculating_estimate', 'waiting_to_start', 'transcribing', 'generating_notes', 'needs_approval', 'paused', 'failed', 'waiting_for_connection'],
      calculating_estimate: ['waiting_to_start', 'needs_approval', 'transcribing', 'generating_notes', 'failed', 'paused'],
      waiting_to_start: ['transcribing', 'generating_notes', 'needs_approval', 'paused', 'failed'],
      saved_locally: ['waiting_for_connection', 'pending', 'paused'],
      waiting_for_connection: ['pending', 'paused', 'failed'],
      needs_approval: ['pending', 'paused', 'completed', 'failed'],
      transcribing: ['transcript_ready', 'paused', 'failed', 'automatically_recovering', 'needs_approval'],
      transcript_ready: ['generating_notes', 'completed', 'needs_approval', 'paused'],
      generating_notes: ['notes_ready', 'paused', 'failed', 'automatically_recovering', 'needs_approval'],
      notes_ready: ['completed', 'generating_notes'],
      automatically_recovering: ['transcribing', 'generating_notes', 'failed', 'recovery_unavailable', 'paused'],
      paused: ['pending', 'transcribing', 'generating_notes', 'failed'],
      completed: ['pending', 'transcribing', 'generating_notes'],
      failed: ['pending', 'transcribing', 'generating_notes'],
      recovery_unavailable: [],
    },
  },

  /** Upload of audio for cloud processing (APP01-F007.3, F007.6 Uploaded vs Verified). */
  upload: {
    initial: ['saved_offline', 'queued'],
    states: {
      saved_offline: s('Saved Offline', 'neutral', 'APP01-F007.3'),
      waiting_for_connection: s('Waiting for Connection', 'warning', 'APP01-F007.3'),
      queued: s('Queued', 'neutral', 'APP01-F007.3'),
      uploading: s('Uploading', 'progress', 'APP01-F007.3'),
      uploaded: s('Uploaded', 'info', 'APP01-F007.3'),
      verified: s('Verified', 'success', 'APP01-F007.6'),
      paused: s('Paused', 'warning', 'APP01-F007.3'),
      upload_failed: s('Upload Failed', 'danger', 'APP01-F007.3'),
    },
    transitions: {
      saved_offline: ['waiting_for_connection', 'queued', 'paused'],
      waiting_for_connection: ['queued', 'uploading', 'paused'],
      queued: ['uploading', 'paused', 'waiting_for_connection'],
      uploading: ['uploaded', 'paused', 'upload_failed', 'waiting_for_connection'],
      uploaded: ['verified', 'upload_failed'],
      verified: [],
      paused: ['queued', 'uploading'],
      upload_failed: ['queued', 'uploading'],
    },
  },

  /** Crash recovery (APP01-F007.4). */
  recovery: {
    initial: ['recovery_available', 'recovery_unavailable'],
    states: {
      recovery_available: s('Recovery Available', 'warning', 'APP01-F007.4'),
      recovering: s('Recovering', 'progress', 'APP01-F007.4'),
      recovered: s('Recovered', 'success', 'APP01-F007.4'),
      recovery_incomplete: s('Recovery Incomplete', 'warning', 'APP01-F007.4'),
      recovery_unavailable: s('Recovery Unavailable', 'danger', 'APP01-F007.4'),
    },
    transitions: {
      recovery_available: ['recovering', 'recovery_unavailable'],
      recovering: ['recovered', 'recovery_incomplete', 'recovery_unavailable'],
      recovered: [],
      recovery_incomplete: ['recovering'],
      recovery_unavailable: [],
    },
  },

  /** Meeting deletion lifecycle (APP01-F060, F060.2). */
  deletion: {
    initial: ['active'],
    states: {
      active: s('Saved', 'neutral', 'APP01-F060'),
      recently_discarded: s('Recently Discarded', 'warning', 'APP01-F060.2'),
      restored: s('Restored', 'success', 'APP01-F060.2'),
      permanent_removal_pending: s('Permanent Removal Pending', 'warning', 'APP01-F060.2'),
      permanently_deleted: s('Permanently Deleted', 'danger', 'APP01-F060.2'),
      removal_restricted: s('Removal Restricted', 'warning', 'APP01-F060.2'),
    },
    transitions: {
      active: ['recently_discarded', 'permanent_removal_pending', 'removal_restricted'],
      recently_discarded: ['restored', 'permanent_removal_pending', 'removal_restricted'],
      restored: ['active', 'recently_discarded'],
      permanent_removal_pending: ['permanently_deleted', 'removal_restricted'],
      permanently_deleted: [],
      removal_restricted: ['recently_discarded', 'active'],
    },
  },

  /** Redaction Studio (APP05-F003). */
  redaction: {
    initial: ['protected_cleanup_pending'],
    states: {
      protected_cleanup_pending: s('Protected — Cleanup Pending', 'warning', 'APP05-F003'),
      redaction_in_progress: s('Redaction in Progress', 'progress', 'APP05-F003'),
      review_required: s('Review Required', 'warning', 'APP05-F003'),
      verified_redaction: s('Verified Redaction', 'success', 'APP05-F003'),
      restricted_by_retention_policy: s('Restricted by Retention Policy', 'warning', 'APP05-F003'),
      external_copy_not_recalled: s('External Copy Not Recalled', 'warning', 'APP05-F003'),
    },
    transitions: {
      protected_cleanup_pending: ['redaction_in_progress', 'restricted_by_retention_policy'],
      redaction_in_progress: ['review_required', 'verified_redaction', 'external_copy_not_recalled'],
      review_required: ['redaction_in_progress', 'verified_redaction'],
      verified_redaction: ['external_copy_not_recalled'],
      restricted_by_retention_policy: [],
      external_copy_not_recalled: [],
    },
  },

  /** Meeting bot (APP07-F017.2). */
  bot: {
    initial: ['scheduled', 'joining'],
    states: {
      scheduled: s('Scheduled', 'neutral', 'APP07-F017.2'),
      joining: s('Joining', 'progress', 'APP07-F017.2'),
      waiting: s('Waiting', 'warning', 'APP07-F017.2'),
      recording: s('Recording', 'progress', 'APP07-F017.2'),
      processing: s('Processing', 'progress', 'APP07-F017.2'),
      completed: s('Completed', 'success', 'APP07-F017.2'),
      failed: s('Failed', 'danger', 'APP07-F017.2'),
      cancelled: s('Cancelled', 'neutral', 'APP07-F017.2'),
    },
    transitions: {
      scheduled: ['joining', 'cancelled', 'failed'],
      joining: ['waiting', 'recording', 'failed', 'cancelled'],
      waiting: ['recording', 'failed', 'cancelled', 'processing'],
      recording: ['processing', 'failed'],
      processing: ['completed', 'failed'],
      completed: [],
      failed: ['scheduled'],
      cancelled: ['scheduled'],
    },
  },

  /** Action Center item (APP01-F052). */
  action: {
    initial: ['needs_review'],
    states: {
      needs_review: s('Needs Review', 'warning', 'APP01-F052'),
      pending_response: s('Pending Response', 'info', 'APP01-F052'),
      draft_prepared: s('Draft Prepared', 'info', 'APP01-F052'),
      answered: s('Answered', 'success', 'APP01-F052'),
      completed: s('Completed', 'success', 'APP01-F052'),
      dismissed: s('Dismissed', 'neutral', 'APP01-F052'),
      awaiting_clarification: s('Awaiting Clarification', 'warning', 'APP01-F052'),
    },
    transitions: {
      needs_review: ['pending_response', 'draft_prepared', 'completed', 'dismissed', 'awaiting_clarification', 'answered'],
      pending_response: ['draft_prepared', 'answered', 'completed', 'dismissed', 'awaiting_clarification'],
      draft_prepared: ['answered', 'completed', 'dismissed', 'pending_response'],
      answered: ['completed', 'pending_response'],
      completed: ['pending_response'],
      dismissed: ['needs_review'],
      awaiting_clarification: ['pending_response', 'answered', 'completed', 'dismissed'],
    },
  },

  /** Invitation (APP07-F033). Placeholder vocabulary pending OQ-42. */
  invitation: {
    initial: ['pending'],
    states: {
      pending: s('Invited', 'info', 'APP07-F033'),
      accepted: s('Accepted', 'success', 'APP07-F033'),
      /** Additive (CS-18): chat connection invitations can be declined (UF-02). */
      declined: s('Declined', 'neutral', 'UF-02'),
      revoked: s('Revoked', 'neutral', 'APP07-F033.1'),
      expired: s('Expired', 'neutral', 'APP07-F033.1'),
    },
    transitions: {
      pending: ['accepted', 'declined', 'revoked', 'expired'],
      accepted: ['revoked', 'expired'],
      declined: [],
      revoked: [],
      expired: [],
    },
  },

  /** Office Diary reminders (APP07-F024). Placeholder vocabulary pending OQ-42. */
  reminder: {
    initial: ['scheduled'],
    states: {
      scheduled: s('Scheduled', 'info', 'APP07-F024'),
      fired: s('Due', 'warning', 'APP07-F024'),
      done: s('Done', 'success', 'APP07-F024'),
      cancelled: s('Cancelled', 'neutral', 'APP07-F024'),
    },
    transitions: {
      scheduled: ['fired', 'done', 'cancelled'],
      fired: ['done', 'scheduled', 'cancelled'],
      done: ['scheduled'],
      cancelled: ['scheduled'],
    },
  },

  /** Audio enhancement (APP09-F001). Placeholder vocabulary pending OQ-42. */
  enhancement: {
    initial: ['not_assessed'],
    states: {
      not_assessed: s('Not assessed', 'neutral', 'APP09-F001'),
      assessing: s('Assessing audio', 'progress', 'APP09-F001'),
      assessed: s('Assessed', 'info', 'APP09-F001'),
      enhancing: s('Enhancing', 'progress', 'APP09-F001'),
      enhanced: s('Enhanced version ready', 'success', 'APP09-F001'),
      skipped: s('Enhancement not needed', 'neutral', 'APP09-F001'),
      failed: s('Failed', 'danger', 'APP09-F001'),
    },
    transitions: {
      not_assessed: ['assessing'],
      assessing: ['assessed', 'skipped', 'failed'],
      assessed: ['enhancing', 'skipped'],
      enhancing: ['enhanced', 'failed'],
      enhanced: ['enhancing'],
      skipped: ['enhancing', 'assessing'],
      failed: ['assessing', 'enhancing'],
    },
  },

  /** Large media import (APP02-F033). Placeholder vocabulary pending OQ-42. */
  import: {
    initial: ['preview'],
    states: {
      preview: s('Ready to import', 'neutral', 'APP02-F033'),
      uploading: s('Uploading', 'progress', 'APP02-F033'),
      extracting: s('Extracting audio', 'progress', 'APP02-F033'),
      sectioning: s('Preparing sections', 'progress', 'APP02-F033'),
      transcribing: s('Transcribing sections', 'progress', 'APP02-F033'),
      /** Additive (CS-06): an on-device engine was chosen — waits for the owner's browser to transcribe. */
      awaiting_device: s('Ready to transcribe on this device', 'warning', 'APP02-F033'),
      consolidating: s('Consolidating transcript', 'progress', 'APP02-F033'),
      needs_approval: s('Needs Your Approval', 'warning', 'APP02-F033'),
      completed: s('Imported', 'success', 'APP02-F033'),
      paused: s('Paused', 'warning', 'APP02-F033'),
      failed: s('Failed', 'danger', 'APP02-F033'),
    },
    transitions: {
      preview: ['uploading', 'failed'],
      uploading: ['extracting', 'paused', 'failed', 'completed'],
      extracting: ['sectioning', 'failed', 'paused', 'completed'],
      sectioning: ['transcribing', 'completed', 'failed', 'paused', 'awaiting_device'],
      transcribing: ['consolidating', 'needs_approval', 'failed', 'paused', 'awaiting_device'],
      awaiting_device: ['transcribing', 'consolidating', 'failed', 'paused'],
      consolidating: ['completed', 'failed'],
      needs_approval: ['transcribing', 'consolidating', 'paused'],
      completed: [],
      paused: ['uploading', 'extracting', 'sectioning', 'transcribing'],
      failed: ['uploading', 'extracting', 'transcribing'],
    },
  },
} as const satisfies Record<string, Machine>;

export type MachineName = keyof typeof MACHINES;

export function stateLabel(machine: MachineName, state: string): { label: string; tone: Tone } {
  const def = (MACHINES[machine].states as Record<string, StateDef>)[state];
  return def ? { label: def.label, tone: def.tone } : { label: state, tone: 'neutral' };
}
