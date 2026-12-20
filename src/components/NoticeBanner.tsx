import React from 'react';
import { Button, Text } from '@fluentui/react-components';
import { Dismiss16Regular, Sparkle16Regular } from '@fluentui/react-icons';
import type { Announcement } from '@/types';

interface NoticeBannerProps {
  notice: Announcement;
  onDismiss: (id: number) => void;
}

export const NoticeBanner: React.FC<NoticeBannerProps> = ({ notice, onDismiss }) => {
  const palette =
    notice.type === 'warning'
      ? { bg: '#fffbeb', border: '#fcd34d', title: '#92400e', text: '#78350f' }
      : notice.type === 'update'
      ? { bg: '#ecfdf5', border: '#6ee7b7', title: '#065f46', text: '#047857' }
      : { bg: '#eff6ff', border: '#93c5fd', title: '#1e40af', text: '#1e3a8a' };

  const safeHref =
    notice.cta_url && /^https?:\/\//i.test(notice.cta_url)
      ? notice.cta_url
      : notice.cta_url && notice.cta_url.startsWith('/')
      ? `https://bhashamitra.top${notice.cta_url}`
      : null;

  return (
    <div
      role="status"
      style={{
        margin: '8px 10px 4px',
        padding: '8px 10px',
        borderRadius: '10px',
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: palette.title, fontWeight: 700, fontSize: '12px' }}>
          <Sparkle16Regular />
          <span>{notice.title}</span>
        </div>
        <Button
          appearance="subtle"
          size="small"
          icon={<Dismiss16Regular />}
          onClick={() => onDismiss(notice.id)}
          aria-label="নোটিশ বন্ধ করুন"
          style={{ minWidth: '24px', height: '24px', padding: 0 }}
        />
      </div>
      <Text size={200} style={{ color: palette.text, lineHeight: 1.4, fontSize: '11.5px' }}>
        {notice.message}
      </Text>
      {safeHref && (
        <div>
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: '11px', fontWeight: 700, color: palette.title, textDecoration: 'underline' }}
          >
            {notice.cta_label || 'বিস্তারিত দেখুন →'}
          </a>
        </div>
      )}
    </div>
  );
};
