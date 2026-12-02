'use client';

import * as React from 'react';
import { SegmentedTabs } from '@/components/ui';
import { CategoriesPanel } from './CategoriesPanel';
import { LearnedWordsPanel } from './LearnedWordsPanel';
import { RulesEditor } from './RulesEditor';
import { CleanupDefaults } from './CleanupDefaults';
import { VocabularyIndicator } from './VocabularyIndicator';

type Tab = 'vocabulary' | 'learned' | 'replacements' | 'cleanup';

/** Dictionary (CS-09): APP01-F011/F026/F027/F033 vocabulary, learned words, F028–F031 replacements, F034–F036 clean-up. */
export function DictionaryView({ initialTab }: { initialTab?: Tab }) {
  const [tab, setTab] = React.useState<Tab>(initialTab ?? 'vocabulary');
  return (
    <div className="flex flex-col gap-6">
      <SegmentedTabs<Tab>
        ariaLabel="Dictionary sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'vocabulary', label: 'Vocabulary' },
          { value: 'learned', label: 'Learned words' },
          { value: 'replacements', label: 'Replacements' },
          { value: 'cleanup', label: 'Clean-up' },
        ]}
      />
      <div role="tabpanel" aria-label={tab}>
        {tab === 'vocabulary' && (
          <div className="flex flex-col gap-6">
            <VocabularyIndicator />
            <CategoriesPanel />
          </div>
        )}
        {tab === 'learned' && <LearnedWordsPanel />}
        {tab === 'replacements' && <RulesEditor />}
        {tab === 'cleanup' && <CleanupDefaults />}
      </div>
    </div>
  );
}
