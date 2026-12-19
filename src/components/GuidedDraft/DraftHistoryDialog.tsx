import React, { useEffect, useState } from 'react';
import {
    Button,
    Dialog,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    DialogTrigger,
    Subtitle2,
    Text,
    makeStyles,
    shorthands,
    tokens,
    Badge,
} from '@fluentui/react-components';
import { Dismiss16Regular, History16Regular, Delete16Regular } from '@fluentui/react-icons';
import { DraftHistoryItem, getDraftHistory, deleteDraftHistoryItem } from '@/features/guidedDraft/draftHistory/storage';
import { renderBlocksToPlainText } from '@/features/guidedDraft/renderHtml';
import { insertHtmlAtCursor, insertHtmlBelowSelection } from '@/utils/word';
import { renderBlocksToHtml } from '@/features/guidedDraft/renderHtml';

const useStyles = makeStyles({
    listContainer: {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        marginTop: '8px',
    },
    historyCard: {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        ...shorthands.padding('12px'),
        ...shorthands.borderRadius('8px'),
        ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke1),
        backgroundColor: tokens.colorNeutralBackground1,
    },
    headerRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    actionRow: {
        display: 'flex',
        gap: '8px',
        flexWrap: 'wrap',
        marginTop: '4px',
    },
});

interface DraftHistoryDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onLoadDraft: (item: DraftHistoryItem) => void;
    onShowMessage: (text: string, type: 'success' | 'error' | 'info') => void;
    onRequestLegalConfirm: (action: () => void) => void;
}

export const DraftHistoryDialog: React.FC<DraftHistoryDialogProps> = (props) => {
    const { isOpen, onOpenChange, onLoadDraft, onShowMessage, onRequestLegalConfirm } = props;
    const styles = useStyles();

    const [historyItems, setHistoryItems] = useState<DraftHistoryItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            loadHistory();
        }
    }, [isOpen]);

    const loadHistory = async () => {
        setIsLoading(true);
        const items = await getDraftHistory();
        setHistoryItems(items);
        setIsLoading(false);
    };

    const handleDelete = async (id: string) => {
        await deleteDraftHistoryItem(id);
        await loadHistory();
    };

    const handleCopy = async (item: DraftHistoryItem) => {
        try {
            const text = renderBlocksToPlainText(item.result.blocks);
            await navigator.clipboard.writeText(text);
            onShowMessage('কপি করা হয়েছে ✓', 'success');
        } catch {
            onShowMessage('কপি করা যায়নি', 'error');
        }
    };

    const checkIsLegal = (item: DraftHistoryItem) => {
        return item.categoryBn === 'আইনি/লিগ্যাল' ||
            (item.categoryBn ?? '').includes('আইনি') ||
            (item.templateId ?? '').startsWith('legal-');
    };

    const handleInsertAtCursor = async (item: DraftHistoryItem) => {
        const action = async () => {
            const html = renderBlocksToHtml(item.result.blocks);
            const res = await insertHtmlAtCursor(html);
            if (res.success) {
                onShowMessage('কার্সারে যুক্ত করা হয়েছে ✓', 'success');
            } else {
                onShowMessage(res.message || 'লেখা যুক্ত করা যায়নি।', 'error');
            }
        };

        if (checkIsLegal(item)) {
            onRequestLegalConfirm(action);
            onOpenChange(false); // Close history dialog
        } else {
            await action();
            onOpenChange(false); // Close history dialog
        }
    };

    const handleInsertBelow = async (item: DraftHistoryItem) => {
        const action = async () => {
            const html = renderBlocksToHtml(item.result.blocks);
            const res = await insertHtmlBelowSelection(html);
            if (res.success) {
                onShowMessage('নিচে যুক্ত করা হয়েছে ✓', 'success');
            } else {
                onShowMessage(res.message || 'লেখা যুক্ত করা যায়নি।', 'error');
            }
        };

        if (checkIsLegal(item)) {
            onRequestLegalConfirm(action);
            onOpenChange(false); // Close history dialog
        } else {
            await action();
            onOpenChange(false); // Close history dialog
        }
    };


    return (
        <Dialog open={isOpen} onOpenChange={(_e, data) => onOpenChange(data.open)}>
            <DialogSurface>
                <DialogBody>
                    <DialogTitle
                        action={
                            <DialogTrigger action="close">
                                <Button appearance="subtle" aria-label="বন্ধ করুন" icon={<Dismiss16Regular />} />
                            </DialogTrigger>
                        }
                    >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <History16Regular /> আগের ড্রাফট (শেষ ৫টি)
                        </span>
                    </DialogTitle>
                    <DialogContent>
                        {isLoading ? (
                            <Text>লোড হচ্ছে...</Text>
                        ) : historyItems.length === 0 ? (
                            <div style={{ padding: '20px 0', textAlign: 'center' }}>
                                <Text>কোনো ড্রাফট ইতিহাস পাওয়া যায়নি।</Text>
                            </div>
                        ) : (
                            <div className={styles.listContainer}>
                                {historyItems.map((item) => {
                                    const date = new Date(item.createdAt);
                                    const displayDate = date.toLocaleDateString('bn-BD', {
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    });
                                    return (
                                        <div key={item.id} className={styles.historyCard}>
                                            <div className={styles.headerRow}>
                                                <Subtitle2>{item.templateTitleBn}</Subtitle2>
                                                <Button
                                                    appearance="subtle"
                                                    icon={<Delete16Regular />}
                                                    onClick={() => handleDelete(item.id)}
                                                    size="small"
                                                    aria-label="মুছুন"
                                                />
                                            </div>
                                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                                <Badge size="small" appearance="outline">{item.categoryBn}</Badge>
                                                <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
                                                    {displayDate}
                                                </Text>
                                            </div>
                                            <div className={styles.actionRow}>
                                                <Button
                                                    size="small"
                                                    appearance="primary"
                                                    onClick={() => {
                                                        onLoadDraft(item);
                                                        onOpenChange(false);
                                                    }}
                                                >
                                                    দেখুন
                                                </Button>
                                                <Button size="small" onClick={() => handleCopy(item)}>কপি করুন</Button>
                                                <Button size="small" onClick={() => handleInsertAtCursor(item)}>কার্সারে দিন</Button>
                                                <Button size="small" appearance="outline" onClick={() => handleInsertBelow(item)}>নিচে দিন</Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </DialogContent>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    );
};
