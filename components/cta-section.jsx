'use client';

import { motion } from 'framer-motion';
import { useIntersectionObserver } from '@/hooks/use-intersection-observer';
import { ArrowRight } from 'lucide-react';
import { useAuth, useClerk } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';

export function CTASection() {
  const { ref, isInView } = useIntersectionObserver({ threshold: 0.2 });
  const { userId } = useAuth();
  const { openSignUp } = useClerk();
  const router = useRouter();

  const handleStart = () => {
    if (!userId) {
      openSignUp();
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <section
      id="about"
      className="elative pt-12 pb-24 sm:pt-16 sm:pb-32 px-6 md:px-8"
    >
      <div className="max-w-4xl mx-auto">
        <motion.div
          ref={ref}
          className="relative p-8 sm:p-12 rounded-3xl bg-linear-to-b from-white/10 to-white/5 backdrop-blur-lg border border-white/10 text-center overflow-hidden"
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.6 }}
        >
          {/* Background glow */}
          <div className="absolute inset-0 bg-linear-to-r from-cyan-500/10 via-blue-500/10 to-teal-500/10 blur-3xl" />

          <div className="relative z-10">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4 text-balance">
              Ready to Transform Your
              <br />
              <span className="bg-linear-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                Creative Workflow?
              </span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto mb-8 text-pretty">
              Join thousands of creators who are already using PixelMind AI to
              bring their visions to life.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={handleStart}
                className="group flex items-center gap-2 px-8 py-4 text-primary-foreground bg-primary rounded-full font-medium hover:bg-primary/90 transition-all hover:shadow-lg hover:shadow-white/10 cursor-pointer"
                data-cursor-hover
              >
                Start Free Trial
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                className="px-8 py-4 text-foreground bg-white/5 rounded-full font-medium border border-white/10 hover:bg-white/10 transition-all cursor-pointer"
                data-cursor-hover
              >
                Schedule Demo
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
