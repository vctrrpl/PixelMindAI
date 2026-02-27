'use client';

import { motion, useSpring, useMotionValueEvent } from 'framer-motion';
import { useEffect, useState } from 'react';

export function AnimatedCounter({ target, suffix = '', duration = 1.5 }) {
  const [count, setCount] = useState(0);
  const spring = useSpring(0, {
    duration: duration * 1000,
    bounce: 0,
  });

  useMotionValueEvent(spring, 'change', (latest) => {
    setCount(Math.round(latest));
  });

  useEffect(() => {
    // Small delay to ensure entry animation is visible
    const timer = setTimeout(() => {
      spring.set(target);
    }, 100);
    return () => clearTimeout(timer);
  }, [spring, target]);

  return (
    <span>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}
