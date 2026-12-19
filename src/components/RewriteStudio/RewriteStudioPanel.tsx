// src/components/RewriteStudio/RewriteStudioPanel.tsx
import React from 'react';
import { DocType, DOC_TYPE_CONFIG } from '@/prompts/core';
import { TONE_OPTIONS } from '@/prompts/tone';
import {
    Dropdown,
    Option,
    Checkbox,
    Button,
    Card,
    CardHeader,
    Label,
    Text,
    makeStyles,
    shorthands,
    tokens,
    Subtitle2,
    Body1,
    Divider,
    Dialog,
    DialogTrigger,
    DialogSurface,
    DialogTitle,
    DialogBody,
    DialogActions,
    DialogContent,
    Skeleton,
    SkeletonItem
} from '@fluentui/react-components';
import { useSettingsContext } from '../../contexts/SettingsContext';
import {
    ArrowSwap16Regular,
    Add16Regular,
    Copy16Regular,
    Warning16Regular,
    Info16Regular,
    ChevronDown16Regular,
    ChevronUp16Regular
} from '@fluentui/react-icons';

const useStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
    },
    settingsCard: {
        backgroundColor: tokens.colorNeutralBackground2,
    },
    grid: {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        ...shorthands.padding('12px', '0'),
    },
    field: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },
    checkboxGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        marginTop: '8px',
    },
    expandBtn: {
        minWidth: 'auto',
        ...shorthands.padding('0', '12px'),
    },
    previewCard: {
        backgroundColor: tokens.colorNeutralBackground1,
    },
    previewText: {
        ...shorthands.padding('12px'),
        backgroundColor: tokens.colorNeutralBackground3,
        ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke1),
        ...shorthands.borderRadius(tokens.borderRadiusMedium),
        minHeight: '100px',
        lineHeight: '1.6',
        whiteSpace: 'pre-wrap',
    },
    actionGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '8px',
        marginTop: '12px',
    },
    fullWidth: {
        gridColumn: 'span 2',
    },
    errorBlock: {
        backgroundColor: tokens.colorPaletteRedBackground1,
        color: tokens.colorPaletteRedForeground1,
        ...shorthands.border('1px', 'solid', tokens.colorPaletteRedBorder1),
        ...shorthands.padding('12px'),
        ...shorthands.borderRadius(tokens.borderRadiusMedium),
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    },
    infoBlock: {
        backgroundColor: tokens.colorNeutralBackground4,
        ...shorthands.padding('12px'),
        ...shorthands.borderRadius(tokens.borderRadiusMedium),
        fontSize: '11px',
        marginTop: '12px',
    },
    messageBanner: {
        position: 'sticky',
        top: '0px',
        zIndex: 10,
        boxShadow: tokens.shadow8,
        ...shorthands.padding('10px', '12px'),
        ...shorthands.borderRadius(tokens.borderRadiusMedium),
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '12px',
    },
    successBanner: {
        backgroundColor: tokens.colorPaletteGreenBackground1,
        color: tokens.colorPaletteGreenForeground1,
        ...shorthands.border('1px', 'solid', tokens.colorPaletteGreenBorder1),
    },
    errorBanner: {
        backgroundColor: tokens.colorPaletteRedBackground1,
        color: tokens.colorPaletteRedForeground1,
        ...shorthands.border('1px', 'solid', tokens.colorPaletteRedBorder1),
    },
    infoBanner: {
        backgroundColor: tokens.colorNeutralBackground4,
        color: tokens.colorNeutralForeground1,
        ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke1),
    },
    hintText: {
        textAlign: 'center',
        ...shorthands.padding('40px', '20px'),
        color: tokens.colorNeutralForeground4,
    },
    stopBtn: {
        backgroundColor: tokens.colorPaletteRedBackground3,
        color: tokens.colorNeutralForegroundInverted,
        ':hover': {
            backgroundColor: tokens.colorPaletteRedBackground3,
            color: tokens.colorNeutralForegroundInverted,
        }
    }
});

interface RewriteStudioPanelProps {
    isRunning: boolean;
    message: { text: string; type: 'success' | 'error' | 'info' } | null;
    rewrittenText: string;
    notes: string[];
    warnings: string[];

    showConfirmDialog: boolean;
    setShowConfirmDialog: (open: boolean) => void;
    confirmWords: number;
    onConfirmProceed: () => void;

    intensity: 'low' | 'medium' | 'high';
    setIntensity: (i: 'low' | 'medium' | 'high') => void;
    preserveMeaning: boolean;
    setPreserveMeaning: (v: boolean) => void;
    preserveEntities: boolean;
    setPreserveEntities: (v: boolean) => void;

    onReplace: () => void;
    onInsertBelow: () => void;
    onCopy: () => void;
}

