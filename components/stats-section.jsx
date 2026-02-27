'use client';

import { motion } from 'framer-motion';
import { useIntersectionObserver } from '@/hooks/use-intersection-observer';
import { AnimatedCounter } from './animated-counter';

const stats = [
  { value: 10, suffix: 'M+', label: 'Images Processed' },
  { value: 98, suffix: '%', label: 'Accuracy Rate' },
  { value: 150, suffix: 'ms', label: 'Avg. Processing' },
  { value: 50, suffix: 'K+', label: 'Happy Creators' },
];

export function StatsSection() {
  const { ref, isInView } = useIntersectionObserver({ threshold: 0.2 });

  return (
    <section className="relative py-16 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          ref={ref}
          className="grid grid-cols-2 lg:grid-cols-4 gap-8 p-8 rounded-3xl bg-white/5 backdrop-blur-lg border border-white/10"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5 }}
        >
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <div className="text-3xl sm:text-4xl font-bold bg-linear-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-1">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </div>
              <p className="text-muted-foreground text-sm">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
