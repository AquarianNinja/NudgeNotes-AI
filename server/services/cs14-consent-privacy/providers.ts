/**
 * "Where your data goes" provider registry (APP02-F037). Data only — rendered by the public page.
 *
 * Facts are shown ONLY when confirmed from the provider's own published documentation, with the URL
 * and the date it was checked. Everything else is a placeholder that says "per provider terms —
 * verify". Pro uses only zero/minimal-retention providers with contractual no-training terms; that
 * contractual position is an OPERATOR ATTESTATION placeholder until legal confirms the contracts.
 */
export interface ProviderFact {
  text: string;
  /** Official source the fact was confirmed from. */
  source?: { url: string; checkedOn: string; quote: string };
  verified: boolean;
}

export interface ProviderEntry {
  id: 'anthropic' | 'openai' | 'assemblyai' | 'deepgram' | 'google_stt' | 'recall';
  name: string;
  role: string;
  /** What this app sends, and when. */
  sends: string;
  when: string;
  training: ProviderFact;
  retention: ProviderFact;
  officialUrl: string;
  officialUrlVerified: boolean;
}

const VERIFY = 'Per provider terms — verify.';
const CHECKED = '2026-12-01';

export const PROVIDERS: ProviderEntry[] = [
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    role: 'AI notes, titles, MindNotes, reports, drafting and optional sensitive-content suggestions',
    sends: 'Transcript text and your template instructions, wrapped as untrusted data. Never audio. Private contact names are replaced by "Speaker N".',
    when: 'Only when you generate AI output with your own Anthropic key or on the Pro plan.',
    training: {
      text: 'Anthropic’s Commercial Terms say Anthropic may not train models on customer content from its services.',
      verified: true,
      source: { url: 'https://www.anthropic.com/legal/commercial-terms', checkedOn: CHECKED, quote: 'Anthropic may not train models on Customer Content from Services.' },
    },
    retention: { text: `${VERIFY} The Commercial Terms do not state a retention period; it is set in Anthropic’s data processing terms.`, verified: false },
    officialUrl: 'https://www.anthropic.com/legal/commercial-terms',
    officialUrlVerified: true,
  },
  {
    id: 'openai',
    name: 'OpenAI',
    role: 'Cloud speech-to-text (when you choose an OpenAI transcription engine)',
    sends: 'Meeting audio for transcription.',
    when: 'Only when you choose an OpenAI engine with your own key or on the Pro plan.',
    training: {
      text: 'OpenAI states that data sent to its API is not used to train or improve its models (by default).',
      verified: true,
      source: { url: 'https://developers.openai.com/api/docs/guides/your-data', checkedOn: CHECKED, quote: 'data sent to the OpenAI API is not used to train or improve OpenAI models' },
    },
    retention: {
      text: 'OpenAI states that abuse-monitoring logs are kept for up to 30 days by default. Zero-retention terms require a separate agreement.',
      verified: true,
      source: { url: 'https://developers.openai.com/api/docs/guides/your-data', checkedOn: CHECKED, quote: 'By default, abuse monitoring logs are generated for all API feature usage and retained for up to 30 days' },
    },
    officialUrl: 'https://developers.openai.com/api/docs/guides/your-data',
    officialUrlVerified: true,
  },
  {
    id: 'assemblyai',
    name: 'AssemblyAI',
    role: 'Cloud speech-to-text',
    sends: 'Meeting audio for transcription.',
    when: 'Only when you choose an AssemblyAI engine with your own key or on the Pro plan.',
    training: { text: `${VERIFY} AssemblyAI’s privacy policy defers customer-data processing to the customer agreement.`, verified: false },
    retention: { text: VERIFY, verified: false },
    officialUrl: 'https://www.assemblyai.com/legal/privacy-policy',
    officialUrlVerified: true,
  },
  {
    id: 'deepgram',
    name: 'Deepgram',
    role: 'Cloud speech-to-text',
    sends: 'Meeting audio for transcription.',
    when: 'Only when you choose a Deepgram engine with your own key or on the Pro plan.',
    training: { text: VERIFY, verified: false },
    retention: { text: VERIFY, verified: false },
    officialUrl: 'https://deepgram.com/privacy',
    officialUrlVerified: false,
  },
  {
    id: 'google_stt',
    name: 'Google Cloud Speech-to-Text',
    role: 'Cloud speech-to-text',
    sends: 'Meeting audio for transcription.',
    when: 'Only when you choose a Google engine with your own service account or on the Pro plan.',
    training: {
      text: 'Google states that Cloud Speech-to-Text does not log customer audio or transcripts by default; data logging is an opt-in programme (this app never opts in).',
      verified: true,
      source: { url: 'https://docs.cloud.google.com/speech-to-text/docs/data-logging', checkedOn: CHECKED, quote: 'By default, Cloud Speech-to-Text does not log customer audio data or transcripts.' },
    },
    retention: { text: VERIFY, verified: false },
    officialUrl: 'https://docs.cloud.google.com/speech-to-text/docs/data-logging',
    officialUrlVerified: true,
  },
  {
    id: 'recall',
    name: 'Recall.ai',
    role: 'Meeting bot that joins calls on your behalf',
    sends: 'The bot joins the meeting link you schedule and returns the meeting audio to this app.',
    when: 'Only for meetings where you schedule the bot.',
    training: { text: VERIFY, verified: false },
    retention: { text: VERIFY, verified: false },
    officialUrl: 'https://www.recall.ai',
    officialUrlVerified: false,
  },
];

export const PRO_PROVIDER_POLICY = {
  rule: 'On the Pro plan we only route your content to providers with zero or minimal data retention and contractual no-training terms.',
  attestation: 'Operator attestation pending — contracts and retention settings are being confirmed with legal (placeholder).',
};

export const BYOK_NOTICE =
  'When you use your own API key, your content goes to that provider under YOUR account and YOUR agreement with them. Their retention and training terms apply, not ours.';

export const ON_DEVICE_NOTICE =
  'By default, transcription runs on your device in the browser. Nothing is sent to a speech provider unless you choose a cloud engine.';
