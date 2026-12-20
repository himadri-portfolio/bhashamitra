import React, { useState } from 'react';
import { Button, Input, Text, Textarea } from '@fluentui/react-components';
import { submitUserFeedback } from '@/services/api';

interface FeedbackModalProps {
  userEmail?: string;
  userToken?: string;
  onClose: () => void;
  onShowMessage?: (text: string, type: 'success' | 'error') => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  userEmail,
  userToken,
  onClose,
  onShowMessage,
}) => {
  const [category, setCategory] = useState<'wrong_word' | 'bug' | 'feature' | 'support'>('wrong_word');
  const [originalWord, setOriginalWord] = useState('');
  const [suggestedWord, setSuggestedWord] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!details.trim() && !originalWord.trim()) {
      setErrorMsg('অনুগ্রহ করে শব্দের তথ্য বা বিস্তারিত বিবরণ লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitUserFeedback(
        {
          email: userEmail || undefined,
          category,
          app_version: '3.5.0',
          original_word: category === 'wrong_word' ? originalWord.trim() : undefined,
          suggested_word: category === 'wrong_word' ? suggestedWord.trim() : undefined,
          details:
            details.trim() ||
            `ভুল/মিসিং শব্দ: ${originalWord.trim()}${suggestedWord.trim() ? ' -> ' + suggestedWord.trim() : ''}`,
        },
        userToken
      );

      onShowMessage?.(res.message || 'ধন্যবাদ! আপনার রিপোর্ট পাঠানো হয়েছে।', 'success');
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'রিপোর্ট পাঠানো যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header menu-header">
          <h3>💬 ভুল শব্দ / ফিডব্যাক রিপোর্ট</h3>
          <button onClick={onClose} aria-label="বন্ধ করুন">✕</button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <Text size={200} style={{ color: '#4b5563' }}>
            কোনো বানান ভুল ধরলে, সঠিক শব্দ মিস হলে বা সমস্যা পেলে জানান—পরবর্তী আপডেটে তা ঠিক করা হবে।
          </Text>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
              রিপোর্টের ধরন
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                fontSize: '12.5px',
                background: '#fff',
              }}
            >
              <option value="wrong_word">ভুল বানান / মিসিং শব্দ</option>
              <option value="bug">বাগ / টেকনিক্যাল সমস্যা</option>
              <option value="feature">নতুন ফিচার / টেমপ্লেট অনুরোধ</option>
              <option value="support">সাধারণ সহায়তা</option>
            </select>
          </div>

          {category === 'wrong_word' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>
                  মূল শব্দ / বাক্যাংশ
                </label>
                <Input
                  size="small"
                  placeholder="যে শব্দে সমস্যা"
                  value={originalWord}
                  onChange={(_e, d) => setOriginalWord(d.value)}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>
                  সঠিক বানান (ঐচ্ছিক)
                </label>
                <Input
                  size="small"
                  placeholder="আপনার মতে সঠিক রূপ"
                  value={suggestedWord}
                  onChange={(_e, d) => setSuggestedWord(d.value)}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
              বিস্তারিত বিবরণ
            </label>
            <Textarea
              rows={3}
              placeholder="সমস্যা বা পরামর্শ বিস্তারিত লিখুন..."
              value={details}
              onChange={(_e, d) => setDetails(d.value)}
              style={{ width: '100%' }}
            />
          </div>

          {errorMsg && (
            <Text size={200} style={{ color: '#b91c1c', background: '#fef2f2', padding: '6px 8px', borderRadius: '6px' }}>
              {errorMsg}
            </Text>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
            <Button appearance="secondary" size="small" onClick={onClose} disabled={submitting}>
              বাতিল
            </Button>
            <Button appearance="primary" size="small" type="submit" disabled={submitting}>
              {submitting ? 'পাঠানো হচ্ছে...' : 'রিপোর্ট পাঠান'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