export const RewriteStudioPanel: React.FC<RewriteStudioPanelProps> = ({
    isRunning, message,
    rewrittenText, notes, warnings,
    showConfirmDialog, setShowConfirmDialog, confirmWords, onConfirmProceed,
    intensity, setIntensity,
    preserveMeaning, setPreserveMeaning, preserveEntities, setPreserveEntities,
    onReplace, onInsertBelow, onCopy
}) => {
    const styles = useStyles();
    const [isExpanded, setIsExpanded] = React.useState(false);
    const { 
        docType, setDocType, 
        selectedTone: tone, setSelectedTone: setTone, 
        selectedStyle: style, setSelectedStyle: setStyle 
    } = useSettingsContext();

    const renderMessage = () => {
        if (!message) return null;
        const bannerClass = message.type === 'success' ? styles.successBanner : message.type === 'error' ? styles.errorBanner : styles.infoBanner;
        return (
            <div className={`${styles.messageBanner} ${bannerClass}`}>
                {message.type === 'success' ? <Info16Regular /> : message.type === 'error' ? <Warning16Regular /> : <Info16Regular />}
                <Text size={200} weight="semibold">{message.text}</Text>
            </div>
        );
    };

    return (
        <div className={styles.root}>
            {/* Message Area */}
            {renderMessage()}

            {/* Settings Card */}
            <Card className={styles.settingsCard}>
                <CardHeader
                    header={
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: isRunning ? 0.6 : 1 }}>
                            <Subtitle2>রিরাইট সেটিংস</Subtitle2>
                            <Button
                                size="small"
                                appearance="subtle"
                                icon={isExpanded ? <ChevronUp16Regular /> : <ChevronDown16Regular />}
                                onClick={() => setIsExpanded(!isExpanded)}
                                className={styles.expandBtn}
                                disabled={isRunning}
                            >
                                {isExpanded ? 'লুকান' : 'অপশন'}
                            </Button>
                        </div>
                    }
                />

                {isExpanded && (
                    <div className={styles.grid}>
                        <div className={styles.field}>
                            <Label size="small" htmlFor="docType">ডকুমেন্ট টাইপ</Label>
                            <Dropdown
                                id="docType"
                                value={DOC_TYPE_CONFIG[docType].label}
                                selectedOptions={[docType]}
                                onOptionSelect={(_e, data) => setDocType(data.optionValue as DocType)}
                                size="small"
                                disabled={isRunning}
                            >
                                {(Object.keys(DOC_TYPE_CONFIG) as DocType[]).map((id) => (
                                    <Option key={id} value={id}>{DOC_TYPE_CONFIG[id].label}</Option>
                                ))}
                            </Dropdown>
                        </div>

                        <div className={styles.field}>
                            <Label size="small" htmlFor="tone">টোন (Tone)</Label>
                            <Dropdown
                                id="tone"
                                value={TONE_OPTIONS.find(o => o.id === tone)?.title || tone}
                                selectedOptions={[tone]}
                                onOptionSelect={(_e, data) => setTone(data.optionValue as string)}
                                size="small"
                                disabled={isRunning}
                            >
                                {TONE_OPTIONS.map(opt => (
                                    <Option key={opt.id} value={opt.id}>{opt.title}</Option>
                                ))}
                            </Dropdown>
                        </div>

                        <div className={styles.field}>
                            <Label size="small" htmlFor="style">ভাষারীতি</Label>
                            <Dropdown
                                id="style"
                                value={style === 'none' ? 'স্বয়ংক্রিয়' : style === 'sadhu' ? 'সাধু রীতি' : 'চলিত রীতি'}
                                selectedOptions={[style]}
                                onOptionSelect={(_e, data) => setStyle(data.optionValue as any)}
                                size="small"
                                disabled={isRunning}
                            >
                                <Option value="none">স্বয়ংক্রিয়</Option>
                                <Option value="cholito">চলিত রীতি</Option>
                                <Option value="sadhu">সাধু রীতি</Option>
                            </Dropdown>
                        </div>

                        <div className={styles.field}>
                            <Label size="small" htmlFor="intensity">তীব্রতা (Intensity)</Label>
                            <Dropdown
                                id="intensity"
                                value={intensity === 'low' ? 'কম (সুব্যবহার)' : intensity === 'medium' ? 'মাঝারি (পেশাদার)' : 'উচ্চ (সম্পূর্ণ পরিবর্তন)'}
                                selectedOptions={[intensity]}
                                onOptionSelect={(_e, data) => setIntensity(data.optionValue as any)}
                                size="small"
                                disabled={isRunning}
                            >
                                <Option value="low">কম (সুব্যবহার)</Option>
                                <Option value="medium">মাঝারি (পেশাদার)</Option>
                                <Option value="high">উচ্চ (সম্পূর্ণ পরিবর্তন)</Option>
                            </Dropdown>
                        </div>

                        <Divider />

                        <div className={styles.checkboxGroup}>
                            <Checkbox
                                label="অর্থ অপরিবর্তিত রাখুন"
                                checked={preserveMeaning}
                                onChange={(_e, data) => setPreserveMeaning(!!data.checked)}
                                size="medium"
                                disabled={isRunning}
                            />
                            <Checkbox
                                label="নাম/স্থান/ইংরেজি শব্দ পরিবর্তন নয়"
                                checked={preserveEntities}
                                onChange={(_e, data) => setPreserveEntities(!!data.checked)}
                                size="medium"
                                disabled={isRunning}
                            />
                        </div>
                    </div>
                )}
            </Card>



            {/* Results */}
            {isRunning && !rewrittenText && (
                <Card className={styles.previewCard} style={{ animation: 'slideUpFadeIn 0.3s ease forwards' }}>
                    <CardHeader header={<Subtitle2>রিরাইট করা হচ্ছে...</Subtitle2>} />
                    <div className={styles.previewText} style={{ padding: '16px' }}>
                        <Skeleton animation="pulse" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <SkeletonItem shape="rectangle" style={{ width: '100%', height: '14px', borderRadius: '4px' }} />
                            <SkeletonItem shape="rectangle" style={{ width: '95%', height: '14px', borderRadius: '4px' }} />
                            <SkeletonItem shape="rectangle" style={{ width: '80%', height: '14px', borderRadius: '4px' }} />
                            <SkeletonItem shape="rectangle" style={{ width: '60%', height: '14px', borderRadius: '4px' }} />
                        </Skeleton>
                    </div>
                </Card>
            )}

            {rewrittenText && (
                <Card className={styles.previewCard} style={{ animation: 'slideUpFadeIn 0.3s ease forwards' }}>
                    <CardHeader header={<Subtitle2>রিরাইট করা টেক্সট</Subtitle2>} />

                    <div className={styles.previewText}>
                        <Body1>{rewrittenText}</Body1>
                    </div>

                    {(notes.length > 0 || warnings.length > 0) && (
                        <div className={styles.infoBlock}>
                            {warnings.slice(0, 3).map((w, i) => (
                                <Text key={i} block style={{ color: tokens.colorPaletteRedForeground1, marginBottom: '4px', fontWeight: 'bold' }}>
                                    ⚠️ {w}
                                </Text>
                            ))}
                            <ul style={{ margin: 0, paddingLeft: '16px' }}>
                                {notes.slice(0, 3).map((n, i) => (
                                    <li key={i}><Text size={100}>{n}</Text></li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className={styles.actionGrid}>
                        <Button
                            appearance="primary"
                            icon={<ArrowSwap16Regular />}
                            onClick={onReplace}
                            size="small"
                        >
                            সিলেকশন বদলান
                        </Button>
                        <Button
                            appearance="secondary"
                            icon={<Add16Regular />}
                            onClick={onInsertBelow}
                            size="small"
                        >
                            নিচে যুক্ত করুন
                        </Button>
                        <Button
                            appearance="subtle"
                            icon={<Copy16Regular />}
                            onClick={onCopy}
                            className={styles.fullWidth}
                            size="small"
                        >
                            কপি করুন
                        </Button>
                    </div>
                </Card>
            )}

            {!rewrittenText && !isRunning && (
                <div className={styles.hintText}>
                    <Info16Regular style={{ fontSize: '24px', marginBottom: '8px', opacity: 0.5 }} />
                    <Body1 block>টেক্সট সিলেক্ট করে রিরাইট প্রিভিউ তৈরি করুন।</Body1>
                </div>
            )}

            {/* Confirmation Dialog */}
            <Dialog open={showConfirmDialog} onOpenChange={(_e, data) => setShowConfirmDialog(data.open)}>
                <DialogSurface>
                    <DialogBody>
                        <DialogTitle>বড় টেক্সট রিরাইট</DialogTitle>
                        <DialogContent>
                            <Text>আপনি {confirmWords} শব্দ নির্বাচন করেছেন। রিরাইট করতে সময় বা খরচ বেশি হতে পারে। আপনি কি চালিয়ে যেতে চান?</Text>
                        </DialogContent>
                        <DialogActions>
                            <DialogTrigger disableButtonEnhancement>
                                <Button appearance="secondary">বাতিল</Button>
                            </DialogTrigger>
                            <Button appearance="primary" onClick={onConfirmProceed}>চালিয়ে যান</Button>
                        </DialogActions>
                    </DialogBody>
                </DialogSurface>
            </Dialog>
        </div>
    );
};
