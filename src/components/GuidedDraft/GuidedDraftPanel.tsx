// src/components/GuidedDraft/GuidedDraftPanel.tsx
import React, { useMemo } from 'react';
import {
  Badge,
  Body1,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
  Divider,
  Field,
  Input,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  ProgressBar,
  Select,
  Subtitle2,
  Text,
  Textarea,
  tokens,
  makeStyles,
  shorthands,
  Tag,
  Skeleton,
  SkeletonItem,
} from '@fluentui/react-components';
import {
  Add16Regular,
  ArrowDown16Regular,
  ArrowLeft16Regular,
  ArrowRight16Regular,
  Copy16Regular,
  CursorClickRegular,
  Dismiss16Regular,
  Info16Regular,
  Person16Regular,
  Search16Regular,
  Sparkle16Regular,
  Warning16Regular,
  History16Regular,
  MoreHorizontal16Regular,
  ArrowDownload16Regular,
  ArrowUpload16Regular,
} from '@fluentui/react-icons';

import { DraftTemplate, Question } from '@/features/guidedDraft/templates';
import { DraftResult } from '@/features/guidedDraft/service';
import { GuidedDraftPhase } from '@/hooks/useGuidedDraft';
import { renderBlocksToPlainText } from '@/features/guidedDraft/renderHtml';
import { ProfileDialog } from './ProfileDialog';
import { TemplateBuilderDialog } from './TemplateBuilderDialog';
import { DraftHistoryDialog } from './DraftHistoryDialog';
import { TemplateImportExport, TemplateImportExportHandle } from './TemplateImportExport';
import { DraftHistoryItem } from '@/features/guidedDraft/draftHistory/storage';
import { Message } from '@/types';
import { useSettingsContext } from '../../contexts/SettingsContext';

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },

  pickerCard: {
    backgroundColor: tokens.colorNeutralBackground2,
  },

  searchArea: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    ...shorthands.padding('12px', '16px'),
  },

  filterToggleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
    rowGap: '6px',
    justifyContent: 'space-between',
  },

  actionRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
    rowGap: '6px',
    marginTop: '4px',
  },

  chipContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    marginTop: '2px',
  },

  filterSummaryRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    flex: 1,
    flexWrap: 'wrap',
  },

  templateList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginTop: '4px',
  },

  wizardHeader: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginBottom: '4px',
  },

  wizardNav: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '8px',
  },

  wizardCard: {
    ...shorthands.padding('16px'),
  },

  footerActions: {
    display: 'flex',
    gap: '10px',
    marginTop: '4px',
  },

  legalBanner: {
    background: tokens.colorPaletteRedBackground1,
    ...shorthands.padding('10px', '14px'),
    ...shorthands.borderRadius('6px'),
    borderLeft: `4px solid ${tokens.colorPaletteRedBorder1}`,
    marginBottom: '4px',
  },

  previewCard: {
    backgroundColor: tokens.colorNeutralBackground1,
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke1),
  },

  previewTitleArea: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shorthands.padding('12px', '16px', '8px', '16px'),
    gap: '8px',
  },

  previewScrollArea: {
    ...shorthands.padding('0', '12px', '12px', '12px'),
  },

  textarea: {
    width: '100%',
    ...shorthands.border('none'),
    backgroundColor: tokens.colorNeutralBackground3,
    ...shorthands.borderRadius(tokens.borderRadiusMedium),
    fontStyle: 'normal',
  },

  actionGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px',
    // narrow panel fallback
    '@media (max-width: 320px)': {
      gridTemplateColumns: '1fr',
    },
  },

  hintBanner: {
    background: tokens.colorPaletteYellowBackground1,
    ...shorthands.padding('12px'),
    ...shorthands.borderRadius('8px'),
    ...shorthands.border('1px', 'solid', tokens.colorPaletteYellowBorder1),
    marginTop: '8px',
  },

  infoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
});

interface GuidedDraftPanelProps {
  phase: GuidedDraftPhase;
  setPhase: (phase: GuidedDraftPhase) => void;

