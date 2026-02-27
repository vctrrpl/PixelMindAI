'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';
import { useAuth, useClerk } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';

export function HeroSection() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [mounted, setMounted] = useState(false);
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

  useEffect(() => {
    const handle = requestAnimationFrame(() => {
      setMounted(true);
    });

    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      cancelAnimationFrame(handle);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  const rotateX = mounted ? (mousePosition.y - window.innerHeight / 2) / 50 : 0;
  const rotateY = mounted ? (mousePosition.x - window.innerWidth / 2) / 50 : 0;

  return (
    <section className="relative min-h-screen flex items-center justify-center px-4 pt-20 overflow-hidden">
      <div className="relative z-10 max-w-5xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="inline-block px-4 py-1.5 mb-6 text-xs font-medium tracking-wider text-cyan-400 uppercase bg-cyan-400/10 rounded-full border border-cyan-400/20">
            Powered by ImageKit
          </span>
        </motion.div>

        <motion.h1
          className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-6 text-balance"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <span className="text-foreground">The Future of</span>
          <br />
          <span className="bg-linear-to-r from-cyan-400 via-blue-400 to-teal-400 bg-clip-text text-transparent">
            Image Creation
          </span>
        </motion.h1>

        <motion.p
          className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 text-pretty"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          Transform your creative vision with AI-powered editing. Neural
          background removal, quantum upscaling, and generative fill at your
          fingertips.
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <button
            onClick={handleStart}
            className="group flex items-center gap-2 px-8 py-4 text-primary-foreground bg-primary rounded-full font-medium hover:bg-primary/90 transition-all hover:shadow-lg hover:shadow-white/10 cursor-pointer"
            data-cursor-hover
          >
            Start Creating
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
          <button
            className="flex items-center gap-2 px-8 py-4 text-foreground bg-white/5 rounded-full font-medium border border-white/10 hover:bg-white/10 transition-all cursor-pointer"
            data-cursor-hover
          >
            <Play className="w-4 h-4" />
            Watch Demo
          </button>
        </motion.div>

        {/* 3D Demo Interface */}
        <motion.div
          className="relative mt-16 mx-auto max-w-4xl perspective-1000"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          style={{
            transform: mounted
              ? `perspective(1000px) rotateX(${-rotateX}deg) rotateY(${rotateY}deg)`
              : 'perspective(1000px)',
          }}
        >
          <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-linear-to-b from-white/5 to-transparent backdrop-blur-sm shadow-2xl shadow-black/50">
            {/* Editor mockup */}
            <div className="aspect-video bg-linear-to-br from-slate-900 to-slate-800 p-4 sm:p-8">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
              </div>

              <div className="grid grid-cols-4 gap-4 h-full">
                <div className="col-span-1 space-y-3">
                  {['Crop', 'Resize', 'Adjust', 'AI Tools'].map((item, i) => (
                    <motion.div
                      key={item}
                      className="p-3 rounded-lg bg-white/5 border border-white/10 text-sm text-white/70"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.6 + i * 0.1 }}
                    >
                      {item}
                    </motion.div>
                  ))}
                </div>

                <div className="col-span-3 rounded-xl bg-linear-to-br from-cyan-500/10 to-blue-500/10 border border-white/10 flex items-center justify-center">
                  <motion.div
                    className="text-center"
                    animate={{
                      scale: [1, 1.02, 1],
                      opacity: [0.8, 1, 0.8],
                    }}
                    transition={{
                      duration: 3,
                      repeat: Number.POSITIVE_INFINITY,
                      ease: 'easeInOut',
                    }}
                  >
                    <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-linear-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
                      <span className="text-3xl">✨</span>
                    </div>
                    <p className="text-white/60 text-sm">
                      Drop your image here
                    </p>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>

          {/* Floating elements */}
          <motion.div
            className="absolute -right-4 sm:-right-8 top-1/4 px-4 py-2 rounded-lg bg-linear-to-r from-cyan-500/20 to-blue-500/20 backdrop-blur-md border border-white/10 text-sm text-white"
            animate={{ y: [0, -10, 0] }}
            transition={{
              duration: 4,
              repeat: Number.POSITIVE_INFINITY,
              ease: 'easeInOut',
            }}
          >
            <span className="text-cyan-400">✓</span> Background Removed
          </motion.div>

          <motion.div
            className="absolute -left-4 sm:-left-8 bottom-1/4 px-4 py-2 rounded-lg bg-linear-to-r from-teal-500/20 to-cyan-500/20 backdrop-blur-md border border-white/10 text-sm text-white"
            animate={{ y: [0, 10, 0] }}
            transition={{
              duration: 4,
              repeat: Number.POSITIVE_INFINITY,
              ease: 'easeInOut',
              delay: 1,
            }}
          >
            <span className="text-teal-400">⚡</span> 4x Upscaled
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
