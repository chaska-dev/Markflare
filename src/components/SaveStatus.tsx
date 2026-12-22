import React, { useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { blockSaves } from '../utils/blockSaves';
import { useLanguage } from '../i18n/LanguageContext';

// Strip shown while a block change is not saved: it stays until the retries
// work, or until the user dismisses a change the server refused.
export function SaveStatus() {
  const { t } = useLanguage();
  const status = useSyncExternalStore(blockSaves.subscribe, blockSaves.getStatus);

  useEffect(() => {
    window.addEventListener('online', blockSaves.retryNow);
    return () => window.removeEventListener('online', blockSaves.retryNow);
  }, []);

  // Closing the tab now would lose the change: let the browser ask first.
  useEffect(() => {
    if (status !== 'retrying') return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [status]);

  if (status === 'ok') return null;

  const retrying = status === 'retrying';
  return createPortal(
    <div className="trash-toast save-status" role="alert">
      <span className="save-status-text">{t(retrying ? 'save.retrying' : 'save.rejected')}</span>
      <button
        type="button"
        className="trash-toast-undo"
        onClick={retrying ? blockSaves.retryNow : blockSaves.dismissRejected}
      >
        {t(retrying ? 'save.retryNow' : 'save.dismiss')}
      </button>
    </div>,
    document.body
  );
}
