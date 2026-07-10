'use client';
import { useState } from 'react';
import SmoothScroll from '@/components/SmoothScroll';
import Loader from '@/components/Loader';
import Canvas3D from '@/components/Canvas3D';
import { Hero, Services, Projects, About, Footer } from '@/components/Sections';

export default function Home() {
  const [loading, setLoading] = useState(true);

  return (
    <SmoothScroll>
      {loading && <Loader onComplete={() => setLoading(false)} />}
      
      {/* 3D Canvas Background */}
      <Canvas3D />
      
      {/* Main Content */}
      <main style={{ 
        position: 'relative', 
        zIndex: 1, 
        pointerEvents: loading ? 'none' : 'auto'
      }}>
        <Hero />
        <Services />
        <Projects />
        <About />
        <Footer />
      </main>
    </SmoothScroll>
  );
}
