/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import ControllerPanel from './components/ControllerPanel';
import PlayerPanel from './components/PlayerPanel';
import { AppMode } from './types';

export default function App() {
  const [mode, setMode] = useState<AppMode>('controller');

  useEffect(() => {
    // Detect mode from URL (e.g., ?mode=player or ?mode=controller)
    const handleUrlChange = () => {
      const params = new URLSearchParams(window.location.search);
      const urlMode = params.get('mode') as AppMode;
      if (urlMode === 'player' || urlMode === 'controller') {
        setMode(urlMode);
      } else {
        setMode('controller'); // Default
      }
    };

    handleUrlChange();
    
    // Support history pushstate checks if any
    window.addEventListener('popstate', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
    };
  }, []);

  return (
    <div className="font-sans antialiased text-[#F0F0F0] bg-[#0A0A0A] min-h-screen">
      {mode === 'player' ? (
        <PlayerPanel />
      ) : (
        <ControllerPanel />
      )}
    </div>
  );
}

