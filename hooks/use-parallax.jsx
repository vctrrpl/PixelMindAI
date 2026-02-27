'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';

export function useParallax(speed = 0.5) {
  const [scrollY, setScrollY] = useState(0);

  const handleScroll = useCallback(() => {
    setScrollY(window.scrollY);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const offset = useMemo(() => scrollY * speed, [scrollY, speed]);

  return { scrollY, offset };
}
