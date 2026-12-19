import React from 'react';
import type { CheckId } from '../checks/types';
import { moduleRegistry } from '../checks/registry';
import {
    Card,
    CardHeader,
    Button,
    Checkbox,
    Text,
    makeStyles,
    shorthands,
    tokens,
    Subtitle2,
    Select,
    Badge
} from '@fluentui/react-components';
import { FlashRegular, ListRegular, ChevronDown16Regular, ChevronUp16Regular } from '@fluentui/react-icons';
import type { DocType } from '../prompts/core';
import { DOC_TYPE_CONFIG, getDocTypeLabel } from '../prompts/core';
import { TONE_OPTIONS } from '../prompts/tone';
import { STYLE_OPTIONS } from '../prompts/style';
import { useSettingsContext } from '../contexts/SettingsContext';

const useStyles = makeStyles({
    card: {
        ...shorthands.margin('0', '0', '16px', '0'),
        backgroundColor: tokens.colorNeutralBackground2,
    },
    header: {
        ...shorthands.padding('12px', '16px'),
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '8px',
        ...shorthands.padding('0', '16px', '12px', '16px'),
    },
    actions: {
        display: 'flex',
        gap: '8px',
        ...shorthands.padding('12px', '16px', '12px', '16px'),
        borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    },
    selectorsGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '12px',
        ...shorthands.padding('0', '16px', '12px', '16px'),
    },
    selectorGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },
    labelRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    label: {
        fontSize: '12px',
        fontWeight: 'bold',
        color: tokens.colorNeutralForeground1,
    },
    stickyAction: {
        position: 'sticky',
        top: 0,
        zIndex: 5,
        backgroundColor: tokens.colorNeutralBackground2,
        ...shorthands.padding('8px', '0'),
        borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    },
    mainAction: {
        display: 'flex',
        ...shorthands.padding('0', '16px', '4px', '16px'),
    },
    footer: {
        textAlign: 'center',
        color: tokens.colorNeutralForeground3,
        fontSize: '11px',
        ...shorthands.padding('4px', '16px', '8px', '16px'),
    },
    warning: {
        ...shorthands.margin('0', '16px', '12px', '16px'),
        backgroundColor: tokens.colorPaletteRedBackground1,
        color: tokens.colorPaletteRedForeground1,
        ...shorthands.border('1px', 'solid', tokens.colorPaletteRedBorder1),
        ...shorthands.padding('8px'),
        ...shorthands.borderRadius('4px'),
        fontSize: '11px',
    },
    stopBtn: {
        backgroundColor: tokens.colorPaletteRedBackground3,
        color: tokens.colorNeutralForegroundInverted, // Fixed token
        ':hover': {
            backgroundColor: tokens.colorPaletteRedBackground3,
        }
    },
    expandBtn: {
        minWidth: 'auto',
        ...shorthands.padding('0', '12px'),
    }
});

interface CheckPanelProps {
    wordCount: number;
    source: 'selection' | 'body';
    
    // Selectors
    selectedTone: string;
    setSelectedTone: (val: string) => void;
    selectedStyle: 'none' | 'sadhu' | 'cholito';
    setSelectedStyle: (val: any) => void;
    
    // Auth
    isPro: boolean;
    onRequirePro: () => void;
}