  selectedTemplate: DraftTemplate | null;
  visibleQuestions: Question[];
  currentQuestionIndex: number;
  currentQuestion: Question | undefined;
  answers: Record<string, any>;
  handleAnswerChange: (key: string, value: any) => void;
  nextStep: () => void;
  prevStep: () => void;
  isLastStep: boolean;

  // Picker
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  selectedCategory: string;
  setSelectedCategory: (val: string) => void;
  filteredTemplates: DraftTemplate[];
  categories: string[];
  selectTemplate: (id: string) => void;
  templatesLoadError?: boolean;

  // Preview
  isLoading: boolean;
  progressText: string;
  message: Message | null;
  draftResult: DraftResult | null;
  generatePreview: () => void;
  reset: () => void;
  stopRun: () => void;

  // Word Actions
  applyInsertAtCursor: () => void;
  applyInsertBelow: () => void;
  copyToClipboard: () => void;
  refreshTemplates: () => Promise<void>;
  loadDraftFromHistory: (item: DraftHistoryItem) => void;
  showMessage: (text: string, type: 'success' | 'error' | 'info') => void;
}

export const GuidedDraftPanel: React.FC<GuidedDraftPanelProps> = (props) => {
  const {
    phase,
    setPhase,
    selectedTemplate,
    visibleQuestions,
    currentQuestionIndex,
    currentQuestion,
    answers,
    handleAnswerChange,
    nextStep,
    prevStep,
    isLastStep,

    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    filteredTemplates,
    categories,
    selectTemplate,

    isLoading,
    progressText,
    message,
    draftResult,
    generatePreview,
    reset,
    stopRun,

    applyInsertAtCursor,
    applyInsertBelow,
    copyToClipboard,
    refreshTemplates,
    templatesLoadError,
    loadDraftFromHistory,
    showMessage,
  } = props;

  const styles = useStyles();
  const { privacyMode: isPrivacyModeOn } = useSettingsContext();

  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const [isBuilderOpen, setIsBuilderOpen] = React.useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = React.useState(false);

  const [isLegalConfirmOpen, setIsLegalConfirmOpen] = React.useState(false);
  const [pendingLegalAction, setPendingLegalAction] = React.useState<(() => void) | null>(null);

  const [isFilterDialogOpen, setIsFilterDialogOpen] = React.useState(false);
  const importExportRef = React.useRef<TemplateImportExportHandle>(null);

  const isLegalTemplate =
    selectedTemplate?.categoryBn === 'আইনি/লিগ্যাল' ||
    (selectedTemplate?.categoryBn ?? '').includes('আইনি') ||
    (selectedTemplate?.id ?? '').startsWith('legal-');

  const handleActionWithLegalCheck = (action: () => void) => {
    if (isLegalTemplate) {
      setPendingLegalAction(() => action);
      setIsLegalConfirmOpen(true);
    } else {
      action();
    }
  };

  const isNextDisabled = useMemo(() => {
    if (!currentQuestion) return false;
    if (!currentQuestion.required) return false;
    const val = answers[currentQuestion.key];
    return val === undefined || val === null || String(val).trim() === '';
  }, [currentQuestion, answers]);

  // -----------------------
  // Screen A: Template Picker
  // -----------------------
  if (phase === 'picker') {
    return (
      <div className={styles.root}>
        <Card className={styles.pickerCard}>
          <div className={styles.searchArea}>
            <Input
              contentBefore={<Search16Regular />}
              placeholder="টেমপ্লেট খুঁজুন..."
              value={searchQuery}
              onChange={(_e, data) => setSearchQuery(data.value)}
              size="small"
            />

            <div className={styles.filterToggleRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: 1 }}>
                <Tag
                  appearance={selectedCategory === 'all' ? 'brand' : 'outline'}
                  onClick={() => setSelectedCategory('all')}
                  size="extra-small"
                  style={{ cursor: 'pointer' }}
                >
                  সব
                </Tag>

                {selectedCategory !== 'all' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Text size={100} weight="semibold" style={{ color: tokens.colorBrandForeground1 }}>
                      ফিল্টার: {selectedCategory}
                    </Text>

                    <Button
                      size="small"
                      appearance="outline"
                      onClick={() => setSelectedCategory('all')}
                      style={{ minHeight: '28px', padding: '0 10px', flexShrink: 0 }}
                      aria-label="ফিল্টার পরিষ্কার করুন"
                      title="ফিল্টার পরিষ্কার করুন"
                    >
                      পরিষ্কার
                    </Button>
                  </div>
                )}

                <Button
                  size="small"
                  appearance="outline"
                  onClick={() => setIsFilterDialogOpen(true)}
                  style={{ marginLeft: 'auto', fontWeight: 600, minHeight: '28px', padding: '0 10px', flexShrink: 0 }}
                  aria-label="ফিল্টার নির্বাচন করুন"
                  title="ফিল্টার"
                >
                  ফিল্টার
                </Button>
              </div>
            </div>

            <div className={styles.actionRow}>
              <TemplateImportExport ref={importExportRef} onSuccess={refreshTemplates} showMessage={showMessage} />
              <Menu>
                <MenuTrigger disableButtonEnhancement>
                  <Button
                    size="small"
                    icon={<MoreHorizontal16Regular />}
                    appearance="subtle"
                    title="আরও"
                    aria-label="আরও অপশন"
                  >
                    আরও
                  </Button>
                </MenuTrigger>
                <MenuPopover>
                  <MenuList>
                    <MenuItem
                      icon={<Person16Regular />}
                      onClick={() => setIsProfileOpen(true)}
                    >
                      আমার প্রোফাইল
                    </MenuItem>
                    <MenuItem
                      icon={<Add16Regular />}
                      onClick={() => setIsBuilderOpen(true)}
                    >
                      নতুন টেমপ্লেট
                    </MenuItem>
                    <MenuItem
                      icon={<History16Regular />}
                      onClick={() => setIsHistoryOpen(true)}
                    >
                      আগের ড্রাফট
                    </MenuItem>
                    <MenuItem
                      icon={<ArrowDownload16Regular />}
                      onClick={() => importExportRef.current?.handleExport()}
                    >
                      টেমপ্লেট এক্সপোর্ট করুন
                    </MenuItem>
                    <MenuItem
                      icon={<ArrowUpload16Regular />}
                      onClick={() => importExportRef.current?.handleImportClick()}
                    >
                      টেমপ্লেট ইমপোর্ট করুন
                    </MenuItem>
                  </MenuList>
                </MenuPopover>
              </Menu>
            </div>

            {templatesLoadError && (
              <div
                className="message-box error"
                style={{
                  padding: '8px 12px',
                  fontSize: '12px',
                  marginTop: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Warning16Regular />
                  টেমপ্লেট লোড করা যায়নি। ইন্টারনেট সংযোগ চেক করুন।
                </span>
                <Button
                  size="small"
                  appearance="subtle"
                  onClick={refreshTemplates}
                  style={{ height: '20px', minWidth: 'auto' }}
                  aria-label="টেমপ্লেট তালিকা আপডেট করুন"
                >
                  আবার চেষ্টা করুন
                </Button>
              </div>
            )}

          </div>
        </Card>

        <ProfileDialog isOpen={isProfileOpen} onOpenChange={setIsProfileOpen} />

        <TemplateBuilderDialog
          isOpen={isBuilderOpen}
          onOpenChange={setIsBuilderOpen}
          onSaveSuccess={refreshTemplates}
        />

        <DraftHistoryDialog
          isOpen={isHistoryOpen}
          onOpenChange={setIsHistoryOpen}
          onLoadDraft={loadDraftFromHistory}
          onShowMessage={showMessage}
          onRequestLegalConfirm={(action) => {
            setPendingLegalAction(() => action);
            setIsLegalConfirmOpen(true);
          }}
        />

        <Dialog
          open={isFilterDialogOpen}
          onOpenChange={(_e, data) => setIsFilterDialogOpen(data.open)}
        >
          <DialogSurface>
            <DialogBody>
              <DialogTitle>ক্যাটাগরি নির্বাচন করুন</DialogTitle>
              <DialogContent>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                  {categories.map((cat: string) => (
                    <Tag
                      key={cat}
                      appearance={selectedCategory === cat ? 'brand' : 'outline'}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setIsFilterDialogOpen(false);
                      }}
                      size="small"
                      style={{ cursor: 'pointer' }}
                    >
                      {cat === 'all' ? 'সব' : cat}
                    </Tag>
                  ))}
                </div>
              </DialogContent>
              <DialogActions>
                <DialogTrigger disableButtonEnhancement>
                  <Button appearance="subtle">বন্ধ করুন</Button>
                </DialogTrigger>
              </DialogActions>
            </DialogBody>
          </DialogSurface>
        </Dialog>

        <div className={styles.templateList}>
          {filteredTemplates.length > 0 ? (
            filteredTemplates.map((t: DraftTemplate) => (
              <Card
                key={t.id}
                onClick={() => selectTemplate(t.id)}
                style={{ cursor: 'pointer' }}
                size="small"
              >
                <Subtitle2>{t.titleBn}</Subtitle2>
                <Body1 style={{ opacity: 0.8 }}>{t.descriptionBn}</Body1>
                <div style={{ marginTop: '4px' }}>
                  <Badge appearance="tint" color="brand" size="small">
                    {t.categoryBn}
                  </Badge>
                </div>
              </Card>
            ))
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', color: tokens.colorNeutralForeground4 }}>
              কোনো টেমপ্লেট পাওয়া যায়নি।
            </div>
          )}
        </div>
      </div>
    );
  }

  // -----------------------
  // Screen B: Wizard
  // -----------------------
  if (phase === 'wizard') {
    const total = visibleQuestions.length || 0;
    const progress = total > 0 ? (currentQuestionIndex + 1) / total : 0;

    // Safety: template with no questions
    if (!currentQuestion) {
      return (
        <div className={styles.root}>
          <Card className={styles.wizardCard}>
            <Subtitle2>এই টেমপ্লেটে কোনো প্রশ্ন নেই</Subtitle2>
            <Body1 style={{ opacity: 0.85, marginTop: 6 }}>
              টেমপ্লেট সেটআপ যাচাই করুন বা অন্য টেমপ্লেট নির্বাচন করুন।
            </Body1>

            <div style={{ marginTop: 12 }}>
              <Button appearance="primary" size="small" onClick={reset}>
                টেমপ্লেট তালিকায় ফিরুন
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    return (
      <div className={styles.root}>
        <div className={styles.wizardHeader}>
          <div className={styles.wizardNav}>
            <Button size="small" icon={<ArrowLeft16Regular />} onClick={reset} appearance="subtle">
              ফিরে যান
            </Button>

            <Subtitle2 style={{ textAlign: 'center', flex: 1 }}>{selectedTemplate?.titleBn}</Subtitle2>

            <Text size={100} weight="semibold">
              {currentQuestionIndex + 1}/{total}
            </Text>
          </div>

          <ProgressBar value={progress} color="brand" thickness="medium" />
        </div>

        {isPrivacyModeOn && (
          <div className={styles.hintBanner} style={{ marginTop: 0, marginBottom: '4px', padding: '8px' }}>
            <div className={styles.infoRow}>
              <Info16Regular color={tokens.colorNeutralForeground3} />
              <Text size={100} style={{ color: tokens.colorNeutralForeground3 }}>
                প্রাইভেসি মোড চালু আছে—প্রোফাইল থেকে তথ্য স্বয়ংক্রিয়ভাবে বসানো হবে না।
              </Text>
            </div>
          </div>
        )}

        {isLegalTemplate && (
          <div className={styles.legalBanner}>
            <div className={styles.infoRow}>
              <Warning16Regular color={tokens.colorPaletteRedForeground1} />
              <Text size={200} weight="semibold" style={{ color: tokens.colorPaletteRedForeground1 }}>
                সতর্কবার্তা
              </Text>
            </div>
            <Text size={100} block style={{ marginTop: '2px' }}>
              এটি একটি আইনি খসড়া। ব্যবহারের আগে বিশেষজ্ঞ বা আইনজীবীর পরামর্শ নিন।
            </Text>
          </div>
        )}

        <Card className={styles.wizardCard}>
          <Field label={currentQuestion.labelBn} required={currentQuestion.required} hint={currentQuestion.placeholderBn}>
            {currentQuestion.inputType === 'select' ? (
              <Select
                value={answers[currentQuestion.key] || ''}
                onChange={(_e, data) => handleAnswerChange(currentQuestion.key, data.value)}
                size="small"
              >
                <option value="">নির্বাচন করুন</option>
                {(currentQuestion.optionsBn ?? []).map((opt: string) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            ) : currentQuestion.inputType === 'textarea' ? (
              <Textarea
                value={answers[currentQuestion.key] || ''}
                onChange={(_e, data) => handleAnswerChange(currentQuestion.key, data.value)}
                placeholder={currentQuestion.placeholderBn}
                rows={5}
                size="small"
              />
            ) : (
              <Input
                type={currentQuestion.inputType}
                value={answers[currentQuestion.key] || ''}
                onChange={(_e, data) => handleAnswerChange(currentQuestion.key, data.value)}
                placeholder={currentQuestion.placeholderBn}
                size="small"
              />
            )}
          </Field>
        </Card>

        <div className={styles.footerActions}>
          <Button style={{ flex: 1 }} disabled={currentQuestionIndex === 0} onClick={prevStep} size="small">
            পূর্ববর্তী
          </Button>

          {!isLastStep ? (
            <Button
              appearance="primary"
              style={{ flex: 1 }}
              disabled={isNextDisabled}
              onClick={nextStep}
              icon={<ArrowRight16Regular />}
              iconPosition="after"
              size="small"
            >
              পরবর্তী
            </Button>
          ) : (
            <Button
              appearance="primary"
              style={{ flex: 1, backgroundColor: tokens.colorPaletteGreenBackground3 }}
              disabled={isNextDisabled || isLoading}
              onClick={generatePreview}
              icon={<Sparkle16Regular />}
              size="small"
            >
              ড্রাফট তৈরি করুন
            </Button>
          )}
        </div>

        {isLoading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px', marginTop: '16px' }} className="animate-slide-up">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div className="loader"></div>
                <Text size={200} weight="semibold" style={{ color: tokens.colorBrandForeground1 }}>{progressText}</Text>
              </div>
              <Button size="small" appearance="subtle" onClick={stopRun} style={{ backgroundColor: tokens.colorPaletteRedBackground3, color: tokens.colorNeutralForegroundInverted }}>
                বন্ধ করুন
              </Button>
            </div>
            
            <Card style={{ padding: '16px', borderColor: tokens.colorNeutralStroke1 }}>
              <Skeleton animation="pulse" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <SkeletonItem shape="rectangle" style={{ width: '60%', height: '24px', borderRadius: '4px' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                  <SkeletonItem shape="rectangle" style={{ width: '100%', height: '14px', borderRadius: '4px' }} />
                  <SkeletonItem shape="rectangle" style={{ width: '95%', height: '14px', borderRadius: '4px' }} />
                  <SkeletonItem shape="rectangle" style={{ width: '100%', height: '14px', borderRadius: '4px' }} />
                  <SkeletonItem shape="rectangle" style={{ width: '85%', height: '14px', borderRadius: '4px' }} />
                  <SkeletonItem shape="rectangle" style={{ width: '90%', height: '14px', borderRadius: '4px' }} />
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                  <SkeletonItem shape="rectangle" style={{ width: '100px', height: '28px', borderRadius: '4px' }} />
                  <SkeletonItem shape="rectangle" style={{ width: '80px', height: '28px', borderRadius: '4px' }} />
                </div>
              </Skeleton>
            </Card>
          </div>
        )}

        {message && (
          <div className={`message-box ${message.type}`} style={{ padding: '8px 12px', fontSize: '12px' }}>
            {message.text}
          </div>
        )}
      </div>
    );
  }

  // -----------------------
  // Screen C: Preview
  // -----------------------
  if (phase === 'preview') {
    return (
      <div className={styles.root}>
        <Card className={styles.previewCard} style={{ padding: 0 }}>
          <div className={styles.previewTitleArea}>
            <Subtitle2>প্রিভিউ তৈরি হয়েছে</Subtitle2>
            <Button
              size="small"
              icon={<Dismiss16Regular />}
              onClick={() => setPhase('wizard')}
              appearance="subtle"
            >
              তৈরি বদলে নিন
            </Button>
          </div>

          <div className={styles.previewScrollArea}>
            {draftResult?.shortSummaryBn && (
              <Badge appearance="tint" color="important" style={{ marginBottom: '8px', padding: '4px 8px' }}>
                {draftResult.shortSummaryBn}
              </Badge>
            )}

            <Textarea
              readOnly
              value={draftResult?.blocks ? renderBlocksToPlainText(draftResult.blocks) : ''}
              style={{ minHeight: '200px', maxHeight: '40vh', overflowY: 'auto', flexShrink: 1 }}
              className={styles.textarea}
            />

            {draftResult?.placeholdersBn && draftResult.placeholdersBn.length > 0 && (
              <div className={styles.hintBanner}>
                <div className={styles.infoRow} style={{ marginBottom: 6 }}>
                  <Info16Regular />
                  <Text size={100} weight="semibold" block>
                    যেসব তথ্য আপনার যোগ করা প্রয়োজন:
                  </Text>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {draftResult.placeholdersBn.map((p: string) => (
                    <Badge key={p} appearance="outline" color="warning" size="small">
                      {p}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>

        <div className={styles.actionGrid}>
          <Button
            icon={<CursorClickRegular />}
            onClick={() => handleActionWithLegalCheck(applyInsertAtCursor)}
            appearance="primary"
            size="small"
          >
            কার্সারে দিন
          </Button>

          <Button
            icon={<ArrowDown16Regular />}
            onClick={() => handleActionWithLegalCheck(applyInsertBelow)}
            appearance="outline"
            size="small"
          >
            নিচে দিন
          </Button>

          <Button
            icon={<Copy16Regular />}
            onClick={copyToClipboard}
            style={{ gridColumn: '1 / -1' }}
            size="small"
          >
            কপি করুন
          </Button>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div className={styles.infoRow} style={{ justifyContent: 'center' }}>
            <Info16Regular />
            <Text size={100} style={{ color: tokens.colorNeutralForeground4 }}>
              Word‑এ বসালে শিরোনাম/বুলেটসহ ফরম্যাটিং থাকবে।
            </Text>
          </div>
        </div>

        <Divider />

        <Button onClick={reset} appearance="subtle" size="small">
          নতুন করে শুরু করুন
        </Button>

        {message && (
          <div
            className={`message-box ${message.type}`}
            style={{ padding: '8px 12px', fontSize: '12px', marginTop: '4px' }}
          >
            {message.text}
          </div>
        )}

        <Dialog
          open={isLegalConfirmOpen}
          onOpenChange={(_e, data) => {
            setIsLegalConfirmOpen(data.open);
            if (!data.open) setPendingLegalAction(null); // ✅ clear stale pending action
          }}
        >
          <DialogSurface>
            <DialogBody>
              <DialogTitle>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Warning16Regular />
                  আইনি খসড়া সতর্কতা
                </span>
              </DialogTitle>

              <DialogContent>
                এটি একটি আইনি খসড়া (draft)। ব্যবহারের আগে যাচাই করুন। আপনি কি লেখা যুক্ত করতে চান?
              </DialogContent>

              <DialogActions>
                <DialogTrigger disableButtonEnhancement>
                  <Button appearance="secondary">বাতিল</Button>
                </DialogTrigger>

                <Button
                  appearance="primary"
                  onClick={() => {
                    if (pendingLegalAction) pendingLegalAction();
                    setIsLegalConfirmOpen(false);
                    setPendingLegalAction(null);
                  }}
                >
                  চালিয়ে যান
                </Button>
              </DialogActions>
            </DialogBody>
          </DialogSurface>
        </Dialog>
      </div>
    );
  }

  return null;
};