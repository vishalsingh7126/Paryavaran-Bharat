"use client";

import React, { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  color: string;
  density: number;
  angle: number;
  speed: number;
}

export function InteractiveParticles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Particle[] = [];
    const mouse = {
      x: null as number | null,
      y: null as number | null,
      radius: 200, // radius of attraction field
    };

    const colors = [
      "rgba(77, 168, 218, ",  // brand-blue
      "rgba(14, 165, 233, ",  // sky-500
      "rgba(6, 182, 212, ",   // cyan-500
      "rgba(255, 255, 255, ",  // white
    ];

    const init = () => {
      const width = (canvas.width = window.innerWidth);
      const height = (canvas.height = window.innerHeight);
      particles = [];

      // Density scaling: fewer particles on mobile for performance
      const particleCount = width < 768 ? 400 : 1200;

      for (let i = 0; i < particleCount; i++) {
        // Place particles evenly across the screen with randomness
        const x = Math.random() * width;
        const y = Math.random() * height;
        const size = Math.random() * 1.0 + 0.4; // tiny particles 0.4px - 1.4px
        const opacity = Math.random() * 0.45 + 0.15; // soft opacity
        const color = colors[Math.floor(Math.random() * colors.length)] + opacity + ")";
        
        particles.push({
          x,
          y,
          originX: x,
          originY: y,
          vx: 0,
          vy: 0,
          size,
          opacity,
          color,
          density: Math.random() * 16 + 2, // inertia weight
          angle: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.04 + 0.01 // slow idle drift speed
        });
      }
    };

    const handleMouseMove = (event: MouseEvent) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = null;
      mouse.y = null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (event.touches.length > 0) {
        mouse.x = event.touches[0].clientX;
        mouse.y = event.touches[0].clientY;
      }
    };

    const handleTouchEnd = () => {
      mouse.x = null;
      mouse.y = null;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);

    const handleResize = () => {
      init();
    };
    window.addEventListener("resize", handleResize);

    init();

    // Physics constants
    const friction = 0.88;
    const springFactor = 0.025;
    const gravityFactor = 0.08;

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // 1. Idle Drift Animation
        // Slow organic orbit drift around their home position
        p.angle += p.speed;
        const driftX = Math.cos(p.angle) * 3.5;
        const driftY = Math.sin(p.angle) * 3.5;
        const homeX = p.originX + driftX;
        const homeY = p.originY + driftY;

        // 2. Cursor Magnetism / Gravity attraction force
        if (mouse.x !== null && mouse.y !== null) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < mouse.radius) {
            // Stronger pull close to cursor, fading to 0 at boundary
            const force = (mouse.radius - distance) / mouse.radius;
            // Gravity vector toward cursor
            const gravityX = (dx / distance) * force * force * p.density * gravityFactor;
            const gravityY = (dy / distance) * force * force * p.density * gravityFactor;

            p.vx += gravityX;
            p.vy += gravityY;
          }
        }

        // 3. Spring Return Force to Home
        // Pull back to home position using Hooke's Law spring mechanics
        const returnForceX = (homeX - p.x) * springFactor;
        const returnForceY = (homeY - p.y) * springFactor;

        p.vx += returnForceX;
        p.vy += returnForceY;

        // 4. Dampen/Friction velocity
        p.vx *= friction;
        p.vy *= friction;

        // 5. Update coordinates
        p.x += p.vx;
        p.y += p.vy;

        // Draw particle
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
    />
  );
}
