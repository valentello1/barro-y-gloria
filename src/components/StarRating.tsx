import React from 'react';

interface StarRatingProps {
  estrellas: number; // 1 a 5 en pasos de 0.5
  size?: number;
}

export const StarRating: React.FC<StarRatingProps> = ({ estrellas, size = 18 }) => {
  return (
    <div className="inline-flex items-center gap-0.5" title={`${estrellas.toFixed(1)} estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const llena = estrellas >= i;
        const media = !llena && estrellas >= i - 0.5;

        return (
          <svg
            key={i}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            className="shrink-0"
          >
            {media && (
              <defs>
                <linearGradient id={`half-${i}-${estrellas}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="50%" stopColor="#facc15" />
                  <stop offset="50%" stopColor="#e4e4e7" />
                </linearGradient>
              </defs>
            )}
            <path
              d="M12 2.2l2.9 6.1 6.7.9-4.9 4.7 1.2 6.7L12 17.4 6.1 20.6l1.2-6.7-4.9-4.7 6.7-.9L12 2.2z"
              fill={llena ? '#facc15' : media ? `url(#half-${i}-${estrellas})` : '#e4e4e7'}
              stroke="#18181b"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
      <span className="ml-1 font-display text-xs font-bold text-zinc-700">
        {estrellas.toFixed(1)}
      </span>
    </div>
  );
};
