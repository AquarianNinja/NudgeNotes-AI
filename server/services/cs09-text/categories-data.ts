/**
 * Built-in vocabulary categories (APP01-F033): about 15 industry categories in R1.
 * Insurance, IT, Financial Services, Legal and Medical are named by the product decision. The full
 * list is PENDING CONFIRMATION — the other ten are placeholders, flagged `pendingConfirmation` in
 * data and labelled in the UI. Bump `dataVersion` when terms change; the seeder upserts by key.
 */
export interface BuiltinCategory {
  key: string;
  name: string;
  description: string;
  pendingConfirmation: boolean;
  dataVersion: number;
  terms: string[];
}

export const BUILTIN_CATEGORIES: BuiltinCategory[] = [
  {
    key: 'insurance',
    name: 'Insurance',
    description: 'Underwriting, claims and policy administration.',
    pendingConfirmation: false,
    dataVersion: 1,
    terms: ['underwriting', 'reinsurance', 'actuarial', 'loss ratio', 'combined ratio', 'deductible', 'premium', 'policyholder', 'endorsement', 'subrogation', 'indemnity', 'claims adjuster', 'binder', 'rider', 'exclusion', 'Lloyd’s', 'cedent', 'IBNR', 'Solvency II', 'bordereau'],
  },
  {
    key: 'it',
    name: 'Information Technology',
    description: 'Software, cloud and infrastructure.',
    pendingConfirmation: false,
    dataVersion: 1,
    terms: ['Kubernetes', 'Terraform', 'microservices', 'CI/CD', 'DevOps', 'API gateway', 'OAuth', 'SAML', 'single sign-on', 'latency', 'throughput', 'Postgres', 'Kafka', 'serverless', 'containerisation', 'SLA', 'SRE', 'observability', 'Jira', 'GitHub', 'TypeScript', 'Azure', 'AWS'],
  },
  {
    key: 'financial_services',
    name: 'Financial Services',
    description: 'Banking, capital markets and asset management.',
    pendingConfirmation: false,
    dataVersion: 1,
    terms: ['EBITDA', 'basis points', 'liquidity', 'amortisation', 'hedge', 'derivatives', 'Basel III', 'KYC', 'AML', 'capital adequacy', 'fixed income', 'yield curve', 'collateral', 'securitisation', 'treasury', 'IFRS 9', 'net interest margin', 'custodian', 'leverage ratio', 'tier 1 capital'],
  },
  {
    key: 'legal',
    name: 'Legal',
    description: 'Contracts, litigation and compliance.',
    pendingConfirmation: false,
    dataVersion: 1,
    terms: ['indemnification', 'force majeure', 'jurisdiction', 'arbitration', 'plaintiff', 'defendant', 'affidavit', 'deposition', 'statute of limitations', 'non-disclosure agreement', 'tort', 'injunction', 'precedent', 'counterparty', 'heads of terms', 'governing law', 'warranty', 'liquidated damages', 'GDPR', 'due diligence'],
  },
  {
    key: 'medical',
    name: 'Medical',
    description: 'Clinical, pharmacology and care settings.',
    pendingConfirmation: false,
    dataVersion: 1,
    terms: ['hypertension', 'tachycardia', 'myocardial infarction', 'anticoagulant', 'contraindication', 'comorbidity', 'prognosis', 'pathology', 'oncology', 'radiology', 'MRI', 'CT scan', 'triage', 'outpatient', 'dosage', 'milligrams', 'electrocardiogram', 'differential diagnosis', 'palliative', 'NHS'],
  },
  // ───── Placeholders: list pending confirmation (APP01-F033). ─────
  {
    key: 'pharmaceuticals',
    name: 'Pharmaceuticals & Life Sciences',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['pharmacovigilance', 'clinical trial', 'phase III', 'biosimilar', 'GMP', 'FDA', 'EMA', 'placebo', 'efficacy', 'regulatory submission'],
  },
  {
    key: 'energy',
    name: 'Energy & Utilities',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['megawatt', 'grid', 'renewables', 'decarbonisation', 'baseload', 'feed-in tariff', 'transmission', 'upstream', 'downstream', 'net zero'],
  },
  {
    key: 'manufacturing',
    name: 'Manufacturing',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['lean manufacturing', 'kanban', 'OEE', 'bill of materials', 'tolerance', 'throughput', 'Six Sigma', 'supply chain', 'just-in-time', 'MRP'],
  },
  {
    key: 'retail',
    name: 'Retail & Consumer',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['SKU', 'omnichannel', 'footfall', 'basket size', 'planogram', 'markdown', 'shrinkage', 'like-for-like', 'merchandising', 'loyalty scheme'],
  },
  {
    key: 'telecommunications',
    name: 'Telecommunications',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['5G', 'spectrum', 'backhaul', 'ARPU', 'churn', 'fibre', 'latency', 'roaming', 'MVNO', 'network slicing'],
  },
  {
    key: 'public_sector',
    name: 'Public Sector',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['procurement', 'tender', 'framework agreement', 'stakeholder', 'business case', 'spending review', 'FOI', 'devolution', 'statutory', 'value for money'],
  },
  {
    key: 'education',
    name: 'Education',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['curriculum', 'pedagogy', 'syllabus', 'accreditation', 'safeguarding', 'Ofsted', 'tuition', 'undergraduate', 'postgraduate', 'assessment'],
  },
  {
    key: 'real_estate',
    name: 'Real Estate & Construction',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['freehold', 'leasehold', 'planning permission', 'conveyancing', 'cap rate', 'snagging', 'quantity surveyor', 'BIM', 'retrofit', 'yield'],
  },
  {
    key: 'media',
    name: 'Media & Entertainment',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['programmatic', 'CPM', 'impressions', 'post-production', 'licensing', 'royalties', 'streaming', 'syndication', 'storyboard', 'audience share'],
  },
  {
    key: 'transport',
    name: 'Transport & Logistics',
    description: 'Pending confirmation — the full category list is not final.',
    pendingConfirmation: true,
    dataVersion: 1,
    terms: ['last mile', 'freight', 'fulfilment', 'cross-docking', 'bill of lading', 'incoterms', 'TEU', 'telematics', 'route optimisation', 'warehousing'],
  },
];
