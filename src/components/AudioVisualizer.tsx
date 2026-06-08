import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface AudioVisualizerProps {
  isPlaying: boolean;
  colorType?: string; // 'rose' | 'emerald' | 'blue' | 'amber' etc.
}

export default function AudioVisualizer({ isPlaying, colorType = 'blue' }: AudioVisualizerProps) {
  // Generate random heights for equalizer when playing
  const [bars, setBars] = useState<number[]>(new Array(16).fill(15));

  useEffect(() => {
    if (!isPlaying) {
      setBars(new Array(16).fill(12));
      return;
    }

    const interval = setInterval(() => {
      setBars(prev =>
        prev.map(() => Math.floor(Math.random() * 65) + 15)
      );
    }, 120);

    return () => clearInterval(interval);
  }, [isPlaying]);

  // Color mapping
  const getColorClass = () => {
    switch (colorType) {
      case 'rose':
        return 'bg-gradient-to-t from-rose-600 to-rose-400';
      case 'amber':
        return 'bg-gradient-to-t from-amber-600 to-amber-400';
      case 'emerald':
        return 'bg-gradient-to-t from-emerald-600 to-emerald-400';
      case 'indigo':
        return 'bg-gradient-to-t from-indigo-600 to-indigo-400';
      case 'teal':
        return 'bg-gradient-to-t from-teal-600 to-teal-400';
      default:
        return 'bg-gradient-to-t from-blue-600 to-blue-400';
    }
  };

  const getGlowColor = () => {
    switch (colorType) {
      case 'rose':
        return 'rgba(244, 63, 94, 0.4)';
      case 'amber':
        return 'rgba(245, 158, 11, 0.4)';
      case 'emerald':
        return 'rgba(16, 185, 129, 0.4)';
      case 'indigo':
        return 'rgba(99, 102, 241, 0.4)';
      case 'teal':
        return 'rgba(20, 184, 166, 0.4)';
      default:
        return 'rgba(59, 130, 246, 0.4)';
    }
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-8 py-8 px-4" id="audio-visualizer-container">
      {/* Central Pulsing Sphere */}
      <div className="relative flex items-center justify-center">
        <motion.div
          animate={
            isPlaying
              ? {
                  scale: [1, 1.25, 0.95, 1.1, 1],
                  opacity: [0.7, 0.9, 0.6, 0.8, 0.7],
                }
              : { scale: 1, opacity: 0.3 }
          }
          transition={{
            duration: 2.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{
            boxShadow: isPlaying ? `0 0 80px 20px ${getGlowColor()}` : 'none',
          }}
          className={`h-40 w-40 rounded-full transition-shadow duration-500 flex items-center justify-center border border-white/10 ${
            isPlaying ? 'bg-slate-800' : 'bg-slate-900 border-dashed'
          }`}
        >
          {isPlaying ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
              className="w-16 h-16 rounded-full border-t-2 border-r-2 border-dashed border-white flex items-center justify-center"
            >
              <div className="w-10 h-10 rounded-full bg-slate-950 flex items-center justify-center">
                <span className="text-white text-xs font-mono font-bold animate-pulse">ON</span>
              </div>
            </motion.div>
          ) : (
            <span className="text-slate-500 text-xs font-mono select-none">STANDBY</span>
          )}
        </motion.div>

        {/* Outer decorative ring */}
        <motion.div
          animate={isPlaying ? { scale: [1, 1.6, 1], opacity: [0.3, 0, 0.3] } : { scale: 1, opacity: 0.1 }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeOut" }}
          className={`absolute h-48 w-48 rounded-full border ${
            isPlaying ? 'border-indigo-400/30' : 'border-slate-800'
          }`}
        />
        {isPlaying && (
          <motion.div
            animate={{ scale: [1, 2.2, 1], opacity: [0.15, 0, 0.15] }}
            transition={{ duration: 3, delay: 1, repeat: Infinity, ease: "easeOut" }}
            className="absolute h-48 w-48 rounded-full border border-sky-400/20"
          />
        )}
      </div>

      {/* Styled Equalizer Bars */}
      <div className="flex items-end justify-center h-24 gap-1.5 px-6 py-4 bg-slate-950/40 rounded-2xl border border-white/5 backdrop-blur-md max-w-sm w-full">
        {bars.map((height, index) => (
          <motion.div
            key={index}
            animate={{ height: `${height}%` }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className={`w-2.5 rounded-t-full transition-all duration-150 ${getColorClass()}`}
          />
        ))}
      </div>
    </div>
  );
}
