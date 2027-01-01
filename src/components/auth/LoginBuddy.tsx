import React from 'react';

export type BuddyMood = 'idle' | 'watching' | 'hiding' | 'peeking' | 'oops';

/** Study owl that follows the typing and covers its eyes for passwords. */
export default function LoginBuddy({ mood, progress }: { mood: BuddyMood; progress: number }) {
  const lookX = mood === 'watching' ? -5 + Math.min(progress, 24) * (10 / 24) : 0;
  const lookY = mood === 'watching' ? 4 : 0;
  const covering = mood === 'hiding' || mood === 'peeking';
  const wing = 'transition-transform duration-300 motion-reduce:transition-none';

  return (
    <svg viewBox="0 0 120 110" className="w-28 h-28 mx-auto" aria-hidden="true">
      <path d="M24 34 L30 8 L50 24 Z M96 34 L90 8 L70 24 Z" fill="#4f46e5" />
      <ellipse cx="60" cy="62" rx="42" ry="44" fill="#6366f1" />
      <ellipse cx="60" cy="80" rx="26" ry="23" fill="#e0e7ff" />
      <circle cx="43" cy="50" r="17" fill="#fff" />
      <circle cx="77" cy="50" r="17" fill="#fff" />
      <g style={{ transform: `translate(${lookX}px, ${lookY}px)` }} className={wing}>
        <circle cx="43" cy="50" r="7" fill="#0f172a" />
        <circle cx="77" cy="50" r="7" fill="#0f172a" />
        <circle cx="45" cy="47" r="2" fill="#fff" />
        <circle cx="79" cy="47" r="2" fill="#fff" />
      </g>
      <path d={mood === 'oops' ? 'M53 72 L60 63 L67 72 Z' : 'M53 64 L60 74 L67 64 Z'} fill="#f59e0b" />
      <ellipse cx="30" cy="52" rx="16" ry="22" fill="#4338ca" className={wing}
        style={{ transform: covering ? 'translate(13px, -2px)' : 'translate(-10px, 34px)' }} />
      <ellipse cx="90" cy="52" rx="16" ry="22" fill="#4338ca" className={wing}
        style={{ transform: mood === 'hiding' ? 'translate(-13px, -2px)' : mood === 'peeking' ? 'translate(-6px, 20px)' : 'translate(10px, 34px)' }} />
    </svg>
  );
}