const CheckPanel: React.FC<CheckPanelProps> = ({
    wordCount,
    source,
    selectedTone,
    setSelectedTone,
    selectedStyle,
    setSelectedStyle,
    isPro,
    onRequirePro
}) => {
    const styles = useStyles();
    const [isExpanded, setIsExpanded] = React.useState(false);
    const { enabledMainModules, setEnabledMainModules, docType, setDocType } = useSettingsContext();

    const toggleModule = (id: CheckId) => {
        if (id === 'content' && !isPro && !enabledMainModules[id]) {
            onRequirePro();
            return;
        }
        setEnabledMainModules({
            ...enabledMainModules,
            [id]: !enabledMainModules[id]
        });
    };

    const presetFast = () => {
        const newModules = { ...enabledMainModules };
        moduleRegistry.forEach(m => {
            if (m.id === 'spelling' || m.id === 'punctuation') newModules[m.id as CheckId] = true;
            else newModules[m.id as CheckId] = false;
        });
        newModules.content = false;
        setEnabledMainModules(newModules);
    };

    const presetDetailed = () => {
        const newModules = { ...enabledMainModules };
        moduleRegistry.forEach(m => {
            newModules[m.id as CheckId] = true;
        });
        newModules.content = isPro;
        setEnabledMainModules(newModules);
    };

    const isLargeDoc = source === 'body' && wordCount > 800;

    return (
        <Card className={styles.card}>
            <CardHeader
                header={
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Subtitle2>চেক প্যানেল</Subtitle2>
                        <Button
                            size="small"
                            appearance="subtle"
                            icon={isExpanded ? <ChevronUp16Regular /> : <ChevronDown16Regular />}
                            onClick={() => setIsExpanded(!isExpanded)}
                            className={styles.expandBtn}
                        >
                            {isExpanded ? 'লুকান' : 'অপশন'}
                        </Button>
                    </div>
                }
                action={
                    <Text size={100} font="numeric">
                        শব্দ: {wordCount} ({source === 'selection' ? 'সিলেকশন' : 'সম্পূর্ণ'})
                    </Text>
                }
                className={styles.header}
            />

            {isExpanded && (
                <>
                    <div className={styles.grid}>
                        {moduleRegistry.map(m => (
                            <Checkbox
                                key={m.id}
                                label={m.labelBn}
                                checked={!!enabledMainModules[m.id as CheckId]}
                                onChange={() => toggleModule(m.id as CheckId)}
                                size="medium"
                            />
                        ))}
                        <Checkbox
                            label={isPro ? 'কনটেন্ট বিশ্লেষণ' : 'কনটেন্ট বিশ্লেষণ (PRO)'}
                            checked={!!enabledMainModules.content}
                            onChange={() => toggleModule('content')}
                            size="medium"
                            style={{ gridColumn: '1 / -1' }}
                        />
                    </div>

                    <div className={styles.selectorsGrid}>
                        {/* DocType */}
                        <div className={styles.selectorGroup}>
                            <div className={styles.labelRow}>
                                <span className={styles.label}>ডকুমেন্ট টাইপ</span>
                            </div>
                            <Select 
                                size="small" 
                                value={docType}
                                onChange={(_, data) => setDocType(data.value as DocType)}
                            >
                                {Object.keys(DOC_TYPE_CONFIG).map((dt) => (
                                    <option key={dt} value={dt}>{getDocTypeLabel(dt as DocType)}</option>
                                ))}
                            </Select>
                        </div>
                        
                        {/* Tone */}
                        <div className={styles.selectorGroup}>
                            <div className={styles.labelRow}>
                                <span className={styles.label}>টোন রূপান্তর</span>
                                {!isPro && <Badge size="tiny" appearance="outline" color="brand">PRO</Badge>}
                            </div>
                            <Select 
                                size="small" 
                                value={selectedTone}
                                onChange={(_, data) => {
                                    if(!isPro) {
                                        onRequirePro();
                                        return;
                                    }
                                    setSelectedTone(data.value);
                                }}
                            >
                                <option value="">টোন পরিবর্তন করবেন না</option>
                                {TONE_OPTIONS.map((opt) => (
                                    <option key={opt.id} value={opt.id}>{opt.title}</option>
                                ))}
                            </Select>
                        </div>

                        {/* Style */}
                        <div className={styles.selectorGroup}>
                            <div className={styles.labelRow}>
                                <span className={styles.label}>ভাষারীতি</span>
                                {!isPro && <Badge size="tiny" appearance="outline" color="brand">PRO</Badge>}
                            </div>
                            <Select 
                                size="small" 
                                value={selectedStyle}
                                onChange={(_, data) => {
                                    if(!isPro && data.value !== 'none') {
                                        onRequirePro();
                                        return;
                                    }
                                    setSelectedStyle(data.value as any);
                                }}
                            >
                                {STYLE_OPTIONS.map((opt) => (
                                    <option key={opt.id} value={opt.id}>{opt.title}</option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className={styles.actions}>
                        <Button
                            icon={<FlashRegular />}
                            onClick={presetFast}
                            size="small"
                        >
                            দ্রুত (Fast)
                        </Button>
                        <Button
                            icon={<ListRegular />}
                            onClick={presetDetailed}
                            size="small"
                        >
                            বিস্তারিত (Detailed)
                        </Button>
                    </div>
                </>
            )}

            {isLargeDoc && isExpanded && (
                <div className={styles.warning}>
                    ⚠️ বড় লেখা হওয়ার কারণে 'দ্রুত' প্রিসেট ব্যবহার করার পরামর্শ দেওয়া হচ্ছে।
                </div>
            )}
        </Card>
    );
};

export default CheckPanel;
