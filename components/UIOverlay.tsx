import React, { useState, useEffect } from 'react';
import { store } from '../store';
import { ShapeType } from '../types';
import { Layers, Palette, Fingerprint } from 'lucide-react';

const SHAPES = [
  { id: ShapeType.SPHERE, label: 'Sphere' },
  { id: ShapeType.HEART, label: 'Heart' },
  { id: ShapeType.FLOWER, label: 'Flower' },
  { id: ShapeType.SATURN, label: 'Saturn' },
  { id: ShapeType.BUDDHA, label: 'Zen' },
  { id: ShapeType.FIREWORKS, label: 'Burst' },
];

const COLORS = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#eab308', // Yellow
  '#22c55e', // Green
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#d946ef', // Fuchsia
  '#ffffff', // White
];

const UIOverlay: React.FC = () => {
  const [activeShape, setActiveShape] = useState(store.shape);
  const [activeColor, setActiveColor] = useState(store.color);

  // Sync with store
  useEffect(() => {
    const unsub = store.subscribe(() => {
        setActiveShape(store.shape);
        setActiveColor(store.color);
    });
    return unsub;
  }, []);

  const handleShapeChange = (shape: ShapeType) => {
    store.setShape(shape);
  };

  const handleColorChange = (color: string) => {
    store.setColor(color);
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-6">
      
      {/* Header */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white/90">ZenParticles</h1>
          <p className="text-sm text-white/50 mt-1 max-w-[200px] leading-relaxed">
            Move hands apart to expand.
            <br/>Clench fists to vibrate.
          </p>
        </div>
        
        {/* Status Badge */}
        <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full">
           <Fingerprint className="w-4 h-4 text-emerald-400" />
           <span className="text-xs font-mono text-emerald-400">VISION READY</span>
        </div>
      </div>

      {/* Main Controls Bottom */}
      <div className="flex flex-col md:flex-row gap-4 items-end pointer-events-auto w-full md:w-auto self-center md:self-auto md:mb-8">
        
        {/* Shape Selector */}
        <div className="bg-neutral-900/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl">
          <div className="flex items-center gap-2 mb-3 text-xs font-medium text-white/40 uppercase tracking-wider">
            <Layers className="w-3 h-3" />
            <span>Geometry</span>
          </div>
          <div className="grid grid-cols-3 gap-2 w-full md:w-[280px]">
            {SHAPES.map((shape) => (
              <button
                key={shape.id}
                onClick={() => handleShapeChange(shape.id)}
                className={`
                  relative px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200
                  ${activeShape === shape.id 
                    ? 'bg-white text-black shadow-lg scale-[1.02]' 
                    : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'}
                `}
              >
                {shape.label}
              </button>
            ))}
          </div>
        </div>

        {/* Color Selector */}
        <div className="bg-neutral-900/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl">
          <div className="flex items-center gap-2 mb-3 text-xs font-medium text-white/40 uppercase tracking-wider">
            <Palette className="w-3 h-3" />
            <span>Material</span>
          </div>
          <div className="flex flex-wrap gap-3 max-w-[200px]">
             {COLORS.map((color) => (
               <button
                 key={color}
                 onClick={() => handleColorChange(color)}
                 className={`
                    w-8 h-8 rounded-full transition-transform duration-200 border-2
                    ${activeColor === color ? 'border-white scale-110' : 'border-transparent hover:scale-105'}
                 `}
                 style={{ backgroundColor: color }}
               />
             ))}
             {/* Custom Color Trigger (Visual only for this demo, mapped to white) */}
             <button 
                onClick={() => handleColorChange('#ffffff')}
                className="w-8 h-8 rounded-full border border-white/20 bg-gradient-to-tr from-blue-400 via-purple-400 to-red-400 opacity-50 hover:opacity-100 transition-opacity"
             />
          </div>
        </div>

      </div>
    </div>
  );
};

export default UIOverlay;