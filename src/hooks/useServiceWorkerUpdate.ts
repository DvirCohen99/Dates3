import { useEffect, useState } from 'react';

export function useServiceWorkerUpdate() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    // New SW installed and waiting — prompt user to reload
    const handleControllerChange = () => {
      setUpdateReady(true);
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    // Listen for SW_UPDATED message posted by the new SW after activate
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'SW_UPDATED') setUpdateReady(true);
    };
    navigator.serviceWorker.addEventListener('message', handleMessage);

    // Check if there's already a waiting SW on first load
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg?.waiting) setUpdateReady(true);
    });

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      navigator.serviceWorker.removeEventListener('message', handleMessage);
    };
  }, []);

  const applyUpdate = () => {
    navigator.serviceWorker.getRegistration().then((reg) => {
      reg?.waiting?.postMessage({ type: 'SKIP_WAITING' });
    });
    window.location.reload();
  };

  return { updateReady, applyUpdate };
}
