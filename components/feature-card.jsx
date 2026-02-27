'use client';

import { motion } from 'framer-motion';
import { useIntersectionObserver } from '@/hooks/use-intersection-observer';

export function FeatureCard({ icon: Icon, title, description, delay = 0 }) {
  const { ref, isInView } = useIntersectionObserver({ threshold: 0.2 });

  return (
    <motion.div
      ref={ref}
      className="group relative p-6 rounded-2xl bg-white/5 backdrop-blur-lg border border-white/10 hover:border-white/20 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/5"
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ scale: 1.02, y: -5 }}
      data-cursor-hover
    >
      <div className="absolute inset-0 rounded-2xl bg-linear-to-br from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      <div className="relative z-10">
        <div className="w-12 h-12 mb-4 rounded-xl bg-linear-to-br from-cyan-500/20 to-blue-500/20 border border-white/10 flex items-center justify-center">
          <Icon className="w-6 h-6 text-cyan-400" />
        </div>

        <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {description}
        </p>
      </div>
    </motion.div>
  );
}
