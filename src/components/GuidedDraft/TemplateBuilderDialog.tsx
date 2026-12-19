// src/components/GuidedDraft/TemplateBuilderDialog.tsx
import React, { useState } from 'react';
import {
    Dialog,
    DialogSurface,
    DialogTitle,
    DialogContent,
    DialogBody,
    DialogActions,
    Button,
    Field,
    Input,
    Textarea,
    Select,
    Switch,
    Text,
    tokens,
    Divider
} from '@fluentui/react-components';
import { AddRegular, DeleteRegular, SaveRegular, DismissRegular } from '@fluentui/react-icons';
import { DraftTemplate, Question, InputType } from '@/features/guidedDraft/templates/base';
import { addUserTemplate } from '@/features/guidedDraft/userTemplates/storage';

interface TemplateBuilderDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSaveSuccess?: () => void;
}

export const TemplateBuilderDialog: React.FC<TemplateBuilderDialogProps> = ({ isOpen, onOpenChange, onSaveSuccess }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [outputFormat, setOutputFormat] = useState<DraftTemplate['outputFormat']>('letter');
    const [questions, setQuestions] = useState<Question[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);

    const addQuestion = () => {
        const newQ: Question = {
            key: `q_${Date.now()}`,
            labelBn: '',
            inputType: 'text',
            required: true
        };
        setQuestions([...questions, newQ]);
    };

    const removeQuestion = (index: number) => {
        setQuestions(questions.filter((_, i) => i !== index));
    };

    const updateQuestion = (index: number, updates: Partial<Question>) => {
        const newQs = [...questions];
        newQs[index] = { ...newQs[index], ...updates };
        setQuestions(newQs);
    };

    const validate = (): string[] => {
        const errs: string[] = [];
        if (!title.trim()) errs.push('টেমপ্লেট শিরোনাম আবশ্যক');
        if (questions.length === 0) errs.push('অন্তত একটি প্রশ্ন যোগ করুন');

        const keys = new Set<string>();
        questions.forEach((q, i) => {
            const pos = `প্রশ্ন ${i + 1}: `;
            if (!q.labelBn.trim()) errs.push(`${pos}লেবেল দিতে হবে`);
            if (!q.key.trim()) errs.push(`${pos}কি (Key) আবশ্যক`);
            if (keys.has(q.key)) errs.push(`${pos}একই কি (Key) একাধিকবার ব্যবহার করা হয়েছে (${q.key})`);
            keys.add(q.key);

            if (q.inputType === 'select') {
                if (!q.optionsBn || q.optionsBn.length < 2) {
                    errs.push(`${pos}সিলেক্ট টাইপের জন্য অন্তত ২টি অপশন দিতে হবে`);
                }
            }

            if (q.showIf) {
                const targetExists = questions.some(target => target.key === q.showIf?.key);
                if (!targetExists) {
                    errs.push(`${pos}নির্ভরশীল প্রশ্নের কি (showIf key) খুঁজে পাওয়া যায়নি`);
                }
            }
        });

        return errs;
    };

    const handleSave = async () => {
        const validationErrors = validate();
        if (validationErrors.length > 0) {
            setErrors(validationErrors);
            return;
        }

        setErrors([]);
        setIsSaving(true);
        try {
            const newTemplate: DraftTemplate = {
                id: `user-${Date.now()}`,
                titleBn: title,
                categoryBn: 'আমার টেমপ্লেট',
                descriptionBn: description,
                defaultDocType: 'generic',
                outputFormat: outputFormat,
                questions: questions
            };
            await addUserTemplate(newTemplate);
            onOpenChange(false);
            if (onSaveSuccess) onSaveSuccess();
            // Reset
            setTitle('');
            setDescription('');
            setOutputFormat('letter');
            setQuestions([]);
        } catch (error) {
            console.error('Failed to save template:', error);
            setErrors(['সেভ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।']);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(_, data) => onOpenChange(data.open)}>
            <DialogSurface style={{ maxWidth: '500px', width: '90vw' }}>
                <DialogBody>
                    <DialogTitle>নতুন টেমপ্লেট তৈরি করুন</DialogTitle>
                    <DialogContent style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '10px' }}>
                        {errors.length > 0 && (
                            <div style={{
                                background: tokens.colorPaletteRedBackground1,
                                padding: '10px',
                                borderRadius: '4px',
                                borderLeft: `4px solid ${tokens.colorPaletteRedBorder1}`
                            }}>
                                <span style={{ fontWeight: 'bold', color: tokens.colorPaletteRedForeground1, fontSize: '12px' }}>⚠️ ভুলগুলো ঠিক করুন:</span>
                                <ul style={{ margin: '4px 0 0 20px', padding: 0, fontSize: '11px' }}>
                                    {errors.map((err, i) => <li key={i}>{err}</li>)}
                                </ul>
                            </div>
                        )}

                        <Field label="টেমপ্লেট শিরোনাম" required>
                            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="উদা: ব্যক্তিগত নোট / বিশেষ আবেদন" />
                        </Field>

                        <Field label="বিবরণ (ঐচ্ছিক)">
                            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="এই টেমপ্লেটটি কী কাজে লাগবে..." />
                        </Field>

                        <Field label="আউটপুট ফরম্যাট" required>
                            <Select value={outputFormat} onChange={(e) => setOutputFormat(e.target.value as DraftTemplate['outputFormat'])}>
                                <option value="letter">চিঠি/আবেদনপত্র (Letter)</option>
                                <option value="email">ইমেইল (Email)</option>
                                <option value="notice">নোটিশ (Notice)</option>
                                <option value="post">সোশ্যাল পোস্ট (Post)</option>
                                <option value="proposal">প্রস্তাবনা (Proposal)</option>
                                <option value="report">রিপোর্ট (Report)</option>
                                <option value="policy">নীতি/পলিসি (Policy)</option>
                            </Select>
                        </Field>

                        <Divider>প্রশ্নমালা (Questions)</Divider>

                        {questions.map((q, index) => (
                            <div key={index} style={{
                                background: tokens.colorNeutralBackground2,
                                padding: '12px',
                                borderRadius: '6px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                                border: `1px solid ${tokens.colorNeutralStroke2}`
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '12px', fontWeight: 'bold' }}>প্রশ্ন {index + 1}</span>
                                    <Button
                                        size="small"
                                        appearance="subtle"
                                        icon={<DeleteRegular />}
                                        onClick={() => removeQuestion(index)}
                                        aria-label="প্রশ্নটি মুছুন"
                                    />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                    <Field label="ইউনিক আইডি (Key)" required>
                                        <Input
                                            value={q.key}
                                            onChange={(e) => updateQuestion(index, { key: e.target.value })}
                                            placeholder="উদা: userName"
                                        />
                                    </Field>
                                    <Field label="ইনপুট টাইপ" required>
                                        <Select
                                            value={q.inputType}
                                            onChange={(e) => updateQuestion(index, { inputType: e.target.value as InputType })}
                                        >
                                            <option value="text">ছোট টেক্সট (Text)</option>
                                            <option value="textarea">বড় টেক্সট (Textarea)</option>
                                            <option value="date">তারিখ (Date)</option>
                                            <option value="number">সংখ্যা (Number)</option>
                                            <option value="select">ড্রপডাউন (Select)</option>
                                        </Select>
                                    </Field>
                                </div>

                                <Field label="প্রশ্নের লেবেল (Bangla)" required>
                                    <Input
                                        value={q.labelBn}
                                        onChange={(e) => updateQuestion(index, { labelBn: e.target.value })}
                                        placeholder="উদা: আপনার পূর্ণ নাম / ছুটির কারণ"
                                    />
                                </Field>

                                {q.inputType === 'select' && (
                                    <Field label="অপশনসমূহ (কমা দিয়ে আলাদা করুন)" required>
                                        <Input
                                            value={q.optionsBn?.join(', ') || ''}
                                            onChange={(e) => updateQuestion(index, { optionsBn: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                                            placeholder="উদা: অপশন ১, অপশন ২, অপশন ৩"
                                        />
                                    </Field>
                                )}

                                <div style={{ background: tokens.colorNeutralBackground3, padding: '8px', borderRadius: '4px', fontSize: '11px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                        <Text weight="semibold" size={100}>অ্যাডভান্সড সেটিংস</Text>
                                        <Switch
                                            label="আবশ্যক"
                                            checked={q.required}
                                            onChange={(e) => updateQuestion(index, { required: e.target.checked })}
                                        />
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <Input
                                            size="small"
                                            placeholder="Show If Key (ঐচ্ছিক)"
                                            value={q.showIf?.key || ''}
                                            onChange={(e) => updateQuestion(index, { showIf: e.target.value ? { key: e.target.value, equals: q.showIf?.equals || '' } : undefined })}
                                            style={{ flex: 1 }}
                                        />
                                        <Input
                                            size="small"
                                            placeholder="Equals Value"
                                            value={String(q.showIf?.equals || '')}
                                            onChange={(e) => updateQuestion(index, { showIf: q.showIf?.key ? { key: q.showIf.key, equals: e.target.value } : undefined })}
                                            style={{ flex: 1 }}
                                            disabled={!q.showIf?.key}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}

                        <Button icon={<AddRegular />} onClick={addQuestion} style={{ alignSelf: 'center' }}>
                            প্রশ্ন যোগ করুন
                        </Button>
                    </DialogContent>
                    <DialogActions>
                        <Button appearance="secondary" icon={<DismissRegular />} onClick={() => onOpenChange(false)}>বন্ধ করুন</Button>
                        <Button
                            appearance="primary"
                            icon={<SaveRegular />}
                            onClick={handleSave}
                            disabled={isSaving || !title || questions.length === 0}
                        >
                            {isSaving ? 'সংরক্ষণ হচ্ছে...' : 'টেমপ্লেট সেভ করুন'}
                        </Button>
                    </DialogActions>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    );
};
