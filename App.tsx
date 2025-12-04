import React, { Suspense } from 'react';
import ParticleScene from './components/ParticleScene';
import HandTracker from './components/HandTracker';
import UIOverlay from './components/UIOverlay';
import { Loader2 } from 'lucide-react';

const App: React.FC = () => {
  return (
    <div className="relative w-full h-screen bg-black overflow-hidden selection:bg-indigo-500/30">
      <Suspense fallback={
        <div className="absolute inset-0 flex items-center justify-center text-white">
          <Loader2 className="w-8 h-8 animate-spin text-white/20" />
        </div>
      }>
        <ParticleScene />
      </Suspense>
      
      <HandTracker />
      <UIOverlay />
      
      {/* Decorative gradient overlay for cinematic feel */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/60 via-transparent to-black/40" />
    </div>
  );
};

export default App;