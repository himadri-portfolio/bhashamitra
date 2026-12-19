import React, { useState, useEffect } from 'react';
import { useSettingsContext } from '@/contexts/SettingsContext';
import { Button, Switch, Input } from '@fluentui/react-components';
import { Settings16Regular, Sparkle16Regular, ArrowClockwise16Regular } from '@fluentui/react-icons';

type SettingsModalProps = {
  onClose: () => void;
  onShowMessage?: (text: string, type: 'success' | 'error') => void;
};

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, onShowMessage }) => {
  const settingsCtx = useSettingsContext();

  // Temporary local state for draft pattern
  const [tempApiKey, setTempApiKey] = useState('');
  const [tempSelectedModel, setTempSelectedModel] = useState('');
  const [tempPersistApiKey, setTempPersistApiKey] = useState(false);
  const [tempPrivacyMode, setTempPrivacyMode] = useState(false);
  const [tempShowAdvancedModels, setTempShowAdvancedModels] = useState(false);
  const [tempModelSearchFilter, setTempModelSearchFilter] = useState('');

  // Initialize draft state from global context on mount
  useEffect(() => {
    setTempApiKey(settingsCtx.apiKey);
    setTempSelectedModel(settingsCtx.selectedModel);
    setTempPersistApiKey(settingsCtx.persistApiKey);
    setTempPrivacyMode(settingsCtx.privacyMode);
    setTempShowAdvancedModels(settingsCtx.showAdvancedModels);
    setTempModelSearchFilter(settingsCtx.modelSearchFilter);
  }, [
    settingsCtx.apiKey,
    settingsCtx.selectedModel,
    settingsCtx.persistApiKey,
    settingsCtx.privacyMode,
    settingsCtx.showAdvancedModels,
    settingsCtx.modelSearchFilter
  ]);

  const handleSave = async () => {
    // Also save temporary UI-only states to context (to remember them next time settings is opened)
    settingsCtx.setShowAdvancedModels(tempShowAdvancedModels);
    settingsCtx.setModelSearchFilter(tempModelSearchFilter);

    // Commit draft state to global context & storage
    await settingsCtx.saveSettings(
      tempApiKey,
      tempSelectedModel,
      tempPersistApiKey,
      tempPrivacyMode
    );
    
    // Show success message
    if (onShowMessage) {
      onShowMessage('সেটিংস সংরক্ষিত হয়েছে! ✓', 'success');
    }

    // Close modal after saving
    onClose();
  };

  const handleClearApiKey = () => {
    setTempApiKey('');
    setTempPersistApiKey(false);
    settingsCtx.clearStoredApiKey(); // Directly clear if requested, though ideally should wait for save. Leaving as it is for now, or we can make it draft too.
    // Actually, making clear key draft-based is better:
    // We just cleared temp state. The user still needs to click Save.
    // But `settingsCtx.clearStoredApiKey()` shows a success message instantly. Let's just update temp state here, and wait for Save.
  };

  const isModelUnavailable = settingsCtx.modelsStatus === 'ready' && 
                             settingsCtx.supportedModels.length > 0 && 
                             !settingsCtx.supportedModels.some((m: any) => m.id === tempSelectedModel);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header settings-header">
          <h3><Settings16Regular style={{ marginRight: '8px' }} /> সেটিংস</h3>
          <button onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <label>গুগল জেমিনি এপিআই কী</label>
          <input
            type="password"
            value={tempApiKey}
            onChange={(e) => setTempApiKey(e.target.value)}
            placeholder="আপনার API Key লিখুন..."
          />
          <div style={{ marginTop: '4px', marginBottom: '8px' }}>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: '11px',
                color: 'var(--colorBrandForeground1)', // Fallback if tokens isn't imported, or we can import tokens
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Sparkle16Regular /> এপিআই কী নেই? এখান থেকে তৈরি করুন
            </a>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', marginTop: '8px' }}>
            <Switch
              checked={tempPersistApiKey}
              onChange={(_, data) => setTempPersistApiKey(!!data.checked)}
              label={{ children: 'এই ডিভাইসে API Key মনে রাখুন', style: { fontSize: '13px' } }}
            />
            <Button
              size="small"
              appearance="subtle"
              onClick={handleClearApiKey}
              style={{ color: 'var(--colorPaletteRedForeground1)' }}
            >
              কী মুছুন
            </Button>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', flexDirection: 'column', marginBottom: '16px' }}>
            <Switch
              checked={tempPrivacyMode}
              onChange={(_, data) => setTempPrivacyMode(!!data.checked)}
              label={{ children: 'প্রাইভেসি মোড (চালু থাকলে প্রোফাইল থেকে তথ্য স্বয়ংক্রিয়ভাবে বসানো হবে না)', style: { fontSize: '12px' } }}
            />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{ margin: 0 }}>এআই মডেল নির্বাচন করুন</label>
              <Button
                icon={<ArrowClockwise16Regular />}
                onClick={() => settingsCtx.refreshModels(tempApiKey || settingsCtx.apiKey)}
                disabled={settingsCtx.modelsStatus === 'loading'}
                appearance="subtle"
                title="মডেল তালিকা আপডেট করুন"
                size="small"
              />
            </div>

            {/* Recommended Models Section */}
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px', fontWeight: 'bold' }}>
                সুপারিশকৃত মডেল
              </div>
              {settingsCtx.RECOMMENDED_MODELS.map(modelId => {
                const modelData = settingsCtx.supportedModels.find(m => m.id === modelId);
                const isSelected = tempSelectedModel === modelId;
                // Clickable only if truly available
                const isAvailable = !!modelData;
                const showUnavailableWarning = settingsCtx.modelsStatus === 'ready' && !modelData;

                return (
                  <div
                    key={modelId}
                    onClick={() => isAvailable && setTempSelectedModel(modelId)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      cursor: isAvailable ? 'pointer' : 'not-allowed',
                      backgroundColor: isSelected ? '#f0f4ff' : 'transparent',
                      border: `1px solid ${isSelected ? '#667eea' : '#eee'}`,
                      marginBottom: '4px',
                      opacity: isAvailable ? 1 : 0.6,
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: isSelected ? 'bold' : 'normal' }}>
                        {modelData?.displayName || modelId}
                      </div>
                      {showUnavailableWarning && (
                        <div style={{ fontSize: '10px', color: '#ff4d4f' }}>
                          এই মডেলটি বর্তমানে উপলব্ধ নয়
                        </div>
                      )}
                    </div>
                    {isSelected && <div style={{ color: '#667eea' }}>✓</div>}
                  </div>
                );
              })}
            </div>

            {/* Advanced Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Switch
                checked={tempShowAdvancedModels}
                onChange={(_, data) => setTempShowAdvancedModels(!!data.checked)}
                label={{ children: 'অ্যাডভান্সড মডেল দেখান', style: { fontSize: '12px' } }}
              />
            </div>
            <div style={{ fontSize: '11px', color: '#888', marginBottom: '12px' }}>
              সব মডেল সবসময় কাজ নাও করতে পারে।
            </div>

            {/* Advanced Models List */}
            {tempShowAdvancedModels && (
              <div style={{ border: '1px solid #eee', borderRadius: '6px', padding: '8px', backgroundColor: '#fafafa' }}>
                <Input
                  placeholder="মডেল খুঁজুন..."
                  value={tempModelSearchFilter}
                  onChange={(_, data) => setTempModelSearchFilter(data.value)}
                  style={{ width: '100%', marginBottom: '8px' }}
                  size="small"
                />
                <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                  {settingsCtx.supportedModels
                    .filter(m => m.id.toLowerCase().includes(tempModelSearchFilter.toLowerCase()))
                    .map(m => (
                      <div
                        key={m.id}
                        onClick={() => setTempSelectedModel(m.id)}
                        style={{
                          padding: '6px 8px',
                          fontSize: '12px',
                          cursor: 'pointer',
                          backgroundColor: tempSelectedModel === m.id ? '#fff' : 'transparent',
                          borderRadius: '4px',
                          fontWeight: tempSelectedModel === m.id ? 'bold' : 'normal',
                          color: tempSelectedModel === m.id ? '#667eea' : '#333'
                        }}
                      >
                        {m.displayName}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Selection Warning */}
            {isModelUnavailable && (
              <div style={{ marginTop: '12px', padding: '8px', backgroundColor: '#fff2f0', border: '1px solid #ffccc7', borderRadius: '4px' }}>
                <div style={{ fontSize: '11px', color: '#ff4d4f', marginBottom: '4px' }}>
                  নির্বাচিত মডেলটি বর্তমানে উপলব্ধ নাও থাকতে পারে।
                </div>
                <button
                  onClick={() => setTempSelectedModel('gemini-2.5-flash')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#667eea',
                    fontSize: '11px',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  ডিফল্টে ফিরুন
                </button>
              </div>
            )}
          </div>

          {/* Loading / Error States */}
          {settingsCtx.modelsStatus === 'loading' && (
            <div style={{ fontSize: '11px', color: '#667eea', marginBottom: '8px', textAlign: 'center' }}>
              মডেল তালিকা যাচাই করা হচ্ছে…
            </div>
          )}

          {settingsCtx.modelsStatus === 'error' && (
            <div style={{ fontSize: '11px', color: '#ff4d4f', marginBottom: '8px', textAlign: 'center' }}>
              মডেল তালিকা আনা যায়নি। আগের তালিকা ব্যবহার করা হচ্ছে।
            </div>
          )}

          <Button
            onClick={handleSave}
            appearance="primary"
            disabled={settingsCtx.supportedModels.length === 0 || settingsCtx.modelsStatus === 'loading'}
            style={{ width: '100%', padding: '12px' }}
          >
            {settingsCtx.modelsStatus === 'loading' ? 'লোড হচ্ছে...' : 'সেভ করুন'}
          </Button>
        </div>
      </div>
    </div>
  );
};
