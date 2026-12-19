// src/components/SuggestionCard.tsx
import React from 'react';
import type {
  Correction,
  ToneSuggestion,
  StyleSuggestion,
  MixingCorrection,
  PunctuationIssue,
  EuphonyImprovement
} from '@/types';
import {
  Card,
  CardHeader,
  Button,
  Text,
  makeStyles,
  shorthands,
  tokens,
  Subtitle2,
  Caption1,
  Tooltip
} from '@fluentui/react-components';
import {
  Dismiss16Regular,
  Add16Regular,
  Eye16Regular,
  Checkmark16Regular,
  Warning16Regular,
  Info16Regular,
  Lightbulb16Regular,
  ArrowSwap16Regular,
  Sparkle16Regular
} from '@fluentui/react-icons';

const useStyles = makeStyles({
  card: {
    marginBottom: '10px',
    ...shorthands.transition('all', '0.2s', 'ease'),
    cursor: 'pointer',
    ':hover': {
      transform: 'translateX(4px)',
      boxShadow: tokens.shadow8,
    },
  },
  // Type specific indicators
  spelling: {
    borderLeft: `4px solid ${tokens.colorPaletteRedBorder2}`,
    backgroundColor: tokens.colorPaletteRedBackground1,
  },
  tone: {
    borderLeft: `4px solid ${tokens.colorPaletteYellowBorder2}`,
    backgroundColor: tokens.colorPaletteYellowBackground1,
  },
  style: {
    borderLeft: `4px solid ${tokens.colorPaletteGreenBorder2}`,
    backgroundColor: tokens.colorPaletteGreenBackground1,
  },
  mixing: {
    borderLeft: `4px solid ${tokens.colorPaletteBerryBorder2}`,
    backgroundColor: tokens.colorPaletteBerryBackground1,
  },
  punctuation: {
    borderLeft: `4px solid ${tokens.colorPaletteDarkOrangeBorder2}`,
    backgroundColor: tokens.colorPaletteDarkOrangeBackground1,
  },
  euphony: {
    borderLeft: `4px solid ${tokens.colorPaletteBerryBorder2}`,
    backgroundColor: tokens.colorPaletteBerryBackground1,
  },
  headerActions: {
    display: 'flex',
    gap: '4px',
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginTop: '8px',
  },
  wrongWordArea: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontWeight: 'bold',
  },
  reason: {
    fontStyle: 'italic',
    color: tokens.colorNeutralForeground2,
  },
  suggestionGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  previewBlock: {
    ...shorthands.padding('8px'),
    ...shorthands.borderRadius(tokens.borderRadiusMedium),
    backgroundColor: tokens.colorNeutralBackground3,
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke1),
    fontSize: '12px',
    lineHeight: '1.4',
  },
  previewLabel: {
    fontWeight: 'bold',
    marginBottom: '4px',
    display: 'block',
  }
});

type HighlightFn = (text: string, color: string, position?: number) => void;
type ReplaceFn = (oldText: string, newText: string, position?: number) => void;

interface BaseProps {
  onDismiss: () => void;
  onHighlight: HighlightFn;
  onReplace: ReplaceFn;
  onManualReplace: (oldText: string, newText: string) => void;
  onAddToDictionary?: (word: string) => void;
}

interface SpellingCardProps extends BaseProps {
  type: 'spelling';
  data: Correction;
}
interface ToneCardProps extends BaseProps {
  type: 'tone';
  data: ToneSuggestion;
}
interface StyleCardProps extends BaseProps {
  type: 'style';
  data: StyleSuggestion;
}
interface MixingCardProps extends BaseProps {
  type: 'mixing';
  data: MixingCorrection;
}
interface PunctuationCardProps extends BaseProps {
  type: 'punctuation';
  data: PunctuationIssue;
}
interface EuphonyCardProps extends BaseProps {
  type: 'euphony';
  data: EuphonyImprovement;
}

type SuggestionCardProps =
  | SpellingCardProps
  | ToneCardProps
  | StyleCardProps
  | MixingCardProps
  | PunctuationCardProps
  | EuphonyCardProps;

const COLORS: Record<SuggestionCardProps['type'], string> = {
  spelling: '#fee2e2',
  tone: '#fef3c7',
  style: '#ccfbf1',
  mixing: '#ddd6fe',
  punctuation: '#fed7aa',
  euphony: '#fce7f3'
};

