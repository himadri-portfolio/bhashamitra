import { useState, useEffect, useRef, useCallback } from 'react';
import { officeStorage } from '@/utils/officeStorage';
import { listGeminiModels } from '@/services/api';

const MODELS_CACHE_KEY = 'bm_supported_models';
const MODELS_CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours
import { DocType } from '@/prompts/core';
import type { CheckId } from '@/checks/types';
import type { ModalType } from '@/types';

export const RECOMMENDED_MODELS = [
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3-pro-preview',
  'gemini-2.5-pro'
];

export const useSettings = () => {
  const [apiKey, setApiKey] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash');
  const [persistApiKey, setPersistApiKey] = useState(false);
  const [modelsStatus, setModelsStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [supportedModels, setSupportedModels] = useState<any[]>([
    { id: 'gemini-2.5-flash', displayName: 'Gemini 2.5 Flash' },
    { id: 'gemini-2.5-flash-lite', displayName: 'Gemini 2.5 Flash Lite' },
    { id: 'gemini-2.0-flash', displayName: 'Gemini 2.0 Flash' }
  ]);
  const [isRefreshingModels, setIsRefreshingModels] = useState(false);
  const [showAdvancedModels, setShowAdvancedModels] = useState(false);
  const [modelSearchFilter, setModelSearchFilter] = useState('');
  const [privacyMode, setPrivacyMode] = useState<boolean>(false);
  const [docType, setDocType] = useState<DocType>('generic');
  
  const [enabledMainModules, setEnabledMainModules] = useState<Record<CheckId, boolean>>({
    spelling: true,
    punctuation: true,
    mixing: true,
    euphony: true,
    tone: false,
    style: false,
    content: false
  });

  const [selectedTone, setSelectedTone] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<'none' | 'sadhu' | 'cholito'>('none');
  const [activeModal, setActiveModal] = useState<ModalType>('none');

  const autoRefreshDoneRef = useRef(false);

  const refreshModelsSilent = useCallback(async (keyToUse: string) => {
    if (!keyToUse) return;
    try {
      const models = await listGeminiModels(keyToUse);
      if (models && models.length > 0) {
        setSupportedModels(models);
        setModelsStatus('ready');
        await officeStorage.setItem(MODELS_CACHE_KEY, JSON.stringify({
          list: models,
          timestamp: Date.now()
        }));
      }
    } catch (e) {
      console.error('Silent model refresh failed:', e);
    }
  }, []);

  // Load settings from storage
  useEffect(() => {
    const loadSettings = async () => {
      const keys = ['gemini_api_key', 'gemini_model', 'persist_api_key', 'privacy_mode', 'doc_type'];
      const [storedKey, storedModel, storedPersist, storedPrivacy, storedDocType, storedTone, storedStyle] = await Promise.all(keys.concat(['tone', 'style']).map(k => officeStorage.getItem(k)));

      const isPersistEnabled = storedPersist === 'true';
      setPersistApiKey(isPersistEnabled);
      setPrivacyMode(storedPrivacy === 'true');
      if (storedDocType) setDocType(storedDocType as DocType);
      if (storedTone) setSelectedTone(storedTone);
      if (storedStyle) setSelectedStyle(storedStyle as 'none' | 'sadhu' | 'cholito');

      let finalKey = '';
      if (isPersistEnabled && storedKey) {
        finalKey = storedKey;
      }
      if (finalKey) setApiKey(finalKey);

      let modelToSet = storedModel || 'gemini-2.5-flash';
      modelToSet = modelToSet.replace(/^models\//, '');
      // Legacy fixes
      if (modelToSet === 'gemini-3.0-flash-preview') modelToSet = 'gemini-3-flash-preview';
      if (modelToSet === 'gemini-3.0-pro-preview') modelToSet = 'gemini-3-pro-preview';
      setSelectedModel(modelToSet);

      const cachedModelsStr = await officeStorage.getItem(MODELS_CACHE_KEY);
      let needsRefresh = true;

      if (cachedModelsStr) {
        try {
          const { list, timestamp } = JSON.parse(cachedModelsStr);
          if (Date.now() - timestamp < MODELS_CACHE_TTL) {
            setSupportedModels(list);
            setModelsStatus('ready');
            needsRefresh = false;
          }
        } catch (e) {
          console.error('Failed to parse cached models:', e);
        }
      }

      if (finalKey && needsRefresh && !autoRefreshDoneRef.current) {
        autoRefreshDoneRef.current = true;
        refreshModelsSilent(finalKey);
      } else if (!needsRefresh) {
        setModelsStatus('ready');
      } else {
        setModelsStatus('idle');
      }
    };
    loadSettings();
  }, [refreshModelsSilent]);

  const saveSettings = async (newKey: string, newModel: string, persist: boolean, newPrivacy: boolean) => {
    setApiKey(newKey);
    setSelectedModel(newModel);
    setPersistApiKey(persist);
    setPrivacyMode(newPrivacy);

    if (persist) {
      await officeStorage.setItem('gemini_api_key', newKey);
      await officeStorage.setItem('persist_api_key', 'true');
    } else {
      await officeStorage.removeItem('gemini_api_key');
      await officeStorage.setItem('persist_api_key', 'false');
    }

    if (newModel) {
      await officeStorage.setItem('gemini_model', newModel);
    }
    
    await officeStorage.setItem('privacy_mode', newPrivacy ? 'true' : 'false');
    
    // Refresh models if needed
    if (newKey && newKey !== apiKey) {
        refreshModels(newKey);
    }
  };

  const clearStoredApiKey = async () => {
      await officeStorage.removeItem('gemini_api_key');
      setApiKey('');
      setPersistApiKey(false);
      await officeStorage.setItem('persist_api_key', 'false');
  }

  const togglePrivacyMode = async (forceValue?: boolean) => {
    const newValue = forceValue !== undefined ? forceValue : !privacyMode;
    setPrivacyMode(newValue);
  };

  const refreshModels = async (keyToUse: string = apiKey) => {
    if (!keyToUse) return;
    setIsRefreshingModels(true);
    setModelsStatus('loading');
    try {
      const models = await listGeminiModels(keyToUse);
      if (models && models.length > 0) {
        setSupportedModels(models);
        setModelsStatus('ready');
        await officeStorage.setItem(MODELS_CACHE_KEY, JSON.stringify({
          list: models,
          timestamp: Date.now()
        }));
      } else {
        setModelsStatus('error');
      }
    } catch (err: any) {
      console.error('refresh error', err);
      setModelsStatus('error');
    } finally {
      setIsRefreshingModels(false);
    }
  };

  const resetToDefaultModel = () => {
    setSelectedModel('gemini-2.5-flash');
    officeStorage.setItem('gemini_model', 'gemini-2.5-flash');
  };

  // derived state
  const isModelUnavailable = modelsStatus === 'ready' && supportedModels.length > 0 && !supportedModels.some((m: any) => m.id === selectedModel);

  return {
    apiKey, setApiKey,
    selectedModel, setSelectedModel,
    persistApiKey, setPersistApiKey,
    modelsStatus, setModelsStatus,
    supportedModels, setSupportedModels,
    isRefreshingModels, setIsRefreshingModels,
    showAdvancedModels, setShowAdvancedModels,
    modelSearchFilter, setModelSearchFilter,
    privacyMode, togglePrivacyMode,
    docType, setDocType,
    enabledMainModules, setEnabledMainModules,
    selectedTone, setSelectedTone,
    selectedStyle, setSelectedStyle,
    isModelUnavailable,
    RECOMMENDED_MODELS,
    saveSettings,
    clearStoredApiKey,
    refreshModels,
    resetToDefaultModel,
    activeModal,
    setActiveModal
  };
};
