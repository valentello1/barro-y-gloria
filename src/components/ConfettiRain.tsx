import React from 'react';

interface ConfettiRainProps {
  colores?: string[];
}

const PIEZAS = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  left: `${(i * 29 + 7) % 98}%`,
  delay: `${((i * 17) % 28) / 10}s`,
  duration: `${2.8 + ((i * 13) % 22) / 10}s`,
  size: i % 3 === 0 ? 10 : i % 3 === 1 ? 8 : 6,
}));

export const ConfettiRain: React.FC<ConfettiRainProps> = ({
  colores = ['#facc15', '#38bdf8', '#ffffff', '#10b981', '#f43f5e'],
}) => {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[110] overflow-hidden"
      aria-hidden="true"
    >
      {PIEZAS.map((p, idx) => (
        <span
          key={p.id}
          className="animate-confetti absolute -top-4 border border-[#0b1528]/60"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size * 1.4}px`,
            backgroundColor: colores[idx % colores.length],
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}
    </div>
  );
};
