'use client';

import { motion } from 'framer-motion';
import { useIntersectionObserver } from '@/hooks/use-intersection-observer';
import { FeatureCard } from './feature-card';
import { Wand2, Layers, Zap, Sparkles, Palette, Shield } from 'lucide-react';

const features = [
  {
    icon: Wand2,
    title: 'Neural Background Removal',
    description:
      'AI-powered precision that detects and removes backgrounds in milliseconds with pixel-perfect accuracy.',
  },
  {
    icon: Zap,
    title: 'Quantum Upscaling',
    description:
      'Enhance resolution up to 4x while preserving detail using advanced diffusion models.',
  },
  {
    icon: Sparkles,
    title: 'Generative Fill',
    description:
      'Seamlessly extend images or fill missing areas with contextually aware AI generation.',
  },
  {
    icon: Layers,
    title: 'Smart Layers',
    description:
      'Non-destructive editing with intelligent layer management and version history.',
  },
  {
    icon: Palette,
    title: 'Style Transfer',
    description:
      'Transform images into various artistic styles while maintaining structural integrity.',
  },
  {
    icon: Shield,
    title: 'Privacy First',
    description:
      'Your images are processed securely and never stored without your explicit consent.',
  },
];

export function FeaturesSection() {
  const { ref, isInView } = useIntersectionObserver({ threshold: 0.1 });

  return (
    <section id="features" className="relative py-24 sm:py-32 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          ref={ref}
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block px-4 py-1.5 mb-4 text-xs font-medium tracking-wider text-cyan-400 uppercase bg-cyan-400/10 rounded-full border border-cyan-400/20">
            Features
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4 text-balance">
            Powerful AI at Your Fingertips
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto text-pretty">
            Every tool designed to accelerate your creative workflow with
            cutting-edge artificial intelligence.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <FeatureCard key={feature.title} {...feature} delay={index * 0.1} />
          ))}
        </div>
      </div>
    </section>
  );
}
