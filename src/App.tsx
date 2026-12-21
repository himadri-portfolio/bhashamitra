import { useState, useEffect, useRef, useCallback } from 'react';
import { SuggestionCard } from '@/components/SuggestionCard';
import CheckPanel from '@/components/CheckPanel';
import { DictionaryPanel } from '@/components/DictionaryPanel';
import { BMSkeleton } from '@/components/Skeleton';
import { EmptyState } from '@/components/EmptyState';
import { useAuth } from '@/hooks/useAuth';
import { redeemLicense, fetchActiveNotices, NoticeItem } from '@/services/api';
import { LoginScreen } from '@/components/LoginScreen';
import { useRewriteStudio } from '@/hooks/useRewriteStudio';
import { RewriteStudioPanel } from '@/components/RewriteStudio/RewriteStudioPanel';
import { useGuidedDraft } from '@/hooks/useGuidedDraft';
import { GuidedDraftPanel } from '@/components/GuidedDraft/GuidedDraftPanel';
import { useAiChat } from '@/hooks/useAiChat';
import { AiChatPanel } from '@/components/AiChat/AiChatPanel';
import { SettingsModal } from '@/components/SettingsModal';
import { BijoyConverterModal } from '@/components/BijoyConverterModal';
import { NoticeBanner } from '@/components/NoticeBanner';
import { FeedbackModal } from '@/components/FeedbackModal';
import { useSettingsContext } from '@/contexts/SettingsContext';
import { useCheckEngine } from '@/hooks/useCheckEngine';
import { TONE_OPTIONS, getToneName } from '@/prompts/tone';
import { STYLE_OPTIONS } from '@/prompts/style';
import { DOC_TYPE_CONFIG, getDocTypeLabel } from '@/prompts/core';
import { focusInWord } from '@/utils/word';
import {
  Card,
  Button,
  Text,
  Badge,
  tokens,
  Accordion,
  AccordionItem,
  AccordionHeader,
  AccordionPanel,
  CounterBadge,
  Input
} from '@fluentui/react-components';
import {
  Search16Regular,
  Sparkle16Regular,
  DocumentText16Regular,
  PlayRegular,
  StopRegular,
  Dismiss16Regular,
  Book16Regular,
  Chat16Regular,
  Comment16Regular,
  Folder16Regular,
  Settings16Regular,
  QuestionCircle16Regular,
  ArrowSync16Regular,
  Checkmark16Regular
} from '@fluentui/react-icons';

const PAGE_SIZE = 50;

