import 'whatwg-fetch';
import 'core-js/stable';
import 'regenerator-runtime/runtime';

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { syncOfficeTheme } from './utils/theme';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { SettingsProvider } from './contexts/SettingsContext';

const isLegacyIEEngine = (): boolean => {
  // Office 2016 (best effort) এর ক্ষেত্রে যদি কোনো কারণে IE11/Trident runtime আসে,
  // React 18 কাজ নাও করতে পারে। তখন ইউজারকে পরিষ্কার বার্তা দেখানো হবে।
  const ua = window?.navigator?.userAgent || '';
  return /MSIE|Trident\//i.test(ua);
};

const LegacyRuntimeNotice: React.FC = () => {
  return (
    <div
      style={{
        height: '100vh',
        padding: '18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        background: '#ffffff',
        color: '#111827',
        fontFamily:
          'system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Noto Sans", "Apple Color Emoji", "Segoe UI Emoji"'
      }}
    >
      <h2 style={{ margin: 0, marginBottom: 10, fontSize: 18 }}>
        ভাষা মিত্র চালাতে আধুনিক Office Runtime প্রয়োজন
      </h2>
      <p style={{ margin: 0, marginBottom: 10, fontSize: 13, lineHeight: 1.5, color: '#374151' }}>
        আপনার Microsoft Word/Office এই মুহূর্তে পুরোনো ব্রাউজার ইঞ্জিন (IE/Trident) ব্যবহার করছে।
        এই অ্যাড-ইনটি WebView2 (modern runtime) ধরে তৈরি, তাই এখানে সঠিকভাবে চলবে না।
      </p>
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6, color: '#374151' }}>
        <li>Office 2019+ বা Microsoft 365 ব্যবহার করুন (recommended)</li>
        <li>Windows-এ Microsoft Edge WebView2 Runtime ইনস্টল/আপডেট করুন</li>
        <li>Office আপডেট করে আবার চেষ্টা করুন</li>
      </ul>

      <p style={{ marginTop: 14, fontSize: 12, color: '#6b7280' }}>
        (Office 2016 এর জন্য এটি “Best effort” সাপোর্ট—সব ক্ষেত্রে কাজ নাও করতে পারে)
      </p>
    </div>
  );
};

const renderApp = () => {
  const rootElement = document.getElementById('root');
  if (!rootElement) return;

  const root = ReactDOM.createRoot(rootElement);

  if (isLegacyIEEngine()) {
    root.render(
      <React.StrictMode>
        <LegacyRuntimeNotice />
      </React.StrictMode>
    );
    return;
  }

  root.render(
    <React.StrictMode>
      <SettingsProvider>
        <FluentProvider theme={webLightTheme} style={{ height: '100%', background: 'transparent' }}>
          <App />
        </FluentProvider>
      </SettingsProvider>
    </React.StrictMode>
  );
};

const init = () => {
  // Office context এ থাকলে onReady এর পর render করাই safest
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const officeAny: any = (globalThis as any).Office;

    if (officeAny && typeof officeAny.onReady === 'function') {
      officeAny
        .onReady()
        .then(() => {
          syncOfficeTheme();
          renderApp();
        })
        .catch((err: unknown) => {
          if (import.meta.env.DEV) console.warn('Office.onReady failed, mounting app anyway:', err);
          renderApp();
        });
      return;
    }
  } catch (err) {
    if (import.meta.env.DEV) console.warn('Office init error, mounting app anyway:', err);
  }

  // Non-Office environment (browser preview)
  renderApp();
};

init();