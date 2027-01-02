import React from 'react';
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react';
import NeoNovaLogo from '../common/NeoNovaLogo';
import studyDeskDesktopImg from '../../assets/images/study_desk_desktop_1798790582815.jpg';
import studyDeskMobileImg from '../../assets/images/study_desk_mobile_1798790583914.jpg';

interface AnimatedBotanicalSceneProps {
  pointerX: ReturnType<typeof useSpring>;
  pointerY: ReturnType<typeof useSpring>;
  variant: 'desktop-backdrop' | 'mobile-banner';
}

interface DriftingLeafSpec {
  id: number;
  depth: 'far' | 'mid' | 'near';
  startX: string;
  startY: string;
  size: number;
  color: string;
  colorDark: string;
  vein: string;
  duration: number;
  delay: number;
  driftX: number;
  driftY: number;
  spinZ: number;
  spinX: number;
}

// Muted, natural gouache-toned leaves matching the sunlit study room (sage, olive, warm ochre)
const DESKTOP_LEAVES: DriftingLeafSpec[] = [
  { id: 1, depth: 'near', startX: '2%', startY: '16%', size: 22, color: '#8ab07d', colorDark: '#4f7349', vein: '#e7f1df', duration: 9.8, delay: 0.2, driftX: 190, driftY: 135, spinZ: 220, spinX: 180 },
  { id: 2, depth: 'mid', startX: '14%', startY: '6%', size: 17, color: '#a2bf8b', colorDark: '#658555', vein: '#f0f6e6', duration: 11.2, delay: 2.1, driftX: 165, driftY: 155, spinZ: -200, spinX: 160 },
  { id: 3, depth: 'far', startX: '26%', startY: '12%', size: 14, color: '#b4c79a', colorDark: '#7a9464', vein: '#f5f8ee', duration: 12.6, delay: 4.0, driftX: 145, driftY: 120, spinZ: 250, spinX: 150 },
  { id: 4, depth: 'mid', startX: '34%', startY: '28%', size: 16, color: '#91b07f', colorDark: '#57784d', vein: '#e8f1e0', duration: 10.6, delay: 1.4, driftX: 150, driftY: 115, spinZ: -185, spinX: 170 },
  { id: 5, depth: 'near', startX: '8%', startY: '48%', size: 19, color: '#c4b87c', colorDark: '#8d8048', vein: '#f8f3dc', duration: 10.4, delay: 3.3, driftX: 175, driftY: 95, spinZ: 240, spinX: 200 },
  { id: 6, depth: 'far', startX: '20%', startY: '36%', size: 13, color: '#98b48a', colorDark: '#5e7a55', vein: '#edf4e7', duration: 13.0, delay: 5.2, driftX: 135, driftY: 110, spinZ: -230, spinX: 145 }
];

const MOBILE_LEAVES: DriftingLeafSpec[] = DESKTOP_LEAVES.slice(0, 4).map((item, i) => ({
  ...item,
  startX: `${(i * 22 + 4) % 72}%`,
  startY: `${(i * 15 + 8) % 52}%`,
  size: Math.max(12, item.size - 4),
  driftX: Math.round(item.driftX * 0.55),
  driftY: Math.round(item.driftY * 0.48)
}));

// Warm sunlit dust motes suspended in window beams
const SUN_MOTES = [
  { id: 1, x: '11%', y: '22%', s: 4, d: 6.2, delay: 0 },
  { id: 2, x: '18%', y: '34%', s: 3, d: 7.4, delay: 1.1 },
  { id: 3, x: '24%', y: '18%', s: 4, d: 6.8, delay: 0.5 },
  { id: 4, x: '29%', y: '44%', s: 3, d: 7.9, delay: 2.0 },
  { id: 5, x: '16%', y: '52%', s: 3.5, d: 6.5, delay: 1.6 },
  { id: 6, x: '36%', y: '30%', s: 3, d: 7.1, delay: 0.8 },
  { id: 7, x: '44%', y: '50%', s: 4, d: 6.9, delay: 2.4 },
  { id: 8, x: '50%', y: '60%', s: 3.5, d: 5.8, delay: 0.3 },
  { id: 9, x: '22%', y: '64%', s: 3, d: 7.6, delay: 1.9 },
  { id: 10, x: '31%', y: '24%', s: 3, d: 8.2, delay: 2.8 }
];

