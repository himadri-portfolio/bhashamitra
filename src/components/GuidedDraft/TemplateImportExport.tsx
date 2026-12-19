import React, { useRef, useState, useImperativeHandle, forwardRef } from 'react';
import {
    Button,
    Dialog,
    DialogSurface,
    DialogTitle,
    DialogBody,
    DialogContent,
    DialogActions,
    Text,
} from '@fluentui/react-components';
import { exportUserTemplates, importUserTemplates } from '@/features/guidedDraft/userTemplates/storage';

interface TemplateImportExportProps {
    onSuccess: () => Promise<void>;
    showMessage: (text: string, type: 'success' | 'error' | 'info') => void;
}

export interface TemplateImportExportHandle {
    handleExport: () => void;
    handleImportClick: () => void;
}

export const TemplateImportExport = forwardRef<TemplateImportExportHandle, TemplateImportExportProps>(({ onSuccess, showMessage }, ref) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [conflictQueue, setConflictQueue] = useState<{ id: string; title: string; resolve: (res: 'overwrite' | 'skip') => void }[]>([]);

    const handleExport = async () => {
        try {
            const jsonStr = await exportUserTemplates();
            const blob = new Blob([jsonStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'bhasha-mitra-templates.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showMessage('টেমপ্লেট এক্সপোর্ট করা হয়েছে ✓', 'success');
        } catch (e) {
            if (import.meta.env.DEV) console.error(e);
            showMessage('টেমপ্লেট এক্সপোর্ট করতে সমস্যা হয়েছে।', 'error');
        }
    };

    const handleImportClick = () => {
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
            fileInputRef.current.click();
        }
    };

    useImperativeHandle(ref, () => ({
        handleExport,
        handleImportClick
    }));

    const conflictResolver = (id: string, titleBn: string): Promise<'overwrite' | 'skip'> => {
        return new Promise((resolve) => {
            setConflictQueue((prev) => [...prev, { id, title: titleBn, resolve }]);
        });
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const text = await file.text();

            // This might pause to wait for conflict resolution via the conflictQueue
            const result = await importUserTemplates(text, conflictResolver);

            await onSuccess(); // refresh templates

            showMessage(
                `ইমপোর্ট সম্পন্ন: ${result.imported}, ওভাররাইট: ${result.overwritten}, স্কিপ: ${result.skipped}, ভুল: ${result.invalid}`,
                'success'
            );
        } catch (error: any) {
            if (import.meta.env.DEV) console.error(error);
            showMessage(error.message || 'ফাইল ইমপোর্ট করতে সমস্যা হয়েছে।', 'error');
        }
    };

    const handleResolve = (res: 'overwrite' | 'skip') => {
        if (conflictQueue.length > 0) {
            const [current, ...rest] = conflictQueue;
            current.resolve(res);
            setConflictQueue(rest);
        }
    };

    const currentConflict = conflictQueue[0];

    return (
        <>
            <input
                type="file"
                accept=".json"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileChange}
            />

            {/* Conflict Dialog */}
            <Dialog open={!!currentConflict}>
                <DialogSurface>
                    <DialogBody>
                        <DialogTitle>টেমপ্লেট কনফ্লিক্ট</DialogTitle>
                        <DialogContent>
                            <div style={{ padding: '10px 0' }}>
                                <Text>এই আইডি আগে থেকেই আছে। আপনি কী করতে চান?</Text>
                                <br /><br />
                                <Text weight="semibold">আইডি:</Text> {currentConflict?.id} <br />
                                <Text weight="semibold">শিরোনাম:</Text> {currentConflict?.title}
                            </div>
                        </DialogContent>
                        <DialogActions>
                            <Button appearance="secondary" onClick={() => handleResolve('skip')}>
                                স্কিপ
                            </Button>
                            <Button appearance="primary" onClick={() => handleResolve('overwrite')}>
                                ওভাররাইট
                            </Button>
                        </DialogActions>
                    </DialogBody>
                </DialogSurface>
            </Dialog>
        </>
    );
});
