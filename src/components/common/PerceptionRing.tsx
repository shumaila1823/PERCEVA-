import React from 'react';
import { motion } from 'framer-motion';
import { useAccessibility } from '../../hooks/useAccessibility';

interface PerceptionRingProps {
  active?: boolean;
  mode?: 'idle' | 'listening' | 'speaking' | 'processing';
  size?: 'sm' | 'md' | 'lg';
  children?: React.ReactNode;
}

export const PerceptionRing: React.FC<PerceptionRingProps> = ({
  active = false,
  mode = 'idle',
  size = 'md',
  children,
}) => {
  const { prefs } = useAccessibility();
  const dimensions =
    size === 'sm' ? 'h-20 w-20' : size === 'lg' ? 'h-48 w-48 sm:h-56 sm:w-56' : 'h-32 w-32';
  const animate = active && !prefs.reducedMotion;

  return (
    <div className={`relative inline-flex items-center justify-center ${dimensions}`}>
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-[#A7F3C5]/25"
        animate={
          animate
            ? {
                scale: mode === 'listening' ? [1, 1.18, 1] : [1, 1.08, 1],
                opacity: [0.45, 0.15, 0.45],
              }
            : { scale: 1, opacity: 0.35 }
        }
        transition={{ duration: mode === 'listening' ? 1.8 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute inset-2 rounded-full border border-[#18A874]/55"
        animate={
          animate && mode === 'processing'
            ? { rotate: 360 }
            : animate
            ? { scale: [1, 1.06, 1], opacity: [0.7, 0.35, 0.7] }
            : { rotate: 0, scale: 1, opacity: 0.5 }
        }
        style={mode === 'processing' ? { borderTopColor: '#A7F3C5' } : undefined}
        transition={{ duration: mode === 'processing' ? 1.4 : 2.2, repeat: Infinity, ease: 'linear' }}
      />
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
};

export const SoundWaveBars: React.FC<{ active: boolean; label?: string }> = ({ active, label }) => {
  const { prefs } = useAccessibility();
  const bars = [0.45, 0.85, 0.6, 1.0, 0.7, 0.5, 0.8];

  return (
    <div className="flex items-center gap-1 h-7" role="status" aria-label={label || (active ? 'Audio active' : 'Audio idle')}>
      {bars.map((peak, idx) => (
        <motion.span
          key={idx}
          aria-hidden="true"
          className="w-1 rounded-full bg-[#A7F3C5]"
          style={{ height: '100%', transformOrigin: 'center' }}
          animate={
            active && !prefs.reducedMotion
              ? { scaleY: [0.22, peak, 0.28], opacity: [0.55, 1, 0.65] }
              : { scaleY: 0.22, opacity: 0.35 }
          }
          transition={{
            duration: 0.85,
            repeat: Infinity,
            delay: idx * 0.08,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};