function App() {
  // Auth Hook
  const {
    user,
    authLoading,
    authSubmitting,
    error: authError,
    login,
    register,
    logout,
    refreshMe
  } = useAuth();

  const {
    apiKey,
    selectedModel,
    docType,
    setDocType,
    selectedTone,
    setSelectedTone,
    selectedStyle,
    setSelectedStyle,
    enabledMainModules,
    privacyMode,
    activeModal,
    setActiveModal,
  } = useSettingsContext();

  const {
    isLoading,
    loadingText,
    message,
    corrections,
    punctuationIssues,
    languageStyleMixing,
    euphonyImprovements,
    toneSuggestions,
    styleSuggestions,
    contentAnalysis,
    inputMeta,
    stats,
    checkSpelling,
    stopRun,
    handleReplace,
    handleManualReplace,
    applyAllInCategory,
    dismissSuggestion,
    handleAddToDictionary,
    handleRemoveFromDictionary,
    userDictionary,
    shouldShowSection,
    getCostInfo,
    setMessage,
    clearMessage
  } = useCheckEngine(
    apiKey,
    selectedModel,
    user?.plan || 'free',
    enabledMainModules,
    docType,
    selectedTone,
    selectedStyle,
    (text, type) => {
      setMessage({ text, type });
      setTimeout(() => clearMessage(), 5000);
    }
  );

  const highlightTimeoutRef = useRef<any>(null);
  const handleHighlight = useCallback((text: string, color: string, position?: number) => {
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    highlightTimeoutRef.current = setTimeout(() => {
      focusInWord(text, color, position);
    }, 150);
  }, []);



  const isPro = user?.plan === 'pro';
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [dismissedNoticeIds, setDismissedNoticeIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('bm_dismissed_notices');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetchActiveNotices(user.plan).then((list) => {
      if (!cancelled) setNotices(list);
    });
    return () => {
      cancelled = true;
    };
  }, [user?.uid, user?.plan]);

  const handleDismissNotice = (id: number) => {
    const next = Array.from(new Set([...dismissedNoticeIds, id]));
    setDismissedNoticeIds(next);
    try {
      localStorage.setItem('bm_dismissed_notices', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const activeNotice = notices.find((n) => dismissedNoticeIds.indexOf(n.id) === -1) || null;

  const [licenseKey, setLicenseKey] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  const handleRedeem = async () => {
    if (!licenseKey.trim()) return;
    setRedeemLoading(true);
    setRedeemError(null);
    try {
      const res = await redeemLicense(user?.token || '', licenseKey);
      if (res.ok) {
        await refreshMe();
        setActiveModal('none');
        setLicenseKey('');
      }
    } catch (err: any) {
      setRedeemError(err.message || 'লাইসেন্স কী রিডিম করা যায়নি।');
    } finally {
      setRedeemLoading(false);
    }
  };

  // Phase 4: Tabs, Rewrite, Draft & AI Chat
  type AppTab = 'checks' | 'rewrite' | 'draft' | 'chat';
  const [currentTab, setCurrentTab] = useState<AppTab>('checks');
  const [isHeaderCollapsed, setIsHeaderCollapsed] = useState(false);
  const lastScrollTopRef = useRef(0);
  const rewrite = useRewriteStudio(apiKey, selectedModel);
  const guided = useGuidedDraft(apiKey, selectedModel, privacyMode);
  const aiChat = useAiChat({
    apiKey,
    selectedModel,
    isPro,
    onRequirePro: () => setActiveModal('licenseRedeem'),
    onRequireApiKey: () => setActiveModal('settings'),
    onShowMessage: (text, type) => {
      setMessage({ text, type });
      setTimeout(() => clearMessage(), 5000);
    },
  });

  // Phase UI-3.2: Controlled Accordion State
  const [openItems, setOpenItems] = useState<string[]>([]);
  const userTouchedAccordionRef = useRef(false);

  // Phase UI-3.3: Pagination State
  const [visibleCounts, setVisibleCounts] = useState<Record<string, number>>({
    spelling: PAGE_SIZE,
    punctuation: PAGE_SIZE,
    mixing: PAGE_SIZE,
    euphony: PAGE_SIZE,
    tone: PAGE_SIZE,
    style: PAGE_SIZE
  });

  // Reset pagination when loading starts
  useEffect(() => {
    if (isLoading) {
      setVisibleCounts({
        spelling: PAGE_SIZE,
        punctuation: PAGE_SIZE,
        mixing: PAGE_SIZE,
        euphony: PAGE_SIZE,
        tone: PAGE_SIZE,
        style: PAGE_SIZE
      });
    }
  }, [isLoading]);

  // Reset expansion state when loading starts
  useEffect(() => {
    if (isLoading) {
      setOpenItems([]);
      userTouchedAccordionRef.current = false;
    }
  }, [isLoading]);

  // Auto-expand sections when new suggestions arrive
  useEffect(() => {
    if (isLoading || userTouchedAccordionRef.current) return;

    const sectionsToOpen: string[] = [];
    if (corrections.length > 0) sectionsToOpen.push('spelling');
    if (punctuationIssues.length > 0) sectionsToOpen.push('punctuation');
    if (languageStyleMixing?.corrections?.length && languageStyleMixing.corrections.length > 0) {
      sectionsToOpen.push('mixing');
    }
    if (euphonyImprovements.length > 0) sectionsToOpen.push('euphony');
    if (toneSuggestions.length > 0) sectionsToOpen.push('tone');
    if (styleSuggestions.length > 0) sectionsToOpen.push('style');
    if (contentAnalysis) sectionsToOpen.push('content');

    setOpenItems(sectionsToOpen);
  }, [
    isLoading,
    corrections.length,
    punctuationIssues.length,
    languageStyleMixing?.corrections?.length,
    euphonyImprovements.length,
    toneSuggestions.length,
    styleSuggestions.length,
    !!contentAnalysis
  ]);

  const handleAccordionToggle = (_e: any, data: { openItems: string[] | string }) => {
    userTouchedAccordionRef.current = true;
    if (Array.isArray(data.openItems)) {
      setOpenItems(data.openItems);
    } else {
      setOpenItems([data.openItems]);
    }
  };

  const selectAppTab = (val: AppTab) => {
    if ((val === 'rewrite' || val === 'draft') && !isPro) {
      setActiveModal('licenseRedeem');
      return;
    }
    setCurrentTab(val);
    if (val === 'chat' && aiChat.messages.length > 0) {
      setIsHeaderCollapsed(true);
    } else if (val !== 'chat') {
      setIsHeaderCollapsed(false);
      lastScrollTopRef.current = 0;
    }
  };

  useEffect(() => {
    if (currentTab === 'chat' && aiChat.messages.length === 1) {
      setIsHeaderCollapsed(true);
    }
  }, [currentTab, aiChat.messages.length]);

  const handlePaneScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const st = e.currentTarget.scrollTop;
    const prev = lastScrollTopRef.current;
    if (st > 36 && st > prev + 6) {
      setIsHeaderCollapsed(true);
    } else if (st < 14 || st < prev - 10) {
      setIsHeaderCollapsed(false);
    }
    lastScrollTopRef.current = st;
  };


  // 1. Loading State (Checking Auth)
  if (authLoading) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div className="loader"></div>
      </div>
    );
  }

  // 2. Unauthenticated State (Show Login)
  if (!user) {
    return (
      <LoginScreen
        onLogin={login}
        onRegister={register}
        isLoading={authSubmitting}
        error={authError}
      />
    );
  }

  // 3. Authenticated State (Show Main App)
  return (
    <div className="app-container">
      {/* Header (Auto-hides smoothly on scroll / active chat) */}
      <div className={`header-section ${isHeaderCollapsed ? 'collapsed' : ''}`}>
        <div className="header-top">
          <button className="menu-btn header-menu-btn" onClick={() => setActiveModal('mainMenu')} aria-label="প্রধান মেনু">
            ☰
          </button>

          <div className="app-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', justifyContent: 'center' }}>
              <img src="/assets/icon-64.png" alt="ভাষা মিত্র লোগো" width={20} height={20} />
              <h1 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>ভাষা মিত্র</h1>
            </div>
            <p>বাংলা বানান পরীক্ষক ও AI সহকারী</p>
          </div>

          {/* User Avatar / Logout */}
          <div className="user-profile" onClick={logout} title="লগআউট করতে ক্লিক করুন">
            {user.photoURL ? (
              <img src={user.photoURL} alt="User" className="user-avatar" />
            ) : (
              <div className="user-avatar-placeholder">
                {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Restore Bar when Header is Auto-Hidden */}
      {isHeaderCollapsed && (
        <div className="collapsed-header-strip">
          <button
            type="button"
            className="collapsed-pill-btn"
            onClick={() => setActiveModal('mainMenu')}
            aria-label="প্রধান মেনু"
          >
            ☰ মেনু
          </button>
          <button
            type="button"
            className="collapsed-pill-btn center"
            onClick={() => setIsHeaderCollapsed(false)}
            title="হেডার দেখান"
          >
            ভাষা মিত্র ▾
          </button>
        </div>
      )}

      <div className="sticky-top glass-panel">
        {/* 4-Column Compact Pill Tab Bar */}
        <div className="bm-pill-tabs" role="tablist" aria-label="প্রধান ট্যাবসমূহ">
          {[
            { id: 'checks' as AppTab, label: 'পরীক্ষা', icon: <Search16Regular />, proOnly: false },
            { id: 'rewrite' as AppTab, label: 'রিরাইট', icon: <Sparkle16Regular />, proOnly: true },
            { id: 'draft' as AppTab, label: 'লিখে দিন', icon: <DocumentText16Regular />, proOnly: true },
            { id: 'chat' as AppTab, label: 'এআই চ্যাট', icon: <Chat16Regular />, proOnly: true },
          ].map((tab) => {
            const active = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`bm-pill-tab ${active ? 'active' : ''}`}
                onClick={() => selectAppTab(tab.id)}
              >
                <span className="bm-pill-icon">{tab.icon}</span>
                <span className="bm-pill-label">{tab.label}</span>
                {tab.proOnly && !isPro && <span className="bm-pro-dot">PRO</span>}
              </button>
            );
          })}
        </div>

        {/* Action Bar (Only rendered when needed so Draft & Chat save full height) */}
        {(currentTab === 'checks' || currentTab === 'rewrite') && (
          <div className="sticky-action-bar glass-panel">
            {currentTab === 'checks' ? (
            <div className="action-row">
              {!isLoading ? (
                <Button
                  appearance="primary"
                  icon={<PlayRegular />}
                  onClick={checkSpelling}
                  disabled={isLoading}
                  style={{ flex: 1, fontWeight: 'bold' }}
                  size="small"
                >
                  পরীক্ষা শুরু করুন
                </Button>
              ) : (
                <Button
                  appearance="primary"
                  icon={<StopRegular />}
                  onClick={stopRun}
                  style={{ flex: 1, fontWeight: 'bold', backgroundColor: tokens.colorPaletteRedBackground3 }}
                  size="small"
                >
                  থামিয়ে দিন
                </Button>
              )}
              <div className="action-stats">
                <Text size={100} weight="semibold">খরচ:</Text>
                {(() => {
                  const costInfo = getCostInfo(inputMeta.wordCount, inputMeta.source === 'body');
                  const label = costInfo.hint === 'High' ? 'বেশি' : costInfo.hint === 'Med' ? 'মাঝারি' : 'কম';
                  const color = costInfo.hint === 'High' ? 'danger' : costInfo.hint === 'Med' ? 'warning' : 'success';
                  return (
                    <Badge appearance="filled" color={color} size="small">
                      {label}
                    </Badge>
                  );
                })()}
                <Text size={100} style={{ opacity: 0.8 }}>| কল: {getCostInfo(inputMeta.wordCount, inputMeta.source === 'body').calls}</Text>
              </div>
            </div>
          ) : currentTab === 'rewrite' ? (
            <div className="action-row">
              {!rewrite.isRunning ? (
                <Button
                  appearance="primary"
                  icon={<Sparkle16Regular />}
                  onClick={rewrite.generatePreview}
                  style={{ flex: 1, fontWeight: 'bold' }}
                  size="small"
                >
                  রিরাইট প্রিভিউ
                </Button>
              ) : (
                <Button
                  appearance="primary"
                  icon={<Dismiss16Regular />}
                  onClick={rewrite.stopRun}
                  style={{ flex: 1, fontWeight: 'bold', backgroundColor: tokens.colorPaletteRedBackground3 }}
                  size="small"
                >
                  থামিয়ে দিন
                </Button>
              )}
              {rewrite.isRunning && (
                <div className="action-stats">
                  <Text size={100}>{rewrite.progressText}</Text>
                </div>
              )}
            </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Selection Tags (Only show in Checks tab) */}
      {activeNotice && (
        <NoticeBanner notice={activeNotice} onDismiss={handleDismissNotice} />
      )}

      {
        currentTab === 'checks' && (selectedTone || selectedStyle !== 'none' || docType !== 'generic') && (
          <div className="selection-display">
            {selectedTone && (
              <span className="selection-tag tone-tag glass-banner">
                {getToneName(selectedTone)} <button onClick={() => setSelectedTone('')} aria-label="রিমুভ করুন">✕</button>
              </span>
            )}

            {selectedStyle !== 'none' && (
              <span className="selection-tag style-tag glass-banner">
                <Book16Regular style={{ marginRight: '4px' }} />
                {selectedStyle === 'sadhu' ? 'সাধু' : 'চলিত'}{' '}
                <button onClick={() => setSelectedStyle('none')} aria-label="রিমুভ করুন">✕</button>
              </span>
            )}

            {docType && (
              <span className="selection-tag doc-type-tag glass-banner">
                <Folder16Regular style={{ marginRight: '4px' }} />
                {getDocTypeLabel(docType)} <button onClick={() => setDocType('generic')} aria-label="রিমুভ করুন">✕</button>
              </span>
            )}
          </div>
        )
      }

      {/* Content Area */}
      <div
        className={`content-area ${currentTab === 'chat' ? 'chat-mode' : ''}`}
        onScroll={currentTab === 'chat' ? undefined : handlePaneScroll}
      >
        <div key={currentTab} className={`tab-panel-slide ${currentTab === 'chat' ? 'chat-fill' : ''}`}>
        {currentTab === 'checks' ? (
          <>
            <div style={{ marginBottom: '16px' }}>
              <CheckPanel
                wordCount={inputMeta.wordCount}
                source={inputMeta.source}
                
                selectedTone={selectedTone}
                setSelectedTone={setSelectedTone}
                selectedStyle={selectedStyle}
                setSelectedStyle={setSelectedStyle}
                
                isPro={isPro}
                onRequirePro={() => setActiveModal('licenseRedeem')}
              />
            </div>

            {isLoading && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px' }} className="animate-slide-up">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <div className="loader"></div>
                  <Text size={200} weight="semibold" style={{ color: tokens.colorBrandForeground1 }}>{loadingText}</Text>
                </div>
                {[1, 2, 3].map((i) => (
                  <Card key={i} style={{ padding: '16px', borderColor: tokens.colorNeutralStroke2 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <BMSkeleton width="40%" height="16px" />
                      <BMSkeleton width="100%" height="12px" />
                      <BMSkeleton width="85%" height="12px" />
                      <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                        <BMSkeleton width="70px" height="28px" />
                        <BMSkeleton width="55px" height="28px" />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {message && <div className={`message-box ${message.type} glass-banner`}>{message.text}</div>}

            {!isLoading && stats.totalWords === 0 && !message && (
              <div className="empty-state animate-slide-up">
                <div style={{ fontSize: '40px', marginBottom: '12px' }}>
                  <Sparkle16Regular />
                </div>
                <p>স্বাগতম, {user.displayName?.split(' ')[0] || 'ব্যবহারকারী'}!</p>
                {!apiKey ? (
                  <div style={{ marginTop: '15px' }}>
                    <p style={{ fontSize: '11px', color: '#6b7280', marginBottom: '10px' }}>
                      পরিষেবাটি ব্যবহার করতে আপনার একটি এপিআই কী (API Key) প্রয়োজন।
                    </p>
                    <Button
                      appearance="primary"
                      size="small"
                      onClick={() => window.open('https://aistudio.google.com/app/apikey', '_blank')}
                    >
                      এপিআই কী তৈরি করুন
                    </Button>
                  </div>
                ) : (
                  <p style={{ fontSize: '11px', marginTop: '5px' }}>
                    সাজেশন পেতে টেক্সট সিলেক্ট করে 'পরীক্ষা করুন' চাপুন
                  </p>
                )}
              </div>
            )}

            {!isLoading &&
              stats.totalWords > 0 &&
              corrections.length === 0 &&
              punctuationIssues.length === 0 &&
              euphonyImprovements.length === 0 &&
              toneSuggestions.length === 0 &&
              styleSuggestions.length === 0 &&
              !contentAnalysis &&
              !languageStyleMixing &&
              !message && (
              <EmptyState />
            )}

            {/* Stats */}
            {stats.totalWords > 0 && (
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="val" style={{ color: '#667eea' }}>
                    {stats.totalWords}
                  </div>
                  <div className="lbl">শব্দ</div>
                </div>
                <div className="stat-card">
                  <div className="val" style={{ color: '#dc2626' }}>
                    {stats.errorCount}
                  </div>
                  <div className="lbl">ভুল</div>
                </div>
                <div className="stat-card">
                  <div className="val" style={{ color: '#16a34a' }}>
                    {stats.accuracy}%
                  </div>
                  <div className="lbl">শুদ্ধতা</div>
                </div>
              </div>
            )}

            {/* Accordion Container for all suggestion sections */}
            <Accordion
              multiple
              collapsible
              openItems={openItems}
              onToggle={handleAccordionToggle}
            >
              {/* Content Analysis */}
              {contentAnalysis && shouldShowSection('content') && (
                <AccordionItem value="content">
                  <AccordionHeader>📋 কনটেন্ট বিশ্লেষণ</AccordionHeader>
                  <AccordionPanel>
                    <div className="analysis-card content-analysis">
                      <h3>{contentAnalysis.contentType}</h3>
                      <p>{contentAnalysis.description}</p>
                    </div>

                    {contentAnalysis.missingElements?.length ? (
                      <div className="analysis-card missing-analysis">
                        <h3>⚠️ যা যোগ করুন</h3>
                        <ul>
                          {contentAnalysis.missingElements.map((e, i) => (
                            <li key={i}>{e}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {contentAnalysis.suggestions?.length ? (
                      <div className="analysis-card suggestion-analysis">
                        <h3>💡 উন্নতির পরামর্শ</h3>
                        <ul>
                          {contentAnalysis.suggestions.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </AccordionPanel>
                </AccordionItem>
              )}

              {/* Spelling */}
              {corrections.length > 0 && shouldShowSection('spelling') && (
                <AccordionItem value="spelling">
                  <AccordionHeader>
                    📝 বানান ভুল
                    <CounterBadge count={corrections.length} appearance="filled" color="danger" size="small" style={{ marginLeft: '8px' }} />
                  </AccordionHeader>
                  <AccordionPanel>
                    {corrections.length > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
                        <Button
                          size="small"
                          appearance="secondary"
                          icon={<Checkmark16Regular />}
                          onClick={() => applyAllInCategory('spelling')}
                        >
                          সবগুলো প্রয়োগ করুন ({corrections.length})
                        </Button>
                      </div>
                    )}
                    {corrections.slice(0, visibleCounts.spelling).map((c, i) => (
                      <SuggestionCard
                        key={`spelling-${i}`}
                        type="spelling"
                        data={c}
                        onDismiss={() => dismissSuggestion('spelling', c.wrong)}
                        onHighlight={handleHighlight}
                        onReplace={handleReplace}
                        onManualReplace={handleManualReplace}
                        onAddToDictionary={handleAddToDictionary}
                      />
                    ))}
                    {corrections.length > visibleCounts.spelling && (
                      <div className="load-more-container" style={{ padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <Text size={100} style={{ opacity: 0.7 }}>
                          দেখানো হচ্ছে {visibleCounts.spelling}/{corrections.length}
                        </Text>
                        <Button
                          appearance="subtle"
                          size="small"
                          onClick={() => setVisibleCounts(prev => ({ ...prev, spelling: prev.spelling + PAGE_SIZE }))}
                        >
                          আরও দেখুন (+{Math.min(PAGE_SIZE, corrections.length - visibleCounts.spelling)})
                        </Button>
                      </div>
                    )}
                  </AccordionPanel>
                </AccordionItem>
              )}

              {/* Tone */}
              {toneSuggestions.length > 0 && shouldShowSection('tone') && (
                <AccordionItem value="tone">
                  <AccordionHeader>
                    💬 টোন রূপান্তর
                    <Badge appearance="tint" color="important" size="small" style={{ marginLeft: '8px' }}>{getToneName(selectedTone)}</Badge>
                  </AccordionHeader>
                  <AccordionPanel>
                    {toneSuggestions.slice(0, visibleCounts.tone).map((t, i) => (
                      <SuggestionCard
                        key={`tone-${i}`}
                        type="tone"
                        data={t}
                        onDismiss={() => dismissSuggestion('tone', t.current)}
                        onHighlight={handleHighlight}
                        onReplace={handleReplace}
                        onManualReplace={handleManualReplace}
                      />
                    ))}
                    {toneSuggestions.length > visibleCounts.tone && (
                      <div className="load-more-container" style={{ padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <Text size={100} style={{ opacity: 0.7 }}>
                          দেখানো হচ্ছে {visibleCounts.tone}/{toneSuggestions.length}
                        </Text>
                        <Button
                          appearance="subtle"
                          size="small"
                          onClick={() => setVisibleCounts(prev => ({ ...prev, tone: prev.tone + PAGE_SIZE }))}
                        >
                          আরও দেখুন (+{Math.min(PAGE_SIZE, toneSuggestions.length - visibleCounts.tone)})
                        </Button>
                      </div>
                    )}
                  </AccordionPanel>
                </AccordionItem>
              )}

              {/* Style */}
              {styleSuggestions.length > 0 && shouldShowSection('style') && (
                <AccordionItem value="style">
                  <AccordionHeader>📝 ভাষারীতি</AccordionHeader>
                  <AccordionPanel>
                    {styleSuggestions.slice(0, visibleCounts.style).map((s, i) => (
                      <SuggestionCard
                        key={`style-${i}`}
                        type="style"
                        data={s}
                        onDismiss={() => dismissSuggestion('style', s.current)}
                        onHighlight={handleHighlight}
                        onReplace={handleReplace}
                        onManualReplace={handleManualReplace}
                      />
                    ))}
                    {styleSuggestions.length > visibleCounts.style && (
                      <div className="load-more-container" style={{ padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <Text size={100} style={{ opacity: 0.7 }}>
                          দেখানো হচ্ছে {visibleCounts.style}/{styleSuggestions.length}
                        </Text>
                        <Button
                          appearance="subtle"
                          size="small"
                          onClick={() => setVisibleCounts(prev => ({ ...prev, style: prev.style + PAGE_SIZE }))}
                        >
                          আরও দেখুন (+{Math.min(PAGE_SIZE, styleSuggestions.length - visibleCounts.style)})
                        </Button>
                      </div>
                    )}
                  </AccordionPanel>
                </AccordionItem>
              )}

              {/* Mixing */}
              {languageStyleMixing?.detected &&
                selectedStyle === 'none' &&
                shouldShowSection('mixing') && (
                  <AccordionItem value="mixing">
                    <AccordionHeader>
                      🔄 সাধু/চলিত মিশ্রণ
                      <CounterBadge count={languageStyleMixing.corrections?.length || 0} appearance="filled" color="brand" size="small" style={{ marginLeft: '8px' }} />
                    </AccordionHeader>
                    <AccordionPanel>
                      {languageStyleMixing.corrections && languageStyleMixing.corrections.length > 1 && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
                          <Button
                            size="small"
                            appearance="secondary"
                            icon={<Checkmark16Regular />}
                            onClick={() => applyAllInCategory('mixing')}
                          >
                            সবগুলো প্রয়োগ করুন ({languageStyleMixing.corrections.length})
                          </Button>
                        </div>
                      )}
                      {languageStyleMixing.corrections?.slice(0, visibleCounts.mixing).map((c: any, i: number) => (
                        <SuggestionCard
                          key={`mixing-${i}`}
                          type="mixing"
                          data={c}
                          onDismiss={() => dismissSuggestion('mixing', c.current)}
                          onHighlight={handleHighlight}
                          onReplace={handleReplace}
                          onManualReplace={handleManualReplace}
                        />
                      ))}
                      {languageStyleMixing.corrections && languageStyleMixing.corrections.length > visibleCounts.mixing && (
                        <div className="load-more-container" style={{ padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                          <Text size={100} style={{ opacity: 0.7 }}>
                            দেখানো হচ্ছে {visibleCounts.mixing}/{languageStyleMixing.corrections.length}
                          </Text>
                          <Button
                            appearance="subtle"
                            size="small"
                            onClick={() => setVisibleCounts(prev => ({ ...prev, mixing: prev.mixing + PAGE_SIZE }))}
                          >
                            আরও দেখুন (+{Math.min(PAGE_SIZE, languageStyleMixing.corrections.length - visibleCounts.mixing)})
                          </Button>
                        </div>
                      )}
                    </AccordionPanel>
                  </AccordionItem>
                )}

              {/* Punctuation */}
              {punctuationIssues.length > 0 && shouldShowSection('punctuation') && (
                <AccordionItem value="punctuation">
                  <AccordionHeader>
                    🔤 বিরামচিহ্ন
                    <CounterBadge count={punctuationIssues.length} appearance="filled" color="important" size="small" style={{ marginLeft: '8px' }} />
                  </AccordionHeader>
                  <AccordionPanel>
                    {punctuationIssues.length > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
                        <Button
                          size="small"
                          appearance="secondary"
                          icon={<Checkmark16Regular />}
                          onClick={() => applyAllInCategory('punctuation')}
                        >
                          সবগুলো প্রয়োগ করুন ({punctuationIssues.length})
                        </Button>
                      </div>
                    )}
                    {punctuationIssues.slice(0, visibleCounts.punctuation).map((p, i) => (
                      <SuggestionCard
                        key={`punct-${i}`}
                        type="punctuation"
                        data={p}
                        onDismiss={() => dismissSuggestion('punct', p.currentSentence)}
                        onHighlight={handleHighlight}
                        onReplace={handleReplace}
                        onManualReplace={handleManualReplace}
                      />
                    ))}
                    {punctuationIssues.length > visibleCounts.punctuation && (
                      <div className="load-more-container" style={{ padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <Text size={100} style={{ opacity: 0.7 }}>
                          দেখানো হচ্ছে {visibleCounts.punctuation}/{punctuationIssues.length}
                        </Text>
                        <Button
                          appearance="subtle"
                          size="small"
                          onClick={() => setVisibleCounts(prev => ({ ...prev, punctuation: prev.punctuation + PAGE_SIZE }))}
                        >
                          আরও দেখুন (+{Math.min(PAGE_SIZE, punctuationIssues.length - visibleCounts.punctuation)})
                        </Button>
                      </div>
                    )}
                  </AccordionPanel>
                </AccordionItem>
              )}

              {/* Euphony */}
              {euphonyImprovements.length > 0 && shouldShowSection('euphony') && (
                <AccordionItem value="euphony">
                  <AccordionHeader>
                    🎵 শ্রুতিমধুরতা
                    <CounterBadge count={euphonyImprovements.length} appearance="filled" color="brand" size="small" style={{ marginLeft: '8px' }} />
                  </AccordionHeader>
                  <AccordionPanel>
                    {euphonyImprovements.slice(0, visibleCounts.euphony).map((e, i) => (
                      <SuggestionCard
                        key={`euphony-${i}`}
                        type="euphony"
                        data={e}
                        onDismiss={() => dismissSuggestion('euphony', e.current)}
                        onHighlight={handleHighlight}
                        onReplace={handleReplace}
                        onManualReplace={handleManualReplace}
                        onAddToDictionary={handleAddToDictionary}
                      />
                    ))}
                    {euphonyImprovements.length > visibleCounts.euphony && (
                      <div className="load-more-container" style={{ padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <Text size={100} style={{ opacity: 0.7 }}>
                          দেখানো হচ্ছে {visibleCounts.euphony}/{euphonyImprovements.length}
                        </Text>
                        <Button
                          appearance="subtle"
                          size="small"
                          onClick={() => setVisibleCounts(prev => ({ ...prev, euphony: prev.euphony + PAGE_SIZE }))}
                        >
                          আরও দেখুন (+{Math.min(PAGE_SIZE, euphonyImprovements.length - visibleCounts.euphony)})
                        </Button>
                      </div>
                    )}
                  </AccordionPanel>
                </AccordionItem>
              )}
            </Accordion>
          </>
        ) : currentTab === 'rewrite' ? (
          <RewriteStudioPanel
            isRunning={rewrite.isRunning}
            message={rewrite.message}
            rewrittenText={rewrite.rewrittenText}
            notes={rewrite.notes}
            warnings={rewrite.warnings}
            showConfirmDialog={rewrite.showConfirmDialog}
            setShowConfirmDialog={rewrite.setShowConfirmDialog}
            confirmWords={rewrite.confirmWords}
            onConfirmProceed={rewrite.onConfirmProceed}
            intensity={rewrite.intensity}
            setIntensity={rewrite.setIntensity}
            preserveMeaning={rewrite.preserveMeaning}
            setPreserveMeaning={rewrite.setPreserveMeaning}
            preserveEntities={rewrite.preserveEntities}
            setPreserveEntities={rewrite.setPreserveEntities}
            onReplace={rewrite.applyReplace}
            onInsertBelow={rewrite.applyInsertBelow}
            onCopy={rewrite.copyToClipboard}
          />
        ) : currentTab === 'draft' ? (
          <GuidedDraftPanel {...guided} />
        ) : (
          <AiChatPanel
            isPro={isPro}
            hasApiKey={Boolean(apiKey)}
            onRequirePro={() => setActiveModal('licenseRedeem')}
            onOpenSettings={() => setActiveModal('settings')}
            messages={aiChat.messages}
            inputValue={aiChat.inputValue}
            setInputValue={aiChat.setInputValue}
            isSending={aiChat.isSending}
            autoWriteToWord={aiChat.autoWriteToWord}
            setAutoWriteToWord={aiChat.setAutoWriteToWord}
            includeSelection={aiChat.includeSelection}
            onToggleSelection={aiChat.toggleIncludeSelection}
            onRefreshSelection={aiChat.attachWordSelection}
            attachedSelectionText={aiChat.attachedSelectionText}
            rollingSummary={aiChat.rollingSummary}
            showLongChatBanner={aiChat.showLongChatBanner}
            onSendMessage={aiChat.sendMessage}
            onStopGeneration={aiChat.stopGeneration}
            onInsertDraft={(msgId, mode) => aiChat.insertDraftToWord(msgId, mode)}
            onCopyDraft={aiChat.copyDraft}
            onResetChat={aiChat.resetChat}
          />
        )}
        </div>
      </div>

      {/* Footer (Hidden during Chat so composer fits cleanly at bottom) */}
      {currentTab !== 'chat' && (
        <div className="footer">
          <p>Developed by: হিমাদ্রি বিশ্বাস</p>
        </div>
      )}

      {/* ============ MODALS ============ */}

      {/* Dictionary Panel */}
      {
        activeModal === 'dictionary' && (
          <DictionaryPanel
            words={userDictionary}
            onRemove={handleRemoveFromDictionary}
            onClose={() => setActiveModal('none')}
          />
        )
      }

      {/* Main Menu */}
      {
        activeModal === 'mainMenu' && (
          <div className="modal-overlay" onClick={() => setActiveModal('none')}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header menu-header">
                <h3>☰ মেনু</h3>
                <button onClick={() => setActiveModal('none')} aria-label="বন্ধ করুন">✕</button>
              </div>

              <div className="modal-body">
                {/* Profile Info in Menu */}
                <div
                  className="menu-profile-info"
                  style={{
                    marginBottom: '15px',
                    padding: '10px',
                    background: '#f3f4f6',
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}
                >
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="User" className="user-avatar" style={{ width: '30px', height: '30px' }} />
                  ) : (
                    <div className="user-avatar-placeholder" style={{ width: '30px', height: '30px', fontSize: '14px' }}>
                      {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                    </div>
                  )}

                  <div>
                    <div style={{ fontWeight: 'bold', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      {user.displayName}
                      {isPro && <Badge appearance="filled" color="brand" size="tiny">PRO</Badge>}
                    </div>
                    <div style={{ fontSize: '10px', color: '#6b7280' }}>
                      {user.email} • {isPro ? 'Pro Plan' : 'Free Plan'}
                    </div>
                  </div>
                </div>

                {!isPro && (
                  <Button
                    appearance="primary"
                    size="small"
                    icon={<Sparkle16Regular />}
                    onClick={() => setActiveModal('licenseRedeem')}
                    style={{ width: '100%', marginBottom: '15px', background: tokens.colorBrandBackground }}
                  >
                    প্রো ভার্সনে আপগ্রেড করুন
                  </Button>
                )}

                <div className="option-item" onClick={() => setActiveModal('dictionary')}>
                  <div className="opt-icon"><Book16Regular /></div>
                  <div>
                    <div className="opt-title">আমার ডিকশনারি</div>
                    <div className="opt-desc">আপনার সেভ করা শব্দ দেখুন</div>
                  </div>
                </div>

                <div className="option-item" onClick={() => setActiveModal('bijoyConverter')}>
                  <div className="opt-icon"><ArrowSync16Regular /></div>
                  <div>
                    <div className="opt-title">বিজয় ↔ ইউনিকোড</div>
                    <div className="opt-desc">SutonnyMJ থেকে ইউনিকোড রূপান্তর</div>
                  </div>
                </div>

                <div className="option-item" onClick={() => setActiveModal('settings')}>
                  <div className="opt-icon"><Settings16Regular /></div>
                  <div>
                    <div className="opt-title">সেটিংস</div>
                  </div>
                </div>

                <div className="option-item" onClick={() => setActiveModal('instructions')}>
                  <div className="opt-icon"><QuestionCircle16Regular /></div>
                  <div>
                    <div className="opt-title">নির্দেশিকা</div>
                  </div>
                </div>

                <div className="option-item" onClick={() => setActiveModal('feedback')}>
                  <div className="opt-icon"><Comment16Regular /></div>
                  <div>
                    <div className="opt-title">ভুল শব্দ / বাগ রিপোর্ট</div>
                    <div className="opt-desc">মতামত বা ভুল বানান জানান</div>
                  </div>
                </div>

                <button
                  onClick={logout}
                  className="btn-primary-full"
                  style={{ marginTop: '10px', background: '#ef4444' }}
                >
                  লগ আউট
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* Settings Modal */}
      {activeModal === 'settings' && (
        <SettingsModal
          onClose={() => setActiveModal('none')}
          onShowMessage={(text, type) => {
            setMessage({ text, type });
            setTimeout(() => clearMessage(), 5000);
          }}
        />
      )}

      {/* Bijoy Converter Modal */}
      {activeModal === 'bijoyConverter' && (
        <BijoyConverterModal
          isPro={isPro}
          onRequirePro={() => setActiveModal('licenseRedeem')}
          onClose={() => setActiveModal('none')}
          onShowMessage={(text, type) => {
            setMessage({ text, type });
            setTimeout(() => clearMessage(), 5000);
          }}
        />
      )}

      {/* Feedback Modal */}
      {activeModal === 'feedback' && (
        <FeedbackModal
          userEmail={user?.email}
          userToken={user?.token}
          onClose={() => setActiveModal('none')}
          onShowMessage={(text, type) => {
            setMessage({ text, type });
            setTimeout(() => clearMessage(), 5000);
          }}
        />
      )}

      {/* Instructions Modal */}
      {
        activeModal === 'instructions' && (
          <div className="modal-overlay" onClick={() => setActiveModal('none')}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header instructions-header">
                <h3><QuestionCircle16Regular style={{ marginRight: '8px' }} /> নির্দেশিকা</h3>
                <button onClick={() => setActiveModal('none')}>✕</button>
              </div>

              <div className="modal-body">
                <p>
                  ১. সেটিংস থেকে API Key দিন।
                  <br />
                  ২. টেক্সট সিলেক্ট করুন।
                  <br />
                  ৩. পরীক্ষা করুন বাটনে ক্লিক করুন।
                </p>
              </div>
            </div>
          </div>
        )
      }

      {/* Tone Modal */}
      {
        activeModal === 'tone' && (
          <div className="modal-overlay" onClick={() => setActiveModal('none')}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header tone-header">
                <h3><Chat16Regular style={{ marginRight: '8px' }} /> টোন</h3>
                <button onClick={() => setActiveModal('none')}>✕</button>
              </div>

              <div className="modal-body">
                {TONE_OPTIONS.map((opt) => (
                  <div
                    key={opt.id}
                    className={`option-item ${selectedTone === opt.id ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedTone(opt.id);
                      setActiveModal('none');
                    }}
                  >
                    <div className="opt-icon">{opt.icon}</div>
                    <div>
                      <div className="opt-title">{opt.title}</div>
                      <div className="opt-desc">{opt.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      }

      {/* Style Modal */}
      {
        activeModal === 'style' && (
          <div className="modal-overlay" onClick={() => setActiveModal('none')}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header style-header">
                <h3><Comment16Regular style={{ marginRight: '8px' }} /> ভাষারীতি</h3>
                <button onClick={() => setActiveModal('none')}>✕</button>
              </div>

              <div className="modal-body">
                {STYLE_OPTIONS.map((opt) => (
                  <div
                    key={opt.id}
                    className={`option-item ${selectedStyle === opt.id ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedStyle(opt.id);
                      setActiveModal('none');
                    }}
                  >
                    <div className="opt-icon">{opt.icon}</div>
                    <div>
                      <div className="opt-title">{opt.title}</div>
                      <div className="opt-desc">{opt.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      }

      {/* DocType Modal */}
      {
        activeModal === 'doctype' && (
          <div className="modal-overlay" onClick={() => setActiveModal('none')}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header style-header">
                <h3><Folder16Regular style={{ marginRight: '8px' }} /> ডকুমেন্ট টাইপ</h3>
                <button onClick={() => setActiveModal('none')}>✕</button>
              </div>

              <div className="modal-body">
                {(['generic', 'academic', 'official', 'marketing', 'social'] as const).map((dt) => (
                  <div
                    key={dt}
                    className={`option-item ${docType === dt ? 'selected' : ''}`}
                    onClick={() => {
                      setDocType(dt);
                      setActiveModal('none');
                    }}
                  >
                    <div className="opt-icon"><Folder16Regular /></div>
                    <div>
                      <div className="opt-title">{getDocTypeLabel(dt)}</div>
                      <div className="opt-desc">{DOC_TYPE_CONFIG[dt].description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      }

      {/* License Redeem Modal */}
      {
        activeModal === 'licenseRedeem' && (
          <div className="modal-overlay" onClick={() => setActiveModal('none')}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header settings-header" style={{ background: tokens.colorBrandBackground }}>
                <h3 style={{ color: '#fff' }}><Sparkle16Regular style={{ marginRight: '8px' }} /> প্রো ভার্সন আনলক করুন</h3>
                <button onClick={() => setActiveModal('none')} style={{ color: '#fff' }}>✕</button>
              </div>

              <div className="modal-body" style={{ padding: '20px', textAlign: 'center' }}>
                <div style={{ marginBottom: '20px' }}>
                  <Text size={300} weight="semibold">প্রো ভার্সনের সুবিধাসমূহ:</Text>
                  <ul style={{ textAlign: 'left', fontSize: '13px', marginTop: '10px', color: '#444' }}>
                    <li>✅ এআই চ্যাট সহকারী (ডকুমেন্ট পড়ে লেখা ও সরাসরি Word-এ ইনসার্ট)</li>
                    <li>✅ সম্পূর্ণ Word ফাইল (ফরম্যাটিং-সহ) বিজয় ↔ ইউনিকোড কনভার্টার</li>
                    <li>✅ বিরামচিহ্ন, সাধু/চলিত মিশ্রণ, শ্রুতিমধুরতা ও কনটেন্ট বিশ্লেষণ</li>
                    <li>✅ রিরাইট স্টুডিও (পুরো প্যারাগ্রাফ রিরাইট) ও ১১৫+ গাইডেড ড্রাফট</li>
                  </ul>
                </div>

                <label style={{ display: 'block', textAlign: 'left', marginBottom: '8px', fontSize: '12px' }}>লাইসেন্স কী লিখুন:</label>
                <Input
                  value={licenseKey}
                  onChange={(_, data) => setLicenseKey(data.value)}
                  placeholder="BM-PRO-XXXX-XXXX"
                  style={{ width: '100%', marginBottom: '10px' }}
                />

                {redeemError && (
                  <div style={{ color: '#ef4444', fontSize: '11px', marginBottom: '10px' }}>{redeemError}</div>
                )}

                <Button
                  appearance="primary"
                  onClick={handleRedeem}
                  disabled={redeemLoading || !licenseKey.trim()}
                  style={{ width: '100%', padding: '12px' }}
                >
                  {redeemLoading ? 'যাচাই করা হচ্ছে...' : 'অ্যাক্টিভেট করুন'}
                </Button>

                <p style={{ fontSize: '11px', marginTop: '15px', color: '#666' }}>
                  কী নেই? <a href="https://bhashamitra.top/buy" target="_blank" style={{ color: tokens.colorBrandForeground1 }}>এখান থেকে সংগ্রহ করুন</a>
                </p>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
}

export default App;