import React, { useRef, useState } from 'react';
import { Badge, Button, Switch, Text } from '@fluentui/react-components';
import { ArrowSync16Regular, Copy16Regular, DocumentText16Regular, LockClosed16Regular } from '@fluentui/react-icons';
import { toUnicode, toBijoy, isBijoyFont } from '@kovapdf/bijoy-unicode';
import { getSelectionWithFont, replaceSelectionText } from '@/utils/word';
import {
  convertFullWordDocument,
  FullDocConvertProgress,
  FullDocConvertResult,
} from '@/utils/bijoyDocumentConverter';

interface BijoyConverterModalProps {
  isPro: boolean;
  onRequirePro: () => void;
  onClose: () => void;
  onShowMessage?: (text: string, type: 'success' | 'error') => void;
}

const UNICODE_FONTS = ['Kalpurush', 'Nikosh', 'SolaimanLipi', 'Noto Sans Bengali', 'Siyam Rupali', 'Vrinda'];
const BIJOY_FONTS = ['SutonnyMJ', 'SutonnyOMJ'];

export const BijoyConverterModal: React.FC<BijoyConverterModalProps> = ({
  isPro,
  onRequirePro,
  onClose,
  onShowMessage,
}) => {
  const [modeTab, setModeTab] = useState<'selection' | 'document'>('selection');

  // Selection converter state (Free)
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [direction, setDirection] = useState<'b2u' | 'u2b'>('b2u');
  const [keepEnglish, setKeepEnglish] = useState(true);
  const [detectedFont, setDetectedFont] = useState('');
  const [statusNote, setStatusNote] = useState('');

  // Full document converter state (Pro)
  const [docDirection, setDocDirection] = useState<'b2u' | 'u2b'>('b2u');
  const [targetUnicodeFont, setTargetUnicodeFont] = useState('Kalpurush');
  const [targetBijoyFont, setTargetBijoyFont] = useState('SutonnyMJ');
  const [docKeepEnglish, setDocKeepEnglish] = useState(true);
  const [includeHeadersFooters, setIncludeHeadersFooters] = useState(true);
  const [detectWithoutFont, setDetectWithoutFont] = useState(false);
  const [isConvertingDoc, setIsConvertingDoc] = useState(false);
  const [docProgress, setDocProgress] = useState<FullDocConvertProgress | null>(null);
  const [docResult, setDocResult] = useState<FullDocConvertResult | null>(null);
  const [docError, setDocError] = useState('');
  const cancelRef = useRef(false);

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

  const handleConvertFullDocument = async () => {
    if (!isPro) {
      onRequirePro();
      return;
    }
    setDocError('');
    setDocResult(null);
    cancelRef.current = false;
    setIsConvertingDoc(true);

    const targetFont = docDirection === 'b2u' ? targetUnicodeFont : targetBijoyFont;

    try {
      const res = await convertFullWordDocument({
        direction: docDirection,
        targetFont,
        keepEnglish: docKeepEnglish,
        includeHeadersFooters,
        detectWithoutFont,
        onProgress: (p) => setDocProgress(p),
        isCancelled: () => cancelRef.current,
      });
      setDocResult(res);
      if (res.cancelled) {
        onShowMessage?.('সম্পূর্ণ ডকুমেন্ট রূপান্তর থামানো হয়েছে।', 'error');
      } else if (res.convertedParagraphs > 0) {
        onShowMessage?.(
          `সম্পূর্ণ ডকুমেন্টের ${res.convertedParagraphs}টি অনুচ্ছেদ সফলভাবে রূপান্তর হয়েছে ✓`,
          'success'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ডকুমেন্ট রূপান্তরে সমস্যা হয়েছে।';
      setDocError(msg);
      onShowMessage?.(msg, 'error');
    } finally {
      setIsConvertingDoc(false);
    }
  };

  const pct =
    docProgress && docProgress.total > 0
      ? Math.min(100, Math.round((docProgress.processed / docProgress.total) * 100))
      : 0;

  return (
    <div className="modal-overlay" onClick={isConvertingDoc ? undefined : onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header settings-header">
          <h3><ArrowSync16Regular style={{ marginRight: '8px' }} /> বিজয় ↔ ইউনিকোড</h3>
          <button onClick={onClose} disabled={isConvertingDoc} aria-label="বন্ধ করুন">✕</button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Mode Switcher */}
          <div style={{ display: 'flex', gap: '6px', background: '#f3f4f6', padding: '4px', borderRadius: '10px' }}>
            <button
              type="button"
              disabled={isConvertingDoc}
              onClick={() => setModeTab('selection')}
              style={{
                flex: 1,
                padding: '7px 8px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                fontFamily: 'inherit',
                background: modeTab === 'selection' ? '#ffffff' : 'transparent',
                color: modeTab === 'selection' ? '#047857' : '#4b5563',
                boxShadow: modeTab === 'selection' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              সিলেকশন / টেক্সট
            </button>
            <button
              type="button"
              disabled={isConvertingDoc}
              onClick={() => setModeTab('document')}
              style={{
                flex: 1,
                padding: '7px 8px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                fontFamily: 'inherit',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                background: modeTab === 'document' ? '#ffffff' : 'transparent',
                color: modeTab === 'document' ? '#047857' : '#4b5563',
                boxShadow: modeTab === 'document' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              <DocumentText16Regular />
              <span>সম্পূর্ণ ফাইল</span>
              <Badge size="tiny" appearance="filled" color="brand">PRO</Badge>
            </button>
          </div>

          {modeTab === 'selection' ? (
            <>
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
            </>
          ) : !isPro ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px', borderRadius: '12px', background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#065f46', fontWeight: 700, fontSize: '14px' }}>
                <LockClosed16Regular />
                <span>সম্পূর্ণ ডকুমেন্ট কনভার্টার (Pro ফিচার)</span>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: '#047857', lineHeight: 1.5 }}>
                ফরম্যাটিং, টেবিল, ছবি, Bold/Italic এবং ইংরেজি ফন্ট নষ্ট না করেই পুরো বড় Word ফাইল এক ক্লিকে বিজয় ↔ ইউনিকোডে রূপান্তর করুন।
              </p>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#065f46', lineHeight: 1.6 }}>
                <li>টেবিল, লিস্ট, কালার ও ফন্ট সাইজ ১০০% অক্ষুণ্ণ থাকে</li>
                <li>ইংরেজি লেখা (`Times New Roman` / `Calibri`) স্পর্শ করে না</li>
                <li>হেডার ও ফুটারসহ বড় ফাইল ব্যাচ আকারে দ্রুত রূপান্তর</li>
              </ul>
              <Button appearance="primary" onClick={onRequirePro}>
                Pro লাইসেন্স অ্যাক্টিভেট করুন
              </Button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                <Button
                  size="small"
                  disabled={isConvertingDoc}
                  appearance={docDirection === 'b2u' ? 'primary' : 'secondary'}
                  style={{ flex: 1 }}
                  onClick={() => setDocDirection('b2u')}
                >
                  বিজয় → ইউনিকোড
                </Button>
                <Button
                  size="small"
                  disabled={isConvertingDoc}
                  appearance={docDirection === 'u2b' ? 'primary' : 'secondary'}
                  style={{ flex: 1 }}
                  onClick={() => setDocDirection('u2b')}
                >
                  ইউনিকোড → বিজয়
                </Button>
              </div>

              <div>
                <label style={{ fontSize: '12px', marginBottom: '4px' }}>
                  {docDirection === 'b2u' ? 'টার্গেট ইউনিকোড ফন্ট:' : 'টার্গেট বিজয় ফন্ট:'}
                </label>
                {docDirection === 'b2u' ? (
                  <select
                    value={targetUnicodeFont}
                    disabled={isConvertingDoc}
                    onChange={(e) => setTargetUnicodeFont(e.target.value)}
                    style={{ marginBottom: 0, padding: '8px 10px', borderRadius: '8px' }}
                  >
                    {UNICODE_FONTS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={targetBijoyFont}
                    disabled={isConvertingDoc}
                    onChange={(e) => setTargetBijoyFont(e.target.value)}
                    style={{ marginBottom: 0, padding: '8px 10px', borderRadius: '8px' }}
                  >
                    {BIJOY_FONTS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {docDirection === 'b2u' && (
                  <Switch
                    checked={docKeepEnglish}
                    disabled={isConvertingDoc}
                    onChange={(_, data) => setDocKeepEnglish(!!data.checked)}
                    label={{ children: 'বিজয় ফন্টের ভেতরের ইংরেজি শব্দ অক্ষুণ্ণ রাখুন', style: { fontSize: '12px' } }}
                  />
                )}
                <Switch
                  checked={includeHeadersFooters}
                  disabled={isConvertingDoc}
                  onChange={(_, data) => setIncludeHeadersFooters(!!data.checked)}
                  label={{ children: 'হেডার ও ফুটারসহ রূপান্তর করুন', style: { fontSize: '12px' } }}
                />
                {docDirection === 'b2u' && (
                  <Switch
                    checked={detectWithoutFont}
                    disabled={isConvertingDoc}
                    onChange={(_, data) => setDetectWithoutFont(!!data.checked)}
                    label={{ children: 'ফন্ট বিজয় না হলেও টেক্সট শনাক্ত করে বদলান', style: { fontSize: '11px', color: '#4b5563' } }}
                  />
                )}
              </div>

              <div style={{ padding: '8px 10px', borderRadius: '8px', background: '#fffbeb', border: '1px solid #fde68a', fontSize: '11px', color: '#92400e', lineHeight: 1.45 }}>
                টেবিল, ছবি, Bold/Italic ও ইংরেজি ফন্ট অক্ষুণ্ণ থাকবে। বড় ফাইলে কাজ শুরুর আগে ডকুমেন্টের একটি ব্যাকআপ সেভ রাখা নিরাপদ।
              </div>

              {isConvertingDoc && docProgress && (
                <div style={{ padding: '10px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, color: '#0f172a', marginBottom: '6px' }}>
                    <span>{docProgress.sectionLabel}</span>
                    <span>{pct}% ({docProgress.processed}/{docProgress.total})</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', borderRadius: '999px', background: '#e2e8f0', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: '#059669', transition: 'width 0.2s ease' }} />
                  </div>
                  <div style={{ fontSize: '11px', color: '#475569', marginTop: '6px' }}>
                    রূপান্তরিত অনুচ্ছেদ: {docProgress.convertedParagraphs}
                  </div>
                </div>
              )}

              {docError && (
                <div style={{ padding: '8px 10px', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '12px' }}>
                  {docError}
                </div>
              )}

              {docResult && !isConvertingDoc && (
                <div style={{ padding: '10px 12px', borderRadius: '10px', background: docResult.cancelled ? '#fffbeb' : '#ecfdf5', border: `1px solid ${docResult.cancelled ? '#fde68a' : '#a7f3d0'}`, color: '#064e3b', fontSize: '12px', lineHeight: 1.5 }}>
                  <div style={{ fontWeight: 700, marginBottom: '4px' }}>
                    {docResult.cancelled ? 'রূপান্তর আংশিকভাবে থামানো হয়েছে' : 'সম্পূর্ণ ডকুমেন্ট রূপান্তর সম্পন্ন ✓'}
                  </div>
                  <div>মোট পরীক্ষিত অনুচ্ছেদ: {docResult.totalParagraphs}</div>
                  <div>রূপান্তরিত অনুচ্ছেদ/টেবিল সেল: {docResult.convertedParagraphs} (টেক্সট ব্লক: {docResult.convertedRuns})</div>
                  {docResult.headersFootersConverted > 0 && (
                    <div>হেডার/ফুটার অনুচ্ছেদ: {docResult.headersFootersConverted}</div>
                  )}
                  {docResult.failedParagraphs > 0 && (
                    <div style={{ color: '#b45309' }}>এড়িয়ে যাওয়া জটিল অনুচ্ছেদ: {docResult.failedParagraphs}</div>
                  )}
                  {docResult.convertedParagraphs === 0 && !docResult.cancelled && (
                    <div style={{ color: '#4b5563', marginTop: '4px' }}>
                      ডকুমেন্টে রূপান্তরের মতো কোনো {docDirection === 'b2u' ? 'বিজয় ফন্টের লেখা' : 'ইউনিকোড বাংলা লেখা'} পাওয়া যায়নি।
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px' }}>
                <Button
                  appearance="primary"
                  style={{ flex: 1 }}
                  disabled={isConvertingDoc}
                  onClick={handleConvertFullDocument}
                >
                  {isConvertingDoc ? 'রূপান্তর চলছে…' : 'সম্পূর্ণ ডকুমেন্ট রূপান্তর করুন'}
                </Button>
                {isConvertingDoc && (
                  <Button
                    appearance="secondary"
                    onClick={() => { cancelRef.current = true; }}
                  >
                    থামুন
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
