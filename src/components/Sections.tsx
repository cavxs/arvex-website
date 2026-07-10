'use client';
import { useRef, useEffect } from 'react';
import gsap from 'gsap';
import { ArrowRight, Sparkles, Layers, Box } from 'lucide-react';

export const Hero = () => {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Simple entry animation after loader completes
    const ctx = gsap.context(() => {
      gsap.from('.hero-text', {
        y: 100,
        opacity: 0,
        duration: 1,
        stagger: 0.1,
        ease: 'power4.out',
        delay: 3.2 // delay matching curtain wipe complete
      });
    }, container);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={container} className="section" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'flex-start' }}>
        <div style={{ maxWidth: '540px', width: '100%' }}>
          <h1 className="hero-text" style={{ fontSize: 'clamp(2.5rem, 5vw, 3.8rem)', marginBottom: '2rem', lineHeight: 1.15 }}>
            We sculpt digital <span style={{ color: 'var(--accent)' }}>masterpieces</span>.
          </h1>
          <p className="hero-text" style={{ marginBottom: '3rem', fontSize: '1.2rem', color: '#555555' }}>
            Arvex Business delivers award-winning 3D experiences, marrying professional elegance with cutting-edge technology.
          </p>
          <button className="btn hero-text">
            Explore Our Work <ArrowRight style={{ marginLeft: '0.5rem' }} size={20} />
          </button>
        </div>
      </div>
    </section>
  );
};

export const Services = () => {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.service-card', {
        scrollTrigger: {
          trigger: container.current,
          start: 'top 70%',
        },
        y: 50,
        opacity: 0,
        duration: 0.8,
        stagger: 0.2,
        ease: 'power3.out'
      });
    }, container);
    return () => ctx.revert();
  }, []);

  const services = [
    { title: '3D WebGL', icon: <Box size={32} />, desc: 'Immersive browser experiences.' },
    { title: 'Interaction Design', icon: <Sparkles size={32} />, desc: 'Fluid and intuitive micro-animations.' },
    { title: 'Digital Architecture', icon: <Layers size={32} />, desc: 'Robust engineering meets art.' }
  ];

  return (
    <section ref={container} className="section" style={{ backgroundColor: 'rgba(255,255,255,0.5)', backdropFilter: 'blur(10px)' }}>
      <div className="container">
        <h2 style={{ marginBottom: '4rem', textAlign: 'center' }}>Our Expertise</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          {services.map((s, i) => (
            <div key={i} className="service-card" style={{
              background: '#ffffff',
              padding: '3rem 2rem',
              borderRadius: '24px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.05)',
              textAlign: 'center',
              transition: 'transform 0.3s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-10px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <div style={{ color: 'var(--accent)', marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>{s.icon}</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const Projects = () => {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.project-item', {
        scrollTrigger: {
          trigger: container.current,
          start: 'top 60%',
        },
        scale: 0.9,
        opacity: 0,
        duration: 1,
        stagger: 0.3,
        ease: 'power3.out'
      });
    }, container);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={container} className="section">
      <div className="container">
        <h2 style={{ marginBottom: '4rem' }}>Selected Works</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4rem' }}>
          {[1, 2].map((item) => (
            <div key={item} className="project-item" style={{
              position: 'relative',
              height: '60vh',
              borderRadius: '32px',
              overflow: 'hidden',
              background: '#f8fafc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.05)'
            }}>
              {/* Placeholder for project image/webgl view */}
              <div style={{ textAlign: 'center' }}>
                <h3 style={{ fontSize: '3rem', fontWeight: 700, opacity: 0.1 }}>PROJECT 0{item}</h3>
                <p style={{ marginTop: '1rem', color: 'var(--accent)', fontWeight: 500 }}>View Case Study</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const About = () => {
  return (
    <section className="section" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', backgroundColor: '#111', color: '#fff' }}>
      <div className="container">
        <h2 style={{ fontSize: 'clamp(2rem, 6vw, 5rem)', lineHeight: 1.1, maxWidth: '1000px' }}>
          We believe in the poetry of code. Every pixel is intentional, every interaction is a dialogue.
        </h2>
        <p style={{ marginTop: '3rem', fontSize: '1.25rem', color: '#888', maxWidth: '500px' }}>
          Based in the digital ether, Arvex is a collective of designers and engineers pushing the boundaries of web experiences.
        </p>
      </div>
    </section>
  );
};

export const Footer = () => {
  return (
    <footer style={{ padding: '4rem 0', backgroundColor: '#000', color: '#fff' }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>ARVEX</h2>
          <p style={{ color: '#666' }}>© 2026 Arvex Business. All rights reserved.</p>
        </div>
        <div style={{ display: 'flex', gap: '2rem' }}>
          <a href="#" style={{ color: '#aaa', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = '#fff'} onMouseLeave={e => e.currentTarget.style.color = '#aaa'}>Twitter</a>
          <a href="#" style={{ color: '#aaa', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = '#fff'} onMouseLeave={e => e.currentTarget.style.color = '#aaa'}>Instagram</a>
          <a href="#" style={{ color: '#aaa', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = '#fff'} onMouseLeave={e => e.currentTarget.style.color = '#aaa'}>LinkedIn</a>
        </div>
      </div>
    </footer>
  );
};