function LeafGlyph({ spec, className }: { spec: DriftingLeafSpec; className?: string }) {
  return (
    <svg viewBox="0 0 38 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`desk-leaf-${spec.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={spec.color} />
          <stop offset="100%" stopColor={spec.colorDark} />
        </linearGradient>
      </defs>
      <path d="M2,12 C10,2 28,2 36,12 C28,22 10,22 2,12 Z" fill={`url(#desk-leaf-${spec.id})`} />
      <path
        d="M5,12 Q19,10.8 33,12"
        fill="none"
        stroke={spec.vein}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M12,11.6 Q16,7 21,6 M18,12 Q22,16.5 27,17.5"
        fill="none"
        stroke={spec.vein}
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.44"
      />
    </svg>
  );
}

function SteamWisps({ className }: { className?: string }) {
  return (
    <div className={`pointer-events-none relative ${className ?? ''}`} aria-hidden="true">
      {[0, 1, 2].map((idx) => (
        <motion.svg
          key={idx}
          viewBox="0 0 24 54"
          className="absolute bottom-0 w-4 h-11 text-[#fff9ec]/80"
          style={{ left: `${idx * 7}px` }}
          initial={{ y: 4, opacity: 0, scaleY: 0.75 }}
          animate={{
            y: [4, -14, -30],
            x: [0, idx % 2 === 0 ? 3 : -3, idx % 2 === 0 ? -2 : 3],
            opacity: [0, 0.58, 0],
            scaleY: [0.75, 1.05, 1.25]
          }}
          transition={{
            duration: 3.4 + idx * 0.45,
            delay: idx * 1.05,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
        >
          <path
            d="M12,52 C5,42 19,32 12,21 C6,11 17,6 12,1"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </motion.svg>
      ))}
    </div>
  );
}

export default function AnimatedBotanicalScene({
  pointerX,
  pointerY,
  variant
}: AnimatedBotanicalSceneProps) {
  const prefersReduced = useReducedMotion();

  // Tactile 3D depth parallax driven by mouse, touch, and gyroscope
  const desktopImgX = useTransform(pointerX, [-1, 1], [-18, 18]);
  const desktopImgY = useTransform(pointerY, [-1, 1], [-12, 12]);
  const desktopRotateY = useTransform(pointerX, [-1, 1], [-5.2, 5.2]);
  const desktopRotateX = useTransform(pointerY, [-1, 1], [3.6, -3.6]);

  const desktopDepthX = useTransform(pointerX, [-1, 1], [-30, 30]);
  const desktopDepthY = useTransform(pointerY, [-1, 1], [-20, 20]);

  const mobileImgX = useTransform(pointerX, [-1, 1], [-14, 14]);
  const mobileImgY = useTransform(pointerY, [-1, 1], [-9, 9]);
  const mobileRotateY = useTransform(pointerX, [-1, 1], [-6.5, 6.5]);
  const mobileRotateX = useTransform(pointerY, [-1, 1], [4.5, -4.5]);

  const mobileDepthX = useTransform(pointerX, [-1, 1], [-24, 24]);
  const mobileDepthY = useTransform(pointerY, [-1, 1], [-16, 16]);

  const brandX = useTransform(pointerX, [-1, 1], [-7, 7]);
  const brandY = useTransform(pointerY, [-1, 1], [-4, 4]);

  const sheenX = useTransform(pointerX, [-1, 1], [-22, 22]);

  if (variant === 'mobile-banner') {
    return (
      <div
        className="relative w-full h-[30vh] min-h-[192px] max-h-[272px] [@media(max-height:700px)]:h-[25vh] [@media(max-height:700px)]:min-h-[160px] [@media(max-height:700px)]:max-h-[188px] [@media(max-height:520px)]:h-[138px] [@media(max-height:520px)]:min-h-[130px] [@media(min-height:820px)]:h-[32vh] [@media(min-height:820px)]:max-h-[284px] sm:h-[33vh] sm:max-h-[300px] overflow-hidden select-none bg-[#d8dfce]"
        style={{ perspective: '920px' }}
        aria-hidden="true"
      >
        {/* 3D Camera Plane: idle gentle breathing + responsive pointer/touch/gyro tilt */}
        <motion.div
          style={
            prefersReduced
              ? undefined
              : {
                  x: mobileImgX,
                  y: mobileImgY,
                  rotateX: mobileRotateX,
                  rotateY: mobileRotateY,
                  transformStyle: 'preserve-3d'
                }
          }
          animate={
            prefersReduced
              ? undefined
              : {
                  scale: [1.08, 1.125, 1.08],
                  rotateZ: [-0.6, 0.6, -0.6]
                }
          }
          transition={{ duration: 8.2, repeat: Infinity, ease: 'easeInOut' }}
          className="relative w-full h-full brightness-[1.03] saturate-[1.08] contrast-[1.02]"
        >
          {/* Clean full-bleed cozy study desk illustration */}
          <img
            src={studyDeskMobileImg}
            alt="NeoNova cozy sunlit study desk"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[50%_54%]"
          />

          {/* Independently swaying feathered foliage planes for unmistakable 3D depth */}
          {!prefersReduced && (
            <>
              {/* Top-left overhanging leaves */}
              <motion.img
                src={studyDeskMobileImg}
                alt=""
                referrerPolicy="no-referrer"
                animate={{ rotate: [-2.6, 2.8, -2.6], x: [-3, 4, -3] }}
                transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 w-full h-full object-cover object-[50%_54%] pointer-events-none origin-top-left"
                style={{
                  WebkitMaskImage: 'radial-gradient(ellipse 30% 34% at 10% 14%, #000 32%, transparent 80%)',
                  maskImage: 'radial-gradient(ellipse 30% 34% at 10% 14%, #000 32%, transparent 80%)'
                }}
              />
              {/* Hanging pothos plant in woven macrame hanger */}
              <motion.img
                src={studyDeskMobileImg}
                alt=""
                referrerPolicy="no-referrer"
                animate={{ rotate: [-2.2, 2.4, -2.2] }}
                transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                className="absolute inset-0 w-full h-full object-cover object-[50%_54%] pointer-events-none origin-[60%_0%]"
                style={{
                  WebkitMaskImage: 'radial-gradient(ellipse 18% 36% at 60% 22%, #000 32%, transparent 78%)',
                  maskImage: 'radial-gradient(ellipse 18% 36% at 60% 22%, #000 32%, transparent 78%)'
                }}
              />
              {/* Lower-left monstera plant breathing subtly */}
              <motion.img
                src={studyDeskMobileImg}
                alt=""
                referrerPolicy="no-referrer"
                animate={{ rotate: [1.8, -2.2, 1.8], scale: [1, 1.028, 1] }}
                transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }}
                className="absolute inset-0 w-full h-full object-cover object-[50%_54%] pointer-events-none origin-[14%_82%]"
                style={{
                  WebkitMaskImage: 'radial-gradient(ellipse 26% 36% at 12% 58%, #000 30%, transparent 78%)',
                  maskImage: 'radial-gradient(ellipse 26% 36% at 12% 58%, #000 30%, transparent 78%)'
                }}
              />
              {/* Right shelf trailing vine */}
              <motion.img
                src={studyDeskMobileImg}
                alt=""
                referrerPolicy="no-referrer"
                animate={{ rotate: [2.4, -2.8, 2.4] }}
                transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
                className="absolute inset-0 w-full h-full object-cover object-[50%_54%] pointer-events-none origin-top-right"
                style={{
                  WebkitMaskImage: 'radial-gradient(ellipse 18% 38% at 94% 22%, #000 30%, transparent 78%)',
                  maskImage: 'radial-gradient(ellipse 18% 38% at 94% 22%, #000 30%, transparent 78%)'
                }}
              />

              {/* Breathing warm brass desk lamp halo */}
              <motion.div
                animate={{ opacity: [0.22, 0.44, 0.22], scale: [0.92, 1.14, 0.92] }}
                transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute left-[76%] top-[28%] w-28 h-28 rounded-full bg-[radial-gradient(circle,rgba(255,220,140,0.68),rgba(244,183,95,0.2)_45%,transparent_72%)] mix-blend-screen"
              />

              {/* Gentle steam wisps curling from the ceramic mug */}
              <div className="absolute left-[56.5%] top-[48%] w-8 h-14">
                <SteamWisps className="w-full h-full" />
              </div>
            </>
          )}
        </motion.div>

        {/* Soft afternoon sunbeams from the garden window */}
        {!prefersReduced && (
          <>
            <motion.div
              animate={{ opacity: [0.14, 0.3, 0.14], x: [-18, 24, -18], rotate: [-20, -13, -20] }}
              transition={{ duration: 7.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-12 left-[14%] w-36 h-[155%] bg-gradient-to-b from-amber-100/75 via-yellow-50/24 to-transparent blur-xl origin-top pointer-events-none"
            />
            <motion.div
              animate={{ opacity: [0.1, 0.22, 0.1], x: [14, -20, 14], rotate: [-14, -22, -14] }}
              transition={{ duration: 8.6, repeat: Infinity, ease: 'easeInOut', delay: 1.4 }}
              className="absolute -top-12 left-[38%] w-24 h-[145%] bg-gradient-to-b from-amber-50/65 via-lime-50/15 to-transparent blur-xl origin-top pointer-events-none"
            />
          </>
        )}

        {/* Foreground parallax plane: soft golden dust motes & a few gentle drifting leaves */}
        {!prefersReduced && (
          <motion.div
            style={{ x: mobileDepthX, y: mobileDepthY, transformStyle: 'preserve-3d' }}
            className="absolute inset-0 pointer-events-none"
          >
            {MOBILE_LEAVES.map((item) => (
              <motion.div
                key={item.id}
                style={{
                  left: item.startX,
                  top: item.startY,
                  width: item.size,
                  filter: item.depth === 'far' ? 'blur(0.6px)' : undefined
                }}
                className="absolute drop-shadow-[0_5px_7px_rgba(32,48,34,0.22)]"
                initial={{ x: 0, y: 0, rotateZ: 0, rotateY: 0, opacity: 0 }}
                animate={{
                  x: [0, item.driftX * 0.5, item.driftX],
                  y: [0, item.driftY * 0.45, item.driftY],
                  rotateZ: [0, item.spinZ * 0.5, item.spinZ],
                  rotateY: [0, 180, 360],
                  opacity: [0, 0.78, 0]
                }}
                transition={{
                  duration: item.duration,
                  delay: item.delay,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
              >
                <LeafGlyph spec={item} className="w-full h-auto" />
              </motion.div>
            ))}

            {SUN_MOTES.slice(0, 6).map((m) => (
              <motion.div
                key={m.id}
                style={{ left: `${parseInt(m.x, 10) * 1.6}%`, top: m.y, width: m.s, height: m.s }}
                className="absolute rounded-full bg-amber-100/95 shadow-[0_0_8px_rgba(255,243,196,0.9)]"
                animate={{
                  y: [0, -22, 0],
                  x: [0, 12, 0],
                  opacity: [0.18, 0.9, 0.18],
                  scale: [0.85, 1.4, 0.85]
                }}
                transition={{
                  duration: m.d,
                  delay: m.delay,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
              />
            ))}
          </motion.div>
        )}

        {/* Subtle dark-to-transparent top gradient overlay (top 45%) for crisp logo & Guest button contrast */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[45%] z-[5]"
          style={{ background: 'linear-gradient(to bottom, rgba(0, 0, 0, 0.45), transparent)' }}
        />

        {/* Subtle 3D glossy glass sheen on tilt */}
        {!prefersReduced && (
          <motion.div
            style={{ x: sheenX }}
            className="pointer-events-none absolute inset-y-0 -left-1/3 w-2/3 bg-gradient-to-r from-transparent via-white/14 to-transparent skew-x-[-18deg] mix-blend-soft-light"
          />
        )}

        {/* NeoNova Brand Mark top-left inside subtle frosted pill container */}
        <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] sm:left-4 z-10 flex items-center gap-2 [@media(max-width:359px)]:gap-1.5 rounded-full bg-[#0d2420]/40 backdrop-blur-sm border border-white/22 pl-1.5 pr-3 [@media(max-width:359px)]:pr-2.5 py-1 shadow-sm pointer-events-none">
          <div className="w-7 h-7 rounded-full bg-white/95 shadow-xs flex items-center justify-center shrink-0">
            <NeoNovaLogo size={20} />
          </div>
          <div className="text-white">
            <p className="font-['Fraunces',Georgia,serif] text-[13px] [@media(max-width:359px)]:text-[12px] font-bold leading-tight tracking-tight">NeoNova</p>
            <p className="font-['DM_Sans',system-ui,sans-serif] text-[9.5px] [@media(max-width:359px)]:text-[9px] font-medium text-white/90 leading-tight">AI Study Studio</p>
          </div>
        </div>

        {/* Flowing organic curved wave seamlessly blending into the warm sage-linen login panel */}
        <svg
          viewBox="0 0 600 54"
          preserveAspectRatio="none"
          className="absolute -bottom-px left-0 w-full h-10 [@media(max-height:700px)]:h-7 [@media(min-height:820px)]:h-11 text-[#edf2ec] pointer-events-none z-10"
        >
          <path
            fill="currentColor"
            d="M0,54 L0,24 C135,0 255,48 395,20 C488,2 548,34 600,16 L600,54 Z"
          />
        </svg>
      </div>
    );
  }

  // DESKTOP / TABLET FULL-BLEED 3D SIDEWAYS STUDY DESK DIORAMA
  return (
    <div
      className="absolute inset-0 overflow-hidden select-none bg-[#edf2ec] pointer-events-none"
      style={{ perspective: '1150px' }}
      aria-hidden="true"
    >
      {/* Main 3D Camera Plane: Warm sunlit cozy study desk + gentle breathing + responsive tilt */}
      <motion.div
        style={
          prefersReduced
            ? undefined
            : {
                x: desktopImgX,
                y: desktopImgY,
                rotateX: desktopRotateX,
                rotateY: desktopRotateY,
                transformStyle: 'preserve-3d'
              }
        }
        animate={
          prefersReduced
            ? undefined
            : {
                scale: [1.055, 1.09, 1.055],
                rotateZ: [-0.35, 0.35, -0.35]
              }
        }
        transition={{ duration: 8.8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-4 -bottom-4 -left-6 -right-12 brightness-[1.03] saturate-[1.08] contrast-[1.02]"
      >
        {/* Base Sideways Split Illustration */}
        <img
          src={studyDeskDesktopImg}
          alt="NeoNova cozy sunlit study desk"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />

        {/* Feathered 3D Foliage & Hanging Plant Layers aligned accurately to the painted study room */}
        {!prefersReduced && (
          <>
            {/* Top-left hanging pothos & window canopy */}
            <motion.img
              src={studyDeskDesktopImg}
              alt=""
              referrerPolicy="no-referrer"
              animate={{ rotate: [-2.4, 2.8, -2.4], x: [-3, 5, -3] }}
              transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 w-full h-full object-cover object-center origin-[5%_6%]"
              style={{
                WebkitMaskImage: 'radial-gradient(ellipse 14% 26% at 6% 24%, #000 32%, transparent 80%)',
                maskImage: 'radial-gradient(ellipse 14% 26% at 6% 24%, #000 32%, transparent 80%)'
              }}
            />

            {/* Lower-left potted monstera */}
            <motion.img
              src={studyDeskDesktopImg}
              alt=""
              referrerPolicy="no-referrer"
              animate={{ rotate: [1.8, -2.2, 1.8], scale: [1, 1.028, 1] }}
              transition={{ duration: 6.4, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
              className="absolute inset-0 w-full h-full object-cover object-center origin-[6%_82%]"
              style={{
                WebkitMaskImage: 'radial-gradient(ellipse 14% 26% at 7% 64%, #000 32%, transparent 80%)',
                maskImage: 'radial-gradient(ellipse 14% 26% at 7% 64%, #000 32%, transparent 80%)'
              }}
            />

            {/* Center-right macrame hanging pothos near the wall shelf */}
            <motion.img
              src={studyDeskDesktopImg}
              alt=""
              referrerPolicy="no-referrer"
              animate={{ rotate: [-2.1, 2.3, -2.1] }}
              transition={{ duration: 6.0, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              className="absolute inset-0 w-full h-full object-cover object-center origin-[39%_18%]"
              style={{
                WebkitMaskImage: 'radial-gradient(ellipse 10% 24% at 39% 38%, #000 30%, transparent 78%)',
                maskImage: 'radial-gradient(ellipse 10% 24% at 39% 38%, #000 30%, transparent 78%)'
              }}
            />

            {/* Subtle top-right & bottom-right sage sprigs over the linen background */}
            <motion.img
              src={studyDeskDesktopImg}
              alt=""
              referrerPolicy="no-referrer"
              animate={{ rotate: [-2.6, 2.6, -2.6] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              className="absolute inset-0 w-full h-full object-cover object-center origin-top-right"
              style={{
                WebkitMaskImage: 'radial-gradient(ellipse 14% 18% at 93% 9%, #000 40%, transparent 84%)',
                maskImage: 'radial-gradient(ellipse 14% 18% at 93% 9%, #000 40%, transparent 84%)'
              }}
            />
            <motion.img
              src={studyDeskDesktopImg}
              alt=""
              referrerPolicy="no-referrer"
              animate={{ rotate: [2.4, -2.4, 2.4] }}
              transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 1.0 }}
              className="absolute inset-0 w-full h-full object-cover object-center origin-bottom-right"
              style={{
                WebkitMaskImage: 'radial-gradient(ellipse 13% 20% at 94% 90%, #000 40%, transparent 84%)',
                maskImage: 'radial-gradient(ellipse 13% 20% at 94% 90%, #000 40%, transparent 84%)'
              }}
            />

            {/* Warm breathing glow centered on the brass architect desk lamp */}
            <motion.div
              animate={{ opacity: [0.22, 0.46, 0.22], scale: [0.92, 1.15, 0.92] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute left-[47.5%] top-[43%] w-40 h-40 rounded-full bg-[radial-gradient(circle,rgba(255,219,138,0.68),rgba(244,183,95,0.22)_44%,transparent_72%)] mix-blend-screen"
            />

            {/* Gentle rising steam wisps above the ceramic coffee mug */}
            <div className="absolute left-[36.6%] top-[53%] w-9 h-14">
              <SteamWisps className="w-full h-full" />
            </div>
          </>
        )}
      </motion.div>

      {/* Soft natural sage-parchment wash keeping the right card column cohesive and calm */}
      <div
        className="pointer-events-none absolute inset-0 mix-blend-multiply"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, transparent 56%, rgba(232, 238, 231, 0.36) 63%, rgba(233, 237, 229, 0.58) 100%)'
        }}
      />

      {/* Whisper-soft cotton paper grain matching the hand-painted gouache texture */}
      <svg
        className="pointer-events-none absolute inset-y-0 right-0 w-[44%] h-full opacity-[0.04] mix-blend-multiply"
        aria-hidden="true"
      >
        <filter id="neo-cotton-paper">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#neo-cotton-paper)" />
      </svg>

      {/* Afternoon Sunbeams streaming gently through the garden window */}
      {!prefersReduced && (
        <div className="absolute inset-y-0 left-0 w-[56%] overflow-hidden pointer-events-none">
          <motion.div
            animate={{ opacity: [0.14, 0.32, 0.14], x: [-24, 38, -24], rotate: [-20, -13, -20] }}
            transition={{ duration: 7.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-24 left-[12%] w-48 h-[155%] bg-gradient-to-b from-amber-100/75 via-yellow-50/24 to-transparent blur-2xl origin-top"
          />
          <motion.div
            animate={{ opacity: [0.09, 0.22, 0.09], x: [18, -26, 18], rotate: [-24, -17, -24] }}
            transition={{ duration: 9.0, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
            className="absolute -top-24 left-[36%] w-36 h-[150%] bg-gradient-to-b from-amber-50/60 via-lime-50/16 to-transparent blur-2xl origin-top"
          />
        </div>
      )}

      {/* Subtle 3D tilt sheen sliding smoothly across the glass */}
      {!prefersReduced && (
        <motion.div
          style={{ x: sheenX }}
          className="absolute inset-y-0 -left-1/4 w-1/2 bg-gradient-to-r from-transparent via-white/14 to-transparent skew-x-[-20deg] pointer-events-none mix-blend-soft-light"
        />
      )}

      {/* Foreground 3D Parallax Plane: Warm dust motes & subtle natural drifting leaves */}
      {!prefersReduced && (
        <motion.div
          style={{ x: desktopDepthX, y: desktopDepthY, transformStyle: 'preserve-3d' }}
          className="absolute inset-0 pointer-events-none"
        >
          {DESKTOP_LEAVES.map((item) => (
            <motion.div
              key={item.id}
              style={{
                left: item.startX,
                top: item.startY,
                width: item.size,
                filter: item.depth === 'far' ? 'blur(0.8px)' : undefined
              }}
              className="absolute drop-shadow-[0_6px_8px_rgba(32,48,34,0.24)]"
              initial={{ x: 0, y: 0, rotateZ: 0, rotateY: 0, rotateX: 0, opacity: 0 }}
              animate={{
                x: [0, item.driftX * 0.45, item.driftX],
                y: [0, item.driftY * 0.4, item.driftY],
                rotateZ: [0, item.spinZ * 0.5, item.spinZ],
                rotateY: [0, 180, 360],
                rotateX: [0, item.spinX * 0.5, item.spinX],
                opacity: [0, 0.78, 0]
              }}
              transition={{
                duration: item.duration,
                delay: item.delay,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            >
              <LeafGlyph spec={item} className="w-full h-auto" />
            </motion.div>
          ))}

          {SUN_MOTES.map((m) => (
            <motion.div
              key={m.id}
              style={{ left: m.x, top: m.y, width: m.s, height: m.s }}
              className="absolute rounded-full bg-amber-100/95 shadow-[0_0_9px_rgba(255,243,196,0.92)]"
              animate={{
                y: [0, -30, 0],
                x: [0, 18, 0],
                opacity: [0.16, 0.92, 0.16],
                scale: [0.85, 1.45, 0.85]
              }}
              transition={{
                duration: m.d,
                delay: m.delay,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            />
          ))}
        </motion.div>
      )}

      {/* Subtle top-left readability scrim on desktop */}
      <div
        className="pointer-events-none absolute top-0 left-0 w-[56%] h-[30%] z-[5]"
        style={{ background: 'linear-gradient(to bottom, rgba(0, 0, 0, 0.34), transparent)' }}
      />

      {/* NeoNova Brand Mark placed top-left floating slightly forward in 3D inside soft frosted pill */}
      <motion.div
        style={prefersReduced ? undefined : { x: brandX, y: brandY }}
        className="relative z-10 inline-flex items-center gap-2.5 m-5 sm:m-6 rounded-full bg-[#0d2420]/38 backdrop-blur-sm border border-white/22 pl-2 pr-4 py-1.5 shadow-md"
      >
        <div className="w-8 h-8 rounded-full bg-white/95 shadow-sm flex items-center justify-center shrink-0">
          <NeoNovaLogo size={22} />
        </div>
        <div className="text-white">
          <p className="font-['Fraunces',Georgia,serif] text-[15px] font-bold leading-tight tracking-tight">NeoNova</p>
          <p className="font-['DM_Sans',system-ui,sans-serif] text-[10.5px] font-medium text-white/90 leading-tight">AI Study Studio</p>
        </div>
      </motion.div>
    </div>
  );
}
