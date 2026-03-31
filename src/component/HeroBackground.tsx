'use client';

import {useEffect, useState} from 'react';

const SLIDE_IMAGES = [
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&q=80',
  'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1200&q=80',
  'https://images.unsplash.com/photo-1582407947092-50b8c1eb15c1?w=1200&q=80',
  'https://images.unsplash.com/photo-1460317442991-0ec209397118?w=1200&q=80',
  'https://images.unsplash.com/photo-1553729459-uj7dc09d3019?w=1200&q=80',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&q=80',
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&q=80',
];

const SLIDE_INTERVAL = 5000;

function MobileSlideshow({className}: {className?: string}) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % SLIDE_IMAGES.length);
    }, SLIDE_INTERVAL);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={className}>
      {SLIDE_IMAGES.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
            i === current ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
    </div>
  );
}

export default function HeroBackground() {
  return (
    <>
      {/* Mobile: sliding Unsplash images */}
      <div className="md:hidden absolute inset-0">
        <MobileSlideshow className="absolute inset-0" />
      </div>
      {/* Desktop: hero video */}
      <div className="hidden md:block absolute inset-0">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        >
          <source src="/hero-video.mp4" type="video/mp4" />
        </video>
      </div>
    </>
  );
}