export const SuggestionCard: React.FC<SuggestionCardProps> = (props) => {
  const { type, data, onDismiss, onHighlight, onReplace, onManualReplace, onAddToDictionary } = props;
  const styles = useStyles();

  const baseColor = COLORS[type];

  const getHighlightTarget = (): { text: string; position?: number } => {
    switch (type) {
      case 'spelling':
        return { text: data.wrong, position: (data as Correction).position };
      case 'tone':
        return { text: (data as ToneSuggestion).current, position: (data as ToneSuggestion).position };
      case 'style':
        return { text: (data as StyleSuggestion).current, position: (data as StyleSuggestion).position };
      case 'mixing':
        return { text: (data as MixingCorrection).current, position: (data as MixingCorrection).position };
      case 'punctuation':
        return { text: (data as PunctuationIssue).currentSentence, position: (data as PunctuationIssue).position };
      case 'euphony':
        return { text: (data as EuphonyImprovement).current, position: (data as EuphonyImprovement).position };
      default:
        return { text: '', position: undefined };
    }
  };

  const handleFocus = () => {
    const t = getHighlightTarget();
    if (t.text) onHighlight(t.text, baseColor, t.position);
  };

  const header = (
    <div className={styles.headerActions}>
      <Tooltip content="ডকুমেন্টে দেখুন" relationship="description">
        <Button
          appearance="subtle"
          icon={<Eye16Regular />}
          onClick={(e) => { e.stopPropagation(); handleFocus(); }}
          size="small"
          aria-label="ডকুমেন্টে দেখুন"
        />
      </Tooltip>
      {type === 'spelling' && onAddToDictionary && (
        <Tooltip content="ডিকশনারিতে যোগ করুন" relationship="description">
          <Button
            appearance="subtle"
            icon={<Add16Regular />}
            onClick={(e) => {
              e.stopPropagation();
              onAddToDictionary((data as Correction).wrong);
            }}
            size="small"
            style={{ color: tokens.colorPaletteGreenForeground1 }}
            aria-label="ডিকশনারিতে যোগ করুন"
          />
        </Tooltip>
      )}
      <Tooltip content="বাতিল করুন" relationship="description">
        <Button
          appearance="subtle"
          icon={<Dismiss16Regular />}
          onClick={(e) => { e.stopPropagation(); onDismiss(); }}
          size="small"
          aria-label="বাতিল করুন"
        />
      </Tooltip>
    </div>
  );

  return (
    <Card
      className={`${styles.card} ${styles[type]} animate-slide-up`}
      onMouseEnter={handleFocus}
      onClick={handleFocus}
    >
      <CardHeader action={header} />

      <div className={styles.content}>
        {type === 'spelling' && (
          <>
            <div className={styles.wrongWordArea}>
              <Warning16Regular style={{ color: tokens.colorPaletteRedForeground1 }} />
              <Text weight="semibold">{(data as Correction).wrong}</Text>
            </div>
            {(data as Correction).reason && (
              <Caption1 className={styles.reason}>{(data as Correction).reason}</Caption1>
            )}
            <div className={styles.suggestionGroup}>
              {(data as Correction).suggestions.map((s, j) => (
                <Button
                  key={j}
                  appearance="primary"
                  icon={<Checkmark16Regular />}
                  onClick={(e) => {
                    e.stopPropagation();
                    onReplace((data as Correction).wrong, s, (data as Correction).position);
                  }}
                  size="small"
                >
                  {s}
                </Button>
              ))}
              <Button
                appearance="subtle"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onManualReplace((data as Correction).wrong, (data as Correction).suggestions[0]);
                }}
              >
                সিলেকশনে অ্যাপ্লাই
              </Button>
            </div>
          </>
        )}

        {type === 'tone' && (
          <>
            <div className={styles.wrongWordArea}>
              <Lightbulb16Regular style={{ color: tokens.colorPaletteYellowForeground1 }} />
              <Text weight="semibold" style={{ color: tokens.colorPaletteYellowForeground1 }}>
                {(data as ToneSuggestion).current}
              </Text>
            </div>
            <Caption1 className={styles.reason}>{(data as ToneSuggestion).reason}</Caption1>
            <Button
              appearance="primary"
              icon={<Sparkle16Regular />}
              onClick={(e) => {
                e.stopPropagation();
                onReplace(
                  (data as ToneSuggestion).current,
                  (data as ToneSuggestion).suggestion,
                  (data as ToneSuggestion).position
                );
              }}
              size="small"
            >
              {(data as ToneSuggestion).suggestion}
            </Button>
            <Button
              appearance="subtle"
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onManualReplace((data as ToneSuggestion).current, (data as ToneSuggestion).suggestion);
              }}
            >
              সিলেকশনে অ্যাপ্লাই
            </Button>
          </>
        )}

        {type === 'style' && (
          <>
            <div className={styles.wrongWordArea}>
              <ArrowSwap16Regular style={{ color: tokens.colorPaletteGreenForeground1 }} />
              <Text weight="semibold">{(data as StyleSuggestion).current}</Text>
            </div>
            <Button
              appearance="primary"
              icon={<Checkmark16Regular />}
              onClick={(e) => {
                e.stopPropagation();
                onReplace(
                  (data as StyleSuggestion).current,
                  (data as StyleSuggestion).suggestion,
                  (data as StyleSuggestion).position
                );
              }}
              size="small"
            >
              {(data as StyleSuggestion).suggestion}
            </Button>
            <Button
              appearance="subtle"
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onManualReplace((data as StyleSuggestion).current, (data as StyleSuggestion).suggestion);
              }}
            >
              সিলেকশনে অ্যাপ্লাই
            </Button>
          </>
        )}

        {type === 'mixing' && (
          <>
            <div className={styles.wrongWordArea}>
              <Info16Regular style={{ color: tokens.colorPaletteBerryForeground1 }} />
              <Subtitle2 style={{ color: tokens.colorPaletteBerryForeground1 }}>
                সাধু/চলিত মিশ্র: {(data as MixingCorrection).current}
              </Subtitle2>
            </div>
            {(data as MixingCorrection).type && (
              <Caption1 className={styles.reason}>ধরন: {(data as MixingCorrection).type}</Caption1>
            )}
            <Button
              appearance="primary"
              icon={<Checkmark16Regular />}
              onClick={(e) => {
                e.stopPropagation();
                onReplace(
                  (data as MixingCorrection).current,
                  (data as MixingCorrection).suggestion,
                  (data as MixingCorrection).position
                );
              }}
              size="small"
            >
              {(data as MixingCorrection).suggestion}
            </Button>
            <Button
              appearance="subtle"
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onManualReplace((data as MixingCorrection).current, (data as MixingCorrection).suggestion);
              }}
            >
              সিলেকশনে অ্যাপ্লাই
            </Button>
          </>
        )}

        {type === 'punctuation' && (
          <>
            <div className={styles.wrongWordArea}>
              <Warning16Regular style={{ color: tokens.colorPaletteDarkOrangeForeground1 }} />
              <Text weight="semibold">{(data as PunctuationIssue).issue}</Text>
            </div>
            <Caption1 className={styles.reason}>{(data as PunctuationIssue).explanation}</Caption1>

            <div className={styles.previewBlock}>
              <Caption1 className={styles.previewLabel}>বর্তমান বাক্য:</Caption1>
              <Text size={200}>{(data as PunctuationIssue).currentSentence}</Text>
            </div>

            <Button
              appearance="primary"
              icon={<Checkmark16Regular />}
              onClick={(e) => {
                e.stopPropagation();
                onReplace(
                  (data as PunctuationIssue).currentSentence,
                  (data as PunctuationIssue).correctedSentence,
                  (data as PunctuationIssue).position
                );
              }}
              size="small"
            >
              সংশোধিত বাক্য প্রয়োগ করুন
            </Button>

            <div className={styles.previewBlock} style={{ backgroundColor: tokens.colorPaletteDarkOrangeBackground1 }}>
              <Caption1 className={styles.previewLabel}>সংশোধিত বাক্য:</Caption1>
              <Text size={200}>{(data as PunctuationIssue).correctedSentence}</Text>
            </div>
            <Button
              appearance="subtle"
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onManualReplace((data as PunctuationIssue).currentSentence, (data as PunctuationIssue).correctedSentence);
              }}
            >
              সিলেকশনে অ্যাপ্লাই
            </Button>
          </>
        )}

        {type === 'euphony' && (
          <>
            <div className={styles.wrongWordArea}>
              <Sparkle16Regular style={{ color: tokens.colorPaletteBerryForeground1 }} />
              <Text weight="semibold">{(data as EuphonyImprovement).current}</Text>
            </div>
            <Caption1 className={styles.reason}>{(data as EuphonyImprovement).reason}</Caption1>
            <div className={styles.suggestionGroup}>
              {(data as EuphonyImprovement).suggestions.map((s, j) => (
                <Button
                  key={j}
                  appearance="primary"
                  icon={<Sparkle16Regular />}
                  onClick={(e) => {
                    e.stopPropagation();
                    onReplace(
                      (data as EuphonyImprovement).current,
                      s,
                      (data as EuphonyImprovement).position
                    );
                  }}
                  size="small"
                >
                  {s}
                </Button>
              ))}
              <Button
                appearance="subtle"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onManualReplace((data as EuphonyImprovement).current, (data as EuphonyImprovement).suggestions[0]);
                }}
              >
                সিলেকশনে অ্যাপ্লাই
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
};