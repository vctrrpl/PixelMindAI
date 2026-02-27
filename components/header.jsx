'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, LayoutDashboard } from 'lucide-react';
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from './ui/button';
import { useStoreUserEffect } from '@/hooks/use-user-store';
import { Authenticated, Unauthenticated } from 'convex/react';

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'About', href: '#about' },
];

export default function Header() {
  const [activeLink, setActiveLink] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  const { isLoading } = useStoreUserEffect();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleClick = (href) => {
    setActiveLink(href);
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (path.includes('/editor')) {
    return null; // Don't render the header on the editor page
  }

  return (
    <>
      <motion.nav
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-auto"
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div
          className={`flex items-center gap-1 px-2 py-1.5 rounded-full backdrop-blur-xl border transition-all duration-300 ${
            scrolled
              ? 'bg-white/10 border-white/20 shadow-lg shadow-black/20'
              : 'bg-white/5 border-white/10'
          }`}
        >
          <Link
            href="/"
            className="flex items-center gap-2 px-4 py-2 text-white font-bold text-lg tracking-tight"
            data-cursor-hover
          >
            <Sparkles className="w-6 h-6 text-cyan-400" />
            <span className="hidden sm:inline">PixelMind</span>
          </Link>

          {path === '/' && (
            <div className="hidden sm:flex items-center gap-1">
              {navLinks.map((link) => (
                <button
                  key={link.href}
                  onClick={() => handleClick(link.href)}
                  className={`relative px-4 py-2 text-sm font-medium transition-colors rounded-full cursor-pointer ${
                    activeLink === link.href
                      ? 'text-white'
                      : 'text-white/60 hover:text-white'
                  }`}
                  data-cursor-hover
                >
                  {activeLink === link.href && (
                    <motion.div
                      layoutId="navIndicator"
                      className="absolute inset-0 bg-white/10 rounded-full"
                      transition={{
                        type: 'spring',
                        stiffness: 300,
                        damping: 30,
                      }}
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 ml-2">
            <Unauthenticated>
              <SignInButton mode="modal">
                <Button
                  variant="ghost"
                  className="rounded-full text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
                  data-cursor-hover
                >
                  Sign In
                </Button>
              </SignInButton>
              <SignUpButton mode="modal">
                <Button
                  variant="primary"
                  className="rounded-full cursor-pointer"
                  data-cursor-hover
                >
                  Get Started
                </Button>
              </SignUpButton>
            </Unauthenticated>
            <Authenticated>
              <Link href="/dashboard">
                <Button
                  variant="outline"
                  className="rounded-full px-4 cursor-pointer"
                  data-cursor-hover
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden md:flex">Dashboard</span>
                </Button>
              </Link>
              <div className="px-2">
                <UserButton
                  appearance={{
                    elements: {
                      userButtonAvatarBox: 'w-8 h-8',
                    },
                  }}
                />
              </div>
            </Authenticated>
          </div>
        </div>
      </motion.nav>
    </>
  );
}
