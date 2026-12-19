// src/components/GuidedDraft/ProfileDialog.tsx
import React, { useState, useEffect, useMemo } from 'react';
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
    Select,
    tokens
} from '@fluentui/react-components';
import { SaveRegular, DismissRegular, AddRegular, EditRegular, DeleteRegular } from '@fluentui/react-icons';
import { UserProfile, DEFAULT_PROFILE } from '@/features/guidedDraft/profile/types';
import { loadProfiles, saveProfiles, getActiveProfileId, setActiveProfileId } from '@/features/guidedDraft/profile/storage';

interface ProfileDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSaveSuccess?: () => void;
}

export const ProfileDialog: React.FC<ProfileDialogProps> = ({ isOpen, onOpenChange, onSaveSuccess }) => {
    const [profiles, setProfiles] = useState<UserProfile[]>([]);
    const [activeId, setActiveId] = useState<string>('');
    const [isSaving, setIsSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string>('');

    // Delete confirmation state
    const [profileToDelete, setProfileToDelete] = useState<string | null>(null);

    // Rename state
    const [renameId, setRenameId] = useState<string | null>(null);
    const [newName, setNewName] = useState<string>('');

    useEffect(() => {
        if (isOpen) {
            setErrorMsg('');
            setProfileToDelete(null);
            setRenameId(null);
            loadProfiles().then(async (loaded) => {
                setProfiles(loaded);
                const aId = await getActiveProfileId();
                if (aId && loaded.find(p => p.id === aId)) {
                    setActiveId(aId);
                } else {
                    setActiveId(loaded[0]?.id || '');
                }
            });
        }
    }, [isOpen]);

    const activeProfile = useMemo(() => profiles.find(p => p.id === activeId) || null, [profiles, activeId]);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await saveProfiles(profiles);
            if (activeId) {
                await setActiveProfileId(activeId);
            }
            onOpenChange(false);
            if (onSaveSuccess) onSaveSuccess();
        } catch (error) {
            console.error('Failed to save profile:', error);
            setErrorMsg('প্রোফাইল সেভ করতে সমস্যা হয়েছে।');
        } finally {
            setIsSaving(false);
        }
    };

    const handleChange = (key: keyof UserProfile, value: string) => {
        setProfiles(prev => prev.map(p => p.id === activeId ? { ...p, [key]: value } : p));
    };

    const handleCreateNew = () => {
        if (profiles.length >= 5) {
            setErrorMsg('সর্বোচ্চ ৫টি প্রোফাইল রাখা যাবে।');
            return;
        }
        setErrorMsg('');
        const newId = `prof_${Date.now()}`;
        const newProfile: UserProfile = {
            ...DEFAULT_PROFILE,
            id: newId,
            name: `প্রোফাইল ${profiles.length + 1}`
        };
        setProfiles([...profiles, newProfile]);
        setActiveId(newId);
    };

    const handleDeleteConfirm = () => {
        if (!profileToDelete) return;
        const newProfiles = profiles.filter(p => p.id !== profileToDelete);
        setProfiles(newProfiles);

        if (activeId === profileToDelete) {
            setActiveId(newProfiles.length > 0 ? newProfiles[0].id : '');
        }
        setProfileToDelete(null);
    };

    const handleRenameSubmit = () => {
        if (renameId && newName.trim()) {
            setProfiles(prev => prev.map(p => p.id === renameId ? { ...p, name: newName.trim() } : p));
        }
        setRenameId(null);
        setNewName('');
    };

    return (
        <>
            <Dialog open={isOpen} onOpenChange={(_, data) => onOpenChange(data.open)}>
                <DialogSurface>
                    <DialogBody>
                        <DialogTitle>আমার প্রোফাইল</DialogTitle>
                        <DialogContent style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '10px' }}>

                            {errorMsg && (
                                <div style={{ color: tokens.colorPaletteRedForeground1, fontSize: '12px', padding: '8px', background: tokens.colorPaletteRedBackground1, borderRadius: '4px' }}>
                                    {errorMsg}
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                                <Field label="প্রোফাইল নির্বাচন করুন" style={{ flex: 1 }}>
                                    <Select value={activeId} onChange={(_, data) => { setActiveId(data.value); setErrorMsg(''); }}>
                                        {profiles.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </Select>
                                </Field>
                                <Button icon={<AddRegular />} onClick={handleCreateNew} aria-label="নতুন প্রোফাইল" title="নতুন প্রোফাইল">নতুন</Button>
                                <Button
                                    icon={<EditRegular />}
                                    onClick={() => {
                                        if (activeProfile) {
                                            setRenameId(activeProfile.id);
                                            setNewName(activeProfile.name);
                                        }
                                    }}
                                    aria-label="নাম পরিবর্তন"
                                    title="নাম পরিবর্তন"
                                    disabled={!activeId}
                                />
                                <Button
                                    icon={<DeleteRegular />}
                                    onClick={() => setProfileToDelete(activeId)}
                                    aria-label="ডিলিট"
                                    title="ডিলিট"
                                    disabled={!activeId || profiles.length <= 1}
                                />
                            </div>

                            {renameId && (
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: tokens.colorNeutralBackground3, padding: '8px', borderRadius: '4px' }}>
                                    <Input value={newName} onChange={(_, data) => setNewName(data.value)} placeholder="নতুন নাম" size="small" style={{ flex: 1 }} />
                                    <Button size="small" appearance="primary" onClick={handleRenameSubmit}>ঠিক আছে</Button>
                                    <Button size="small" appearance="subtle" onClick={() => setRenameId(null)}>বাতিল</Button>
                                </div>
                            )}

                            <p style={{ fontSize: '12px', color: tokens.colorNeutralForeground3, marginTop: '8px', marginBottom: '4px' }}>
                                এখানে সংরক্ষিত তথ্যগুলো ড্রাফট তৈরি করার সময় স্বয়ংক্রিয়ভাবে বসে যাবে।
                            </p>

                            {activeProfile && (
                                <>
                                    <Field label="আপনার নাম">
                                        <Input
                                            value={activeProfile.senderName || ''}
                                            onChange={(_, data) => handleChange('senderName', data.value)}
                                            placeholder="উদাহরণ: আপনার পূর্ণ নাম"
                                        />
                                    </Field>
                                    <Field label="পদবি (ঐচ্ছিক)">
                                        <Input
                                            value={activeProfile.senderDesignation || ''}
                                            onChange={(_, data) => handleChange('senderDesignation', data.value)}
                                            placeholder="উদাহরণ: সিনিয়র এক্সিকিউটিভ"
                                        />
                                    </Field>
                                    <Field label="বিভাগ/শাখা (ঐচ্ছিক)">
                                        <Input
                                            value={activeProfile.senderDept || ''}
                                            onChange={(_, data) => handleChange('senderDept', data.value)}
                                            placeholder="উদাহরণ: আইটি বিভাগ"
                                        />
                                    </Field>
                                    <Field label="প্রতিষ্ঠান (ঐচ্ছিক)">
                                        <Input
                                            value={activeProfile.senderOrg || ''}
                                            onChange={(_, data) => handleChange('senderOrg', data.value)}
                                            placeholder="উদাহরণ: এবিসি লিমিটেড"
                                        />
                                    </Field>
                                    <Field label="যোগাযোগ (ঐচ্ছিক)">
                                        <Input
                                            value={activeProfile.senderContact || ''}
                                            onChange={(_, data) => handleChange('senderContact', data.value)}
                                            placeholder="ফোন নম্বর বা ইমেইল"
                                        />
                                    </Field>
                                </>
                            )}

                        </DialogContent>
                        <DialogActions>
                            <Button appearance="secondary" icon={<DismissRegular />} onClick={() => onOpenChange(false)}>বন্ধ করুন</Button>
                            <Button appearance="primary" icon={<SaveRegular />} onClick={handleSave} disabled={isSaving || profiles.length === 0}>
                                {isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সেভ করুন'}
                            </Button>
                        </DialogActions>
                    </DialogBody>
                </DialogSurface>
            </Dialog>

            {/* Delete Confirm Dialog */}
            <Dialog open={!!profileToDelete} onOpenChange={(_, data) => !data.open && setProfileToDelete(null)}>
                <DialogSurface>
                    <DialogBody>
                        <DialogTitle>প্রোফাইল ডিলিট</DialogTitle>
                        <DialogContent>
                            আপনি কি নিশ্চিত যে এই প্রোফাইলটি ডিলিট করতে চান?
                        </DialogContent>
                        <DialogActions>
                            <Button appearance="secondary" onClick={() => setProfileToDelete(null)}>বাতিল</Button>
                            <Button appearance="primary" style={{ background: tokens.colorPaletteRedBackground3, color: 'white' }} onClick={handleDeleteConfirm}>ডিলিট করুন</Button>
                        </DialogActions>
                    </DialogBody>
                </DialogSurface>
            </Dialog>
        </>
    );
};
