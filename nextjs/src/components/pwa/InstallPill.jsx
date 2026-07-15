'use client';

import * as React from 'react';
import { Button, Typography, Slide, Box } from '@mui/material';
import { Download, X } from 'lucide-react';

export default function InstallPill() {
  const [deferredPrompt, setDeferredPrompt] = React.useState(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      // Prevent the default browser mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
      // Update UI to show the install button
      setVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Also check if app is already running in standalone mode
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setVisible(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    // Show the install prompt
    deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to the install prompt: ${outcome}`);

    // We've used the prompt, and can't use it again, discard it
    setDeferredPrompt(null);
    setVisible(false);
  };

  const handleClose = () => {
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <Slide direction="up" in={visible} mountOnEnter unmountOnExit>
      <Box className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-gradient-to-r from-primary-dark via-primary to-primary-light border border-primary-light/30 text-white px-5 py-3 rounded-full shadow-2xl backdrop-blur-md glass-premium">
        <Download size={18} className="animate-bounce shrink-0" />
        <div className="flex flex-col">
          <Typography variant="body2" className="font-extrabold text-sm leading-tight">
            Install Sunny App
          </Typography>
          <Typography variant="caption" className="text-white/80 text-[10px] leading-tight">
            Add to home screen for offline shopping
          </Typography>
        </div>
        <Button
          onClick={handleInstallClick}
          variant="contained"
          size="small"
          className="bg-white text-primary hover:bg-gray-100 rounded-full px-4 font-bold text-xs shrink-0 py-1"
          sx={{ boxShadow: 'none' }}
        >
          Install
        </Button>
        <button
          onClick={handleClose}
          className="p-1 hover:bg-white/10 rounded-full text-white/70 hover:text-white shrink-0 transition-colors"
        >
          <X size={14} />
        </button>
      </Box>
    </Slide>
  );
}
