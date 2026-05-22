import { useEffect, useRef } from "react";

interface FloatingCake {
  x: number;
  y: number;
  speedY: number;
  wobble: number;
  wobbleSpeed: number;
}

/**
 * Birthday cake decorations - only on left and right edges.
 * No cakes in the middle to avoid blocking main page content.
 */
export function BirthdayCakes() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const CAKE_COUNT = 6; // 3 on left, 3 on right
    const cakes: FloatingCake[] = [];

    for (let i = 0; i < CAKE_COUNT; i++) {
      // Even indices = left side (0-15%), odd = right side (85-100%)
      const isLeft = i % 2 === 0;
      const baseX = isLeft ? 2 + (i / 2) * 5 : 88 - (Math.floor(i / 2)) * 5;
      cakes.push({
        x: baseX + (Math.random() - 0.5) * 3,
        y: 100 + Math.random() * 100,
        speedY: -0.08 - Math.random() * 0.15,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.008 + Math.random() * 0.012,
      });
    }

    const els = container.querySelectorAll<HTMLElement>(".floating-cake");
    let frameId: number;

    const animate = () => {
      cakes.forEach((cake, i) => {
        cake.y += cake.speedY;
        cake.wobble += cake.wobbleSpeed;

        // Reset when off top of screen
        if (cake.y < -30) {
          cake.y = 130 + Math.random() * 20;
        }

        const el = els[i];
        if (el) {
          el.style.left = `${cake.x}%`;
          el.style.top = `${cake.y}%`;
          el.style.transform = `translateX(-50%) rotate(${Math.sin(cake.wobble) * 6}deg)`;
        }
      });

      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return (
    <div ref={containerRef} className="fixed inset-0 pointer-events-none z-[3] overflow-hidden">
      {Array.from({ length: 6 }).map((_, i) => {
        const isLeft = i % 2 === 0;
        const baseX = isLeft ? 4 + (i / 2) * 6 : 96 - (Math.floor(i / 2)) * 6;
        return (
          <div
            key={i}
            className="floating-cake absolute"
            style={{ left: `${baseX}%`, top: `${95 + i * 8}%`, transform: "translateX(-50%)" }}
          >
            <svg
              width="48"
              height="56"
              viewBox="0 0 60 70"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              style={{ filter: "drop-shadow(0 0 8px rgba(56,189,248,0.35))" }}
            >
              {/* Cake base layer */}
              <ellipse cx="30" cy="56" rx="24" ry="10" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
              <path
                d="M6 56 L6 42 Q6 34 30 34 Q54 34 54 42 L54 56"
                fill="#0F172A"
                stroke="#38BDF8"
                strokeWidth="1"
              />
              {/* Cake middle layer */}
              <ellipse cx="30" cy="42" rx="24" ry="10" fill="#1E293B" stroke="#38BDF8" strokeWidth="1" />
              <path
                d="M6 42 L6 30 Q6 22 30 22 Q54 22 54 30 L54 42"
                fill="#0F172A"
                stroke="#818CF8"
                strokeWidth="1"
              />
              {/* Cake top layer */}
              <ellipse cx="30" cy="30" rx="24" ry="10" fill="#1E293B" stroke="#818CF8" strokeWidth="1.2" />
              {/* Top surface */}
              <ellipse cx="30" cy="22" rx="24" ry="10" fill="#1E293B" stroke="#818CF8" strokeWidth="0.8" opacity="0.6" />
              {/* Candle */}
              <rect x="27" y="6" width="6" height="16" rx="2" fill="#FBBF24" stroke="#F59E0B" strokeWidth="0.5" />
              {/* Candle flame */}
              <ellipse cx="30" cy="4" rx="4" ry="6" fill="#F97316" />
              <ellipse cx="30" cy="3" rx="2" ry="3.5" fill="#FEF08A" />
              {/* "10" text on cake */}
              <text x="30" y="38" textAnchor="middle" fill="#38BDF8" fontSize="11" fontWeight="bold" fontFamily="monospace">
                10
              </text>
              {/* Decorative gems */}
              <circle cx="14" cy="52" r="2" fill="#34D399" opacity="0.8" />
              <circle cx="26" cy="55" r="1.8" fill="#F472B6" opacity="0.8" />
              <circle cx="38" cy="54" r="2" fill="#60A5FA" opacity="0.8" />
              <circle cx="48" cy="51" r="1.8" fill="#FBBF24" opacity="0.8" />
              <circle cx="20" cy="40" r="1.5" fill="#A78BFA" opacity="0.6" />
              <circle cx="42" cy="39" r="1.5" fill="#34D399" opacity="0.6" />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
