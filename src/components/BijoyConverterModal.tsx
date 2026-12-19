import React, { useState } from 'react';
import { Button, Switch, Text } from '@fluentui/react-components';
import { ArrowSync16Regular, Copy16Regular } from '@fluentui/react-icons';
import { toUnicode, toBijoy, isBijoyFont } from '@kovapdf/bijoy-unicode';
import { getSelectionWithFont, replaceSelectionText } from '@/utils/word';

interface BijoyConverterModalProps {
  onClose: () => void;
  onShowMessage?: (text: string, type: 'success' | 'error') => void;
}

export const BijoyConverterModal: React.FC<BijoyConverterModalProps> = ({ onClose, onShowMessage }) => {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [direction, setDirection] = useState<'b2u' | 'u2b'>('b2u');
  const [keepEnglish, setKeepEnglish] = useState(true);
  const [detectedFont, setDetectedFont] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const runConversion = (text: string, dir: 'b2u' | 'u2b', keepEng: boolean) => {
    if (!text.trim()) {
      setOutputText('');
      return '';
    }
    const converted = dir === 'b2u'
      ? toUnicode(text, { keepEnglish: keepEng })
      : toBijoy(text);
    setOutputText(converted);
    return converted;
  };

  const handleLoadSelection = async () => {
    const { text, fontName } = await getSelectionWithFont();
    if (!text.trim()) {
      setStatusNote('Word ডকুমেন্টে আগে কিছু টেক্সট সিলেক্ট করুন।');
      return;
    }

    const bijoyDetected = isBijoyFont(fontName);
    const nextDir: 'b2u' | 'u2b' = bijoyDetected ? 'b2u' : direction;
    setDetectedFont(fontName);
    setDirection(nextDir);
    setInputText(text);
    runConversion(text, nextDir, keepEnglish);
    setStatusNote(
      fontName
        ? `সিলেক্টেড ফন্ট: ${fontName}${bijoyDetected ? ' (বিজয় ফন্ট শনাক্ত)' : ''}`
        : 'সিলেকশন থেকে লেখা নেওয়া হয়েছে।'
    );
  };

  const handleConvertInWord = async () => {
    const { text, fontName } = await getSelectionWithFont();
    if (!text.trim()) {
      setStatusNote('Word ডকুমেন্টে রূপান্তর করার মতো টেক্সট সিলেক্ট করুন।');
      return;
    }

    const converted = runConversion(text, direction, keepEnglish);
    setInputText(text);
    setDetectedFont(fontName);

    const targetFont = direction === 'b2u' ? 'Kalpurush' : 'SutonnyMJ';
    const res = await replaceSelectionText(converted, targetFont);

    if (res.success) {
      setStatusNote(`Word সিলেকশনে রূপান্তর সম্পন্ন হয়েছে (ফন্ট: ${targetFont})।`);
      onShowMessage?.('বিজয় ↔ ইউনিকোড রূপান্তর সম্পন্ন হয়েছে ✓', 'success');
    } else {
      setStatusNote(res.message || 'Word সিলেকশনে বসানো যায়নি।');
    }
  };

  const handleCopyOutput = async () => {
    if (!outputText) return;
    try {
      await navigator.clipboard.writeText(outputText);
      setStatusNote('রূপান্তরিত লেখা কপি হয়েছে ✓');
    } catch {
      setStatusNote('কপি করা যায়নি।');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header settings-header">
          <h3><ArrowSync16Regular style={{ marginRight: '8px' }} /> বিজয় ↔ ইউনিকোড</h3>
          <button onClick={onClose} aria-label="বন্ধ করুন">✕</button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <Button
              size="small"
              appearance={direction === 'b2u' ? 'primary' : 'secondary'}
              style={{ flex: 1 }}
              onClick={() => {
                setDirection('b2u');
                runConversion(inputText, 'b2u', keepEnglish);
              }}
            >
              বিজয় → ইউনিকোড
            </Button>
            <Button
              size="small"
              appearance={direction === 'u2b' ? 'primary' : 'secondary'}
              style={{ flex: 1 }}
              onClick={() => {
                setDirection('u2b');
                runConversion(inputText, 'u2b', keepEnglish);
              }}
            >
              ইউনিকোড → বিজয়
            </Button>
          </div>

          {direction === 'b2u' && (
            <Switch
              checked={keepEnglish}
              onChange={(_, data) => {
                const next = !!data.checked;
                setKeepEnglish(next);
                runConversion(inputText, direction, next);
              }}
              label={{ children: 'ইংরেজি শব্দ অক্ষুণ্ণ রাখুন', style: { fontSize: '12px' } }}
            />
          )}

          <div style={{ display: 'flex', gap: '6px' }}>
            <Button size="small" appearance="secondary" style={{ flex: 1 }} onClick={handleLoadSelection}>
              সিলেকশন আনুন
            </Button>
            <Button size="small" appearance="primary" style={{ flex: 1 }} onClick={handleConvertInWord}>
              Word-এ সরাসরি বদলান
            </Button>
          </div>

          {statusNote && (
            <Text size={100} style={{ color: '#4b5563' }}>
              {statusNote}{detectedFont ? '' : ''}
            </Text>
          )}

          <div>
            <label style={{ fontSize: '12px', display: 'block', marginBottom: '4px' }}>ইনপুট লেখা:</label>
            <textarea
              rows={3}
              value={inputText}
              onChange={(e) => {
                const v = e.target.value;
                setInputText(v);
                runConversion(v, direction, keepEnglish);
              }}
              placeholder={direction === 'b2u' ? 'এখানে বিজয় (SutonnyMJ) টেক্সট দিন...' : 'এখানে ইউনিকোড বাংলা টেক্সট দিন...'}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '12px', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <label style={{ fontSize: '12px', margin: 0 }}>রূপান্তরিত ফলাফল:</label>
              <Button size="small" appearance="subtle" icon={<Copy16Regular />} onClick={handleCopyOutput} disabled={!outputText}>
                কপি
              </Button>
            </div>
            <textarea
              rows={3}
              readOnly
              value={outputText}
              placeholder="রূপান্তরিত লেখা এখানে দেখাবে..."
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #e5e7eb', backgroundColor: '#f9fafb', fontSize: '12px', boxSizing: 'border-box' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
