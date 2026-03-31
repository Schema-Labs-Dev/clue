'use client';

import {useEffect, useState} from 'react';
import Navbar from './Navbar';

export default function ScrollNavbar() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    function detectTheme() {
      const navbarY = 60; // roughly where the navbar sits vertically
      const sections = document.querySelectorAll('[data-navbar-theme]');
      let currentTheme: 'dark' | 'light' = 'dark';

      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= navbarY && rect.bottom > navbarY) {
          currentTheme = (section.getAttribute('data-navbar-theme') as 'dark' | 'light') || 'dark';
        }
      });

      setTheme(currentTheme);
    }

    detectTheme();
    window.addEventListener('scroll', detectTheme, {passive: true});
    return () => window.removeEventListener('scroll', detectTheme);
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center px-4 md:px-6 pt-3">
      <Navbar theme={theme} />
    </div>
  );
}
