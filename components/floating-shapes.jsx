'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import { useParallax } from '@/hooks/use-parallax';

export function FloatingShapes() {
  const { offset } = useParallax(0.3);

  const isMounted = useSyncExternalStore(
    () => () => {}, // empty subscribe
    () => true, // client snapshot
    () => false // server snapshot
  );

  const shapes = useMemo(
    () => [
      {
        id: 1,
        x: 10,
        y: 20,
        size: 300,
        rotation: 0,
        gradient: 'from-blue-500/20 to-cyan-500/10',
      },
      {
        id: 2,
        x: 70,
        y: 60,
        size: 400,
        rotation: 45,
        gradient: 'from-cyan-500/15 to-teal-500/10',
      },
      {
        id: 3,
        x: 85,
        y: 10,
        size: 250,
        rotation: 90,
        gradient: 'from-teal-500/20 to-blue-500/10',
      },
      {
        id: 4,
        x: 20,
        y: 70,
        size: 350,
        rotation: 135,
        gradient: 'from-blue-600/15 to-cyan-400/10',
      },
    ],
    []
  );

  if (!isMounted) return null;

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {shapes.map((shape) => (
        <motion.div
          key={shape.id}
          className={`absolute rounded-full bg-linear-to-br ${shape.gradient} blur-3xl`}
          style={{
            left: `${shape.x}%`,
            top: `${shape.y}%`,
            width: shape.size,
            height: shape.size,
            transform: `translateY(${offset * (shape.id * 0.2)}px)`,
          }}
          animate={{
            rotate: [shape.rotation, shape.rotation + 360],
            scale: [1, 1.1, 1],
          }}
          transition={{
            rotate: {
              duration: 60 + shape.id * 10,
              repeat: Number.POSITIVE_INFINITY,
              ease: 'linear',
            },
            scale: {
              duration: 8 + shape.id * 2,
              repeat: Number.POSITIVE_INFINITY,
              ease: 'easeInOut',
            },
          }}
        />
      ))}
    </div>
  );
}
