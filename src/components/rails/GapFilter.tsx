import { useMemo } from 'react';
import { useTranslation, withThousands } from '../../i18n';
import { GAPS, hasGap } from '../../lib/pending';
import type { Gap, Manga } from '../../types';
import { Choice, FoldRow } from './FilterRows';

interface GapFilterProps {
  /** All of them, whatever the filter. */
  series: Manga[];
  value: Gap | 'any' | undefined;
  open: boolean;
  onToggle: () => void;
  onPick: (gap: Gap | 'any' | undefined) => void;
}

/** Series with something still to be filled in. Hidden once there are none. */
export function GapFilter({ series, value, onPick, ...row }: GapFilterProps) {
  const { t } = useTranslation();
  const counts = useMemo(
    () =>
      (['any', ...GAPS] as const).map((gap) => ({ gap, count: series.filter((manga) => hasGap(manga, gap)).length })),
    [series]
  );
  if (!counts[0].count && !value) return null;
  const nameOf = (gap: Gap | 'any') => t(gap === 'any' ? 'gapAny' : gap);
  return (
    <FoldRow icon="incomplete" label={t('gaps')} value={value ? nameOf(value) : t('all')} changed={!!value} {...row}>
      <Choice
        label={t('gaps')}
        options={[
          { value: undefined, label: t('all') },
          ...counts
            .filter(({ count }) => count > 0)
            .map(({ gap, count }) => ({ value: gap, label: `${nameOf(gap)} (${withThousands(t, count)})` })),
        ]}
        value={value}
        onPick={onPick}
      />
    </FoldRow>
  );
}
