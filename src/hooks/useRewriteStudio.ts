// src/hooks/useRewriteStudio.ts
import { useState, useRef, useCallback } from 'react';
import { DocType } from '@/prompts/core';
import { generateRewritePreview } from '@/features/rewrite/rewriteService';
import { RewriteOptions } from '@/features/rewrite/rewritePrompt';
import { getSelectionText, replaceSelectionText, insertBelowSelection } from '@/utils/word';

export const useRewriteStudio = (apiKey: string, selectedModel: string) => {
    const [isRunning, setIsRunning] = useState(false);
    const [progressText, setProgressText] = useState('');
    const [rewrittenText, setRewrittenText] = useState<string>('');
    const [notes, setNotes] = useState<string[]>([]);
    const [warnings, setWarnings] = useState<string[]>([]);
    const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' | 'info' } | null>(null);

    // Confirmation Logic
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [confirmWords, setConfirmWords] = useState(0);
    const [pendingText, setPendingText] = useState('');

    // Controls
    const [docType, setDocType] = useState<DocType>('generic');
    const [tone, setTone] = useState<string>('');
    const [style, setStyle] = useState<'none' | 'sadhu' | 'cholito'>('none');
    const [intensity, setIntensity] = useState<'low' | 'medium' | 'high'>('medium');
    const [preserveMeaning, setPreserveMeaning] = useState(true);
    const [preserveEntities, setPreserveEntities] = useState(true);

    const runIdRef = useRef(0);
    const messageTimeoutRef = useRef<any>(null);

    const showMessage = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
        if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
        setMessage({ text, type });
        messageTimeoutRef.current = setTimeout(() => setMessage(null), 4000);
    }, []);

    const executeRewrite = useCallback(async (text: string) => {
        const currentRunId = ++runIdRef.current;
        setIsRunning(true);
        setMessage(null);
        setRewrittenText('');
        setNotes([]);
        setWarnings([]);

        try {
            setProgressText('রিরাইট করা হচ্ছে...');

            const options: RewriteOptions = {
                docType,
                tone,
                style,
                intensity,
                preserveMeaning,
                preserveEntities
            };

            const result = await generateRewritePreview(text, options, apiKey, selectedModel);

            if (currentRunId !== runIdRef.current) return;

            if (result) {
                setRewrittenText(result.rewrittenText);
                setNotes(result.notesBn || []);
                setWarnings(result.warningsBn || []);
                // showMessage('প্রিভিউ তৈরি হয়েছে ✓', 'success'); // Optional, preview is self-evident
            } else {
                showMessage('এআই থেকে কোনো উত্তর পাওয়া যায়নি।', 'error');
            }
        } catch (err: any) {
            console.error('Rewrite generation error:', err);
            showMessage(err?.message || 'ত্রুটি হয়েছে।', 'error');
        } finally {
            if (currentRunId === runIdRef.current) {
                setIsRunning(false);
                setProgressText('');
            }
        }
    }, [docType, tone, style, intensity, preserveMeaning, preserveEntities, apiKey, selectedModel, showMessage]);

    const generatePreview = useCallback(async () => {
        if (!apiKey) {
            showMessage('প্রথমে সেটিংস থেকে API Key দিন।', 'error');
            return;
        }
        if (!selectedModel) {
            showMessage('মডেল নির্বাচন করুন।', 'error');
            return;
        }

        try {
            setProgressText('সিলেকশন চেক করা হচ্ছে...');
            const text = await getSelectionText();

            if (!text || text.trim().length === 0) {
                showMessage('রিরাইট করতে টেক্সট সিলেক্ট করুন।', 'error');
                setProgressText('');
                return;
            }

            const words = text.trim().split(/\s+/).length;
            if (words > 400) {
                setConfirmWords(words);
                setPendingText(text);
                setShowConfirmDialog(true);
                setProgressText('');
                return;
            }

            await executeRewrite(text);
        } catch (err: any) {
            console.error('Rewrite check error:', err);
            showMessage(err?.message || 'সিলেকশন নিতে সমস্যা হয়েছে।', 'error');
            setProgressText('');
        }
    }, [apiKey, selectedModel, showMessage, executeRewrite]);

    const stopRun = useCallback(() => {
        runIdRef.current++;
        setIsRunning(false);
        setProgressText('');
        if (import.meta.env.DEV) console.log('Rewrite stopped by user');
        showMessage('রিরাইট থামিয়ে দেওয়া হয়েছে।', 'info');
    }, [showMessage]);

    const applyReplace = useCallback(async () => {
        if (!rewrittenText) {
            showMessage('প্রথমে প্রিভিউ তৈরি করুন।', 'info');
            return;
        }
        const res = await replaceSelectionText(rewrittenText);
        if (res.success) {
            showMessage('সিলেকশন বদলানো হয়েছে ✓', 'success');
        } else {
            showMessage(res.message || 'Error applying changes', 'error');
        }
    }, [rewrittenText, showMessage]);

    const applyInsertBelow = useCallback(async () => {
        if (!rewrittenText) {
            showMessage('প্রথমে প্রিভিউ তৈরি করুন।', 'info');
            return;
        }
        const res = await insertBelowSelection(rewrittenText);
        if (res.success) {
            showMessage('নিচে যুক্ত করা হয়েছে ✓', 'success');
        } else {
            showMessage(res.message || 'Error applying changes', 'error');
        }
    }, [rewrittenText, showMessage]);

    const copyToClipboard = useCallback(async () => {
        if (!rewrittenText) {
            showMessage('প্রথমে প্রিভিউ তৈরি করুন।', 'info');
            return;
        }
        try {
            await navigator.clipboard.writeText(rewrittenText);
            showMessage('কপি করা হয়েছে ✓', 'success');
        } catch (err) {
            showMessage('কপি করা যায়নি।', 'error');
        }
    }, [rewrittenText, showMessage]);

    const onConfirmProceed = useCallback(() => {
        setShowConfirmDialog(false);
        if (pendingText) {
            executeRewrite(pendingText);
        }
    }, [pendingText, executeRewrite]);

    return {
        isRunning,
        progressText,
        message,
        rewrittenText,
        notes,
        warnings,

        // Confirmation Dialog
        showConfirmDialog,
        setShowConfirmDialog,
        confirmWords,
        onConfirmProceed,

        // State
        docType, setDocType,
        tone, setTone,
        style, setStyle,
        intensity, setIntensity,
        preserveMeaning, setPreserveMeaning,
        preserveEntities, setPreserveEntities,

        // Methods
        generatePreview,
        stopRun,
        applyReplace,
        applyInsertBelow,
        copyToClipboard
    };
};
