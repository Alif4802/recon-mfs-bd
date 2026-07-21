import React, { useState, useEffect } from 'react';
import { DownloadCloud, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export default function PwaInstallPrompt(): React.JSX.Element | null {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent standard mini-infobar on mobile devices
      e.preventDefault();
      // Store the event so it can be triggered later
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Show the install banner
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async (): Promise<void> => {
    if (!deferredPrompt) return;

    // Show the install prompt
    await deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    console.info(`User response to install prompt: ${outcome}`);

    // We no longer need the prompt, clear it
    setDeferredPrompt(null);
    setIsVisible(false);
  };

  const handleDismiss = (): void => {
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:w-96 bg-taka border border-taka-dark rounded-ledger p-4 shadow-lg text-paper text-left flex gap-3 z-40 animate-slide-in">
      <div className="bg-paper bg-opacity-20 rounded-full p-2 h-10 w-10 flex items-center justify-center shrink-0">
        <DownloadCloud className="h-5 w-5 text-paper" />
      </div>

      <div className="flex-1 flex flex-col gap-1.5 pr-2">
        <div className="text-xs font-bold leading-tight">Install Reconciliation Ledger</div>
        <p className="text-[10px] text-taka-light leading-normal">
          Save this app on your device for direct offline access, faster loading, and full local statement reconciliation.
        </p>
        <button
          onClick={handleInstallClick}
          className="self-start rounded-ledger bg-paper text-taka px-3.5 py-1 text-[11px] font-bold shadow-sm hover:bg-taka-light transition-colors"
        >
          Install App
        </button>
      </div>

      <button
        onClick={handleDismiss}
        className="self-start text-taka-light hover:text-paper rounded-full p-0.5"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
