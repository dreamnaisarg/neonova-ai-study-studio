import React, { useState, useEffect, useRef, useMemo, useCallback, Component } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Search,
  X,
  RotateCcw,
  Tag,
  HelpCircle,
  Sparkles,
  BookOpen,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Layers,
  Eye,
  Send,
  AlertCircle,
  Play,
  Pause,
  Compass,
  Award,
  Lightbulb,
  ArrowRight,
  RefreshCw,
  Box,
  MapPin,
  Activity,
} from 'lucide-react';
import {
  BODY_SYSTEMS,
  BODY_SYSTEM_MAP,
  GRADE_BANDS,
  HUMAN_ORGANS,
  HUMAN_ORGAN_MAP,
  SYSTEM_QUIZZES,
  getOrgansBySystem,
  resolveGradeBand,
  searchOrgans,
} from '../../lib/humanBodyExplorer/anatomyData';
import {
  AnatomyQuizQuestion,
  BodySystemId,
  CameraPresetId,
  ExplorerMode,
  OrganInfo,
} from '../../lib/humanBodyExplorer/types';
import { buildHumanBodyModel, HumanBodyRig } from '../../lib/humanBodyExplorer/humanBodyBuilder';
import { EduTab } from './EduSidebar';

interface HumanBodyExplorerViewProps {
  currentGrade?: string;
  onGradeChange?: (grade: string) => void;
  adjustXP?: (delta: number) => void;
  onNavigateTab?: (tab: EduTab) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  organName?: string;
}

interface ProjectedLabel {
  id: string;
  name: string;
  x: number;
  y: number;
  accentColor: string;
  isSelected: boolean;
  isTarget: boolean;
}

const GRADE_OPTIONS = Array.from({ length: 12 }, (_, idx) => `Grade ${idx + 1}`);

const CAMERA_PRESETS: Record<CameraPresetId, { pos: [number, number, number]; target: [number, number, number] }> = {
  front: { pos: [0, 1.18, 3.05], target: [0, 1.0, 0] },
  side: { pos: [3.0, 1.15, 0.25], target: [0, 1.0, 0] },
  back: { pos: [0, 1.18, -3.05], target: [0, 1.0, 0] },
  reset: { pos: [0.35, 1.2, 3.1], target: [0, 0.98, 0] },
};

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// =========================================================================
// ERROR BOUNDARY (graceful fallback if rendering throws unexpectedly)
// =========================================================================
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ExplorerErrorBoundary extends Component<{ children: React.ReactNode; onReset?: () => void }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode; onReset?: () => void }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unable to load the interactive body view.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-50 text-center">
          <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center mb-3">
            <AlertCircle size={24} />
          </div>
          <h2 className="text-base font-bold text-slate-900">Human Body Explorer encountered a display issue</h2>
          <p className="text-xs text-slate-600 mt-1 max-w-md">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset?.();
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={14} /> Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// =========================================================================
// 2D INTERACTIVE SVG FALLBACK (for devices without WebGL or context loss)
// =========================================================================
const SVG_NODE_COORDS: Record<string, [number, number]> = {
  skull: [150, 36],
  brain: [150, 44],
  trachea: [150, 92],
  esophagus: [156, 102],
  heart: [158, 134],
  lungs_right: [122, 132],
  lungs_left: [178, 132],
  ribcage: [118, 152],
  pectorals: [182, 118],
  vessels: [148, 158],
  diaphragm: [150, 168],
  spine: [150, 198],
  spinal_cord: [138, 184],
  liver: [126, 190],
  gallbladder: [132, 206],
  stomach: [172, 196],
  pancreas: [156, 214],
  abs: [150, 224],
  kidneys: [124, 228],
  small_intestine: [150, 248],
  large_intestine: [176, 240],
  ureters: [136, 262],
  pelvis: [120, 276],
  bladder: [150, 286],
  biceps: [84, 154],
  arms_bones: [218, 186],
  quadriceps: [124, 344],
  legs_bones: [176, 392],
};

function AnatomySvgFallback({
  activeSystem,
  selectedOrganId,
  targetOrganId,
  onSelectOrgan,
  notice,
}: {
  activeSystem: BodySystemId | 'all';
  selectedOrganId: string | null;
  targetOrganId: string | null;
  onSelectOrgan: (organId: string) => void;
  notice?: string;
}) {
  const visibleOrgans = useMemo(
    () => (activeSystem === 'all' ? HUMAN_ORGANS : getOrgansBySystem(activeSystem)),
    [activeSystem]
  );

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-slate-50 p-4 overflow-hidden">
      {notice && (
        <div className="mb-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-600 flex items-center gap-1.5">
          <AlertCircle size={13} className="text-blue-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      <svg
        viewBox="0 0 300 470"
        className="h-full max-h-[520px] w-auto select-none"
        role="img"
        aria-label="Interactive 2D Human Body Diagram"
      >
        {/* Silhouette */}
        <g fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5">
          <ellipse cx="150" cy="46" rx="28" ry="34" />
          <rect x="137" y="76" width="26" height="24" rx="8" />
          <path d="M108 104 Q150 92 192 104 L204 168 Q194 230 190 278 Q174 300 150 302 Q126 300 110 278 Q106 230 96 168 Z" />
          {/* Arms */}
          <path d="M102 108 L68 214 L76 268 L90 266 L88 214 L112 132 Z" />
          <path d="M198 108 L232 214 L224 268 L210 266 L212 214 L188 132 Z" />
          {/* Legs */}
          <path d="M114 282 L106 432 L134 440 L144 300 Z" />
          <path d="M186 282 L194 432 L166 440 L156 300 Z" />
        </g>

        {/* Organ nodes */}
        {visibleOrgans.map((organ) => {
          const coords = SVG_NODE_COORDS[organ.id] || [150, 180];
          const isSelected = organ.id === selectedOrganId;
          const isTarget = organ.id === targetOrganId;
          const sys = BODY_SYSTEM_MAP[organ.system];
          return (
            <g
              key={organ.id}
              onClick={() => onSelectOrgan(organ.id)}
              className="cursor-pointer"
              role="button"
              aria-label={organ.name}
            >
              {(isSelected || isTarget) && (
                <circle
                  cx={coords[0]}
                  cy={coords[1]}
                  r="13"
                  fill="none"
                  stroke={isTarget ? '#7c3aed' : '#06b6d4'}
                  strokeWidth="2.5"
                />
              )}
              <circle
                cx={coords[0]}
                cy={coords[1]}
                r={isSelected || isTarget ? '8.5' : '7'}
                fill={isTarget ? '#7c3aed' : sys?.accentHex || '#2563eb'}
                stroke="#ffffff"
                strokeWidth="2"
              />
              {isSelected && (
                <text
                  x={coords[0] > 150 ? coords[0] - 16 : coords[0] + 16}
                  y={coords[1] + 4}
                  textAnchor={coords[0] > 150 ? 'end' : 'start'}
                  fontSize="11"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  {organ.name}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// =========================================================================
// MAIN VIEW
// =========================================================================
function HumanBodyExplorerInner({
  currentGrade = 'Grade 6',
  onGradeChange,
  adjustXP,
}: HumanBodyExplorerViewProps) {
  const [selectedGrade, setSelectedGrade] = useState<string>(currentGrade || 'Grade 6');
  const [activeMode, setActiveMode] = useState<ExplorerMode>('explore');
  const [activeSystem, setActiveSystem] = useState<BodySystemId | 'all'>('all');
  const [selectedOrganId, setSelectedOrganId] = useState<string>('heart');
  const [shellOpacity, setShellOpacity] = useState<number>(0.42);
  const [explodeAmount, setExplodeAmount] = useState<number>(0);
  const [isolateSystem, setIsolateSystem] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(false);
  const [motionEnabled, setMotionEnabled] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [use2DFallback, setUse2DFallback] = useState<boolean>(() => !detectWebGLSupport());
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [isLoading3D, setIsLoading3D] = useState<boolean>(() => detectWebGLSupport());
  const [webglError, setWebglError] = useState<string | null>(null);
  const [hoveredOrganName, setHoveredOrganName] = useState<string | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedLabel[]>([]);

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const searchWrapperRef = useRef<HTMLDivElement | null>(null);

  // Labeling Activity state
  const [labelSubMode, setLabelSubMode] = useState<'choice' | 'tap'>('choice');
  const [labelSystemFilter, setLabelSystemFilter] = useState<BodySystemId | 'all'>('all');
  const [labelQueue, setLabelQueue] = useState<string[]>([]);
  const [labelIndex, setLabelIndex] = useState<number>(0);
  const [labelOptions, setLabelOptions] = useState<OrganInfo[]>([]);
  const [labelScore, setLabelScore] = useState<number>(0);
  const [labelStreak, setLabelStreak] = useState<number>(0);
  const [labelFeedback, setLabelFeedback] = useState<{
    correct: boolean;
    message: string;
    answeredId?: string;
  } | null>(null);
  const [labelFinished, setLabelFinished] = useState<boolean>(false);

  // Quiz state
  const [quizSystem, setQuizSystem] = useState<BodySystemId | 'all'>('circulatory');
  const [quizQuestions, setQuizQuestions] = useState<AnatomyQuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [quizSelectedOpt, setQuizSelectedOpt] = useState<number | null>(null);
  const [quizShowHint, setQuizShowHint] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);

  // AI Tutor state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Sync external grade changes
  useEffect(() => {
    if (currentGrade && currentGrade !== selectedGrade) {
      setSelectedGrade(currentGrade);
    }
  }, [currentGrade]);

  const gradeBand = useMemo(() => resolveGradeBand(selectedGrade), [selectedGrade]);
  const gradeBandMeta = GRADE_BANDS[gradeBand];
  const selectedOrgan = useMemo(
    () => HUMAN_ORGAN_MAP[selectedOrganId] || HUMAN_ORGANS[0],
    [selectedOrganId]
  );
  const activeSystemInfo = activeSystem === 'all' ? null : BODY_SYSTEM_MAP[activeSystem];
  const organGradeContent = selectedOrgan.gradeContent[gradeBand];
  const systemOrgans = useMemo(
    () => (activeSystem === 'all' ? HUMAN_ORGANS : getOrgansBySystem(activeSystem)),
    [activeSystem]
  );
  const searchResults = useMemo(() => searchOrgans(searchQuery), [searchQuery]);

  // Close search dropdown on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Build labeling queue
  const startLabelingSession = useCallback(
    (systemFilter: BodySystemId | 'all' = labelSystemFilter) => {
      const pool = systemFilter === 'all' ? HUMAN_ORGANS : getOrgansBySystem(systemFilter);
      const picked = shuffleArray(pool).slice(0, Math.min(8, pool.length));
      const ids = picked.map((o) => o.id);
      setLabelSystemFilter(systemFilter);
      setLabelQueue(ids);
      setLabelIndex(0);
      setLabelScore(0);
      setLabelStreak(0);
      setLabelFeedback(null);
      setLabelFinished(false);
      if (ids[0]) {
        const target = HUMAN_ORGAN_MAP[ids[0]];
        const distractors = shuffleArray(HUMAN_ORGANS.filter((o) => o.id !== ids[0])).slice(0, 3);
        setLabelOptions(shuffleArray([target, ...distractors]));
        if (systemFilter !== 'all') {
          setActiveSystem(systemFilter);
        } else {
          setActiveSystem('all');
        }
      }
    },
    [labelSystemFilter]
  );

  // Build quiz
  const startQuiz = useCallback((sys: BodySystemId | 'all') => {
    setQuizSystem(sys);
    const pool =
      sys === 'all'
        ? shuffleArray(Object.values(SYSTEM_QUIZZES).flat()).slice(0, 10)
        : shuffleArray(SYSTEM_QUIZZES[sys] || []);
    setQuizQuestions(pool);
    setQuizIndex(0);
    setQuizSelectedOpt(null);
    setQuizShowHint(false);
    setQuizScore(0);
    setQuizFinished(false);
  }, []);

  useEffect(() => {
    if (activeMode === 'labeling' && labelQueue.length === 0) {
      startLabelingSession('all');
    }
    if (activeMode === 'quiz' && quizQuestions.length === 0) {
      startQuiz(quizSystem);
    }
  }, [activeMode, labelQueue.length, quizQuestions.length, quizSystem, startLabelingSession, startQuiz]);

  const activeLabelTargetId =
    activeMode === 'labeling' && !labelFinished ? labelQueue[labelIndex] || null : null;

  const targetOrganForHighlight =
    activeMode === 'labeling' && labelSubMode === 'choice' && !labelFinished
      ? activeLabelTargetId
      : activeMode === 'labeling' && labelFeedback
        ? activeLabelTargetId
        : null;

  // Focus refs for Three.js scene
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<HumanBodyRig | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const goalPosRef = useRef<THREE.Vector3 | null>(null);
  const goalTargetRef = useRef<THREE.Vector3 | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const hoveredOrganIdRef = useRef<string | null>(null);

  const viewStateRef = useRef({
    activeSystem,
    selectedOrganId,
    shellOpacity,
    explodeAmount,
    isolateSystem,
    showLabels,
    motionEnabled,
    targetOrganId: targetOrganForHighlight,
  });

  useEffect(() => {
    viewStateRef.current = {
      activeSystem,
      selectedOrganId,
      shellOpacity,
      explodeAmount,
      isolateSystem,
      showLabels,
      motionEnabled,
      targetOrganId: targetOrganForHighlight,
    };
    if (rigRef.current) {
      rigRef.current.applyViewState({
        activeSystem,
        selectedOrganId: activeMode === 'labeling' && labelSubMode === 'tap' && !labelFeedback ? null : selectedOrganId,
        hoveredOrganId: hoveredOrganIdRef.current,
        shellOpacity,
        explodeAmount,
        isolateSelectedSystem: isolateSystem,
        targetOrganId: targetOrganForHighlight,
      });
      requestRenderRef.current();
    }
  }, [
    activeSystem,
    selectedOrganId,
    shellOpacity,
    explodeAmount,
    isolateSystem,
    showLabels,
    motionEnabled,
    targetOrganForHighlight,
    activeMode,
    labelSubMode,
    labelFeedback,
  ]);

  const handleGradeChange = (newGrade: string) => {
    setSelectedGrade(newGrade);
    onGradeChange?.(newGrade);
  };

  const focusCameraOn = useCallback((pos: [number, number, number], target: [number, number, number]) => {
    goalPosRef.current = new THREE.Vector3(...pos);
    goalTargetRef.current = new THREE.Vector3(...target);
    requestRenderRef.current();
  }, []);

  const handleCameraPreset = (preset: CameraPresetId) => {
    const p = CAMERA_PRESETS[preset];
    focusCameraOn(p.pos, p.target);
  };

  const handleOrganSelection = useCallback(
    (organId: string, shouldFocusCamera = true) => {
      const organ = HUMAN_ORGAN_MAP[organId];
      if (!organ) return;

      // Handle interactive Tap-on-Body labeling activity
      if (activeMode === 'labeling' && labelSubMode === 'tap' && !labelFinished && !labelFeedback) {
        const targetId = labelQueue[labelIndex];
        const isCorrect = organId === targetId;
        setSelectedOrganId(organId);
        if (isCorrect) {
          setLabelScore((s) => s + 1);
          setLabelStreak((st) => st + 1);
          setLabelFeedback({
            correct: true,
            message: `Correct! You found the ${organ.name}.`,
            answeredId: organId,
          });
          adjustXP?.(15);
        } else {
          setLabelStreak(0);
          const expected = HUMAN_ORGAN_MAP[targetId];
          setLabelFeedback({
            correct: false,
            message: `That was the ${organ.name}. Look for the highlighted ${expected?.name || 'organ'}.`,
            answeredId: organId,
          });
        }
        return;
      }

      setSelectedOrganId(organId);
      if (shouldFocusCamera && !use2DFallback) {
        focusCameraOn(organ.cameraPosition, organ.cameraTarget);
      }
      if (activeMode === 'labeling' && labelSubMode === 'choice') {
        // Don't leave labeling mode
        return;
      }
    },
    [activeMode, labelSubMode, labelFinished, labelFeedback, labelQueue, labelIndex, adjustXP, use2DFallback, focusCameraOn]
  );

  // Ref wrapper so the Three.js pointer handler always sees latest callback
  const onSelectOrganRef = useRef(handleOrganSelection);
  useEffect(() => {
    onSelectOrganRef.current = handleOrganSelection;
  }, [handleOrganSelection]);

  // Focus camera onto the highlighted organ in Labeling Choice mode
  useEffect(() => {
    if (activeMode === 'labeling' && labelSubMode === 'choice' && targetOrganForHighlight) {
      const organ = HUMAN_ORGAN_MAP[targetOrganForHighlight];
      if (organ) {
        focusCameraOn(organ.cameraPosition, organ.cameraTarget);
      }
    }
  }, [activeMode, labelSubMode, targetOrganForHighlight, focusCameraOn]);

  // =========================================================================
  // THREE.JS INITIALIZATION (Mobile-optimized, RoomEnvironment, clean dispose)
  // =========================================================================
  useEffect(() => {
    if (use2DFallback) {
      setIsLoading3D(false);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId: number | null = null;
    let animFrameId: number | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let controls: OrbitControls | null = null;
    let rig: HumanBodyRig | null = null;
    let renderPending = false;
    let lastHoverCheck = 0;

    try {
      setIsLoading3D(true);
      setWebglError(null);
      setContextLost(false);

      const width = container.clientWidth || 640;
      const height = container.clientHeight || 480;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xf1f5f9);
      scene.fog = new THREE.Fog(0xf1f5f9, 7.5, 16);

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.08, 40);
      camera.position.set(...CAMERA_PRESETS.reset.pos);
      cameraRef.current = camera;

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
      rendererRef.current = renderer;

      // Detect software WebGL (SwiftShader / llvmpipe) to adapt frame pacing
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const gpuName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      const isSoftwareGl = /swiftshader|llvmpipe|software|subzero/i.test(gpuName);

      const maxDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(maxDpr);
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // Mount canvas into isolated empty div
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';

      // RoomEnvironment for crisp studio reflections on organic surfaces
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.72;
      roomEnv.dispose();

      // Clean bright studio lighting (warm key + cool sky fill + subtle violet/cyan rim)
      const hemi = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 1.15);
      hemi.position.set(0, 4, 0);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.75);
      keyLight.position.set(2.8, 3.8, 3.2);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 10;
        const d = 1.8;
        keyLight.shadow.camera.left = -d;
        keyLight.shadow.camera.right = d;
        keyLight.shadow.camera.top = d;
        keyLight.shadow.camera.bottom = -d;
        keyLight.shadow.bias = -0.0005;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.75);
      rimLight.position.set(-2.6, 2.2, -2.5);
      scene.add(rimLight);

      // Build human body
      rig = buildHumanBodyModel();
      rigRef.current = rig;
      scene.add(rig.root);

      const initialView = viewStateRef.current;
      rig.applyViewState({
        activeSystem: initialView.activeSystem,
        selectedOrganId: initialView.selectedOrganId,
        hoveredOrganId: null,
        shellOpacity: initialView.shellOpacity,
        explodeAmount: initialView.explodeAmount,
        isolateSelectedSystem: initialView.isolateSystem,
        targetOrganId: initialView.targetOrganId,
      });

      // OrbitControls
      controls = new OrbitControls(camera, renderer.domElement);
      controlsRef.current = controls;
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = true;
      controls.minDistance = 0.62;
      controls.maxDistance = 5.4;
      controls.maxPolarAngle = Math.PI * 0.54;
      controls.minPolarAngle = 0.14;
      controls.target.set(...CAMERA_PRESETS.reset.target);
      controls.update();

      // Cancel automated camera glide the moment user starts orbiting/zooming
      controls.addEventListener('start', () => {
        goalPosRef.current = null;
        goalTargetRef.current = null;
      });
      controls.addEventListener('change', () => {
        requestRender();
      });

      // WebGL context loss/restore handlers
      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

      // Project label positions when toggled
      const tmpVec = new THREE.Vector3();
      const updateLabelsProjection = () => {
        if (!viewStateRef.current.showLabels || !cameraRef.current || !container) {
          return;
        }
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        if (cw === 0 || ch === 0) return;

        const sys = viewStateRef.current.activeSystem;
        const selId = viewStateRef.current.selectedOrganId;
        const tgtId = viewStateRef.current.targetOrganId;
        const list = sys === 'all' ? HUMAN_ORGANS : getOrgansBySystem(sys);
        const next: ProjectedLabel[] = [];

        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          const entry = rig?.organs.get(o.id);
          if (!entry || !entry.group.visible) continue;

          tmpVec.set(o.labelAnchor[0], o.labelAnchor[1], o.labelAnchor[2]);
          tmpVec.addScaledVector(entry.explodeOffset, viewStateRef.current.explodeAmount);
          tmpVec.project(camera);

          if (tmpVec.z > 1 || tmpVec.z < -1) continue;
          const sx = (tmpVec.x * 0.5 + 0.5) * cw;
          const sy = (-tmpVec.y * 0.5 + 0.5) * ch;
          if (sx < 12 || sx > cw - 12 || sy < 12 || sy > ch - 12) continue;

          next.push({
            id: o.id,
            name: o.name,
            x: sx,
            y: sy,
            accentColor: BODY_SYSTEM_MAP[o.system]?.accentHex || '#2563eb',
            isSelected: o.id === selId,
            isTarget: o.id === tgtId,
          });
        }
        setProjectedLabels(next);
      };

      const renderFrame = (elapsedSec = 0) => {
        if (disposed || !renderer || !controls || !rig) return;
        renderPending = false;

        // Smooth camera damping toward selected organ/preset
        let stillGliding = false;
        if (goalPosRef.current && goalTargetRef.current) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPosRef.current.x, 6.5, 0.016);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPosRef.current.y, 6.5, 0.016);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPosRef.current.z, 6.5, 0.016);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, goalTargetRef.current.x, 6.5, 0.016);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, goalTargetRef.current.y, 6.5, 0.016);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, goalTargetRef.current.z, 6.5, 0.016);

          if (
            camera.position.distanceTo(goalPosRef.current) < 0.015 &&
            controls.target.distanceTo(goalTargetRef.current) < 0.01
          ) {
            camera.position.copy(goalPosRef.current);
            controls.target.copy(goalTargetRef.current);
            goalPosRef.current = null;
            goalTargetRef.current = null;
          } else {
            stillGliding = true;
          }
        }

        controls.update();
        rig.updateAnimation(elapsedSec, viewStateRef.current.motionEnabled && !isSoftwareGl);
        renderer.render(scene, camera);
        if (viewStateRef.current.showLabels) {
          updateLabelsProjection();
        }
        if (stillGliding) {
          requestRender();
        }
      };

      const requestRender = () => {
        if (disposed || renderPending) return;
        renderPending = true;
        rafId = requestAnimationFrame(() => renderFrame(performance.now() * 0.001));
      };
      requestRenderRef.current = requestRender;

      // Subtle physiological animation loop (heartbeat + breathing) on hardware GPUs
      const startTime = performance.now();
      const tickAnimation = () => {
        if (disposed) return;
        if (!isSoftwareGl && viewStateRef.current.motionEnabled && !document.hidden) {
          renderFrame((performance.now() - startTime) * 0.001);
        }
        animFrameId = requestAnimationFrame(tickAnimation);
      };
      if (!isSoftwareGl) {
        animFrameId = requestAnimationFrame(tickAnimation);
      } else {
        requestRender();
      }

      // Raycasting (click/tap distinguishes drag from select)
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      let pointerDownX = 0;
      let pointerDownY = 0;

      const pickOrganAt = (clientX: number, clientY: number): string | null => {
        if (!renderer || !rig) return null;
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return null;
        ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(rig.pickableMeshes, false);
        for (const hit of hits) {
          if (!hit.object.visible) continue;
          const sys = hit.object.userData?.system as BodySystemId | undefined;
          if (
            viewStateRef.current.activeSystem !== 'all' &&
            sys &&
            sys !== viewStateRef.current.activeSystem
          ) {
            continue;
          }
          const organId = hit.object.userData?.organId as string | undefined;
          if (organId && HUMAN_ORGAN_MAP[organId]) return organId;
        }
        return null;
      };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
      };

      const onPointerUp = (e: PointerEvent) => {
        const dx = e.clientX - pointerDownX;
        const dy = e.clientY - pointerDownY;
        if (Math.hypot(dx, dy) > 6) return;
        const hitId = pickOrganAt(e.clientX, e.clientY);
        if (hitId) {
          onSelectOrganRef.current(hitId, true);
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (e.buttons !== 0 || isSoftwareGl) return;
        const now = performance.now();
        if (now - lastHoverCheck < 55) return;
        lastHoverCheck = now;

        const hitId = pickOrganAt(e.clientX, e.clientY);
        if (hitId !== hoveredOrganIdRef.current) {
          hoveredOrganIdRef.current = hitId;
          setHoveredOrganName(hitId ? HUMAN_ORGAN_MAP[hitId]?.name || null : null);
          if (renderer) {
            renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
          }
          rig?.applyViewState({
            activeSystem: viewStateRef.current.activeSystem,
            selectedOrganId: viewStateRef.current.selectedOrganId,
            hoveredOrganId: hitId,
            shellOpacity: viewStateRef.current.shellOpacity,
            explodeAmount: viewStateRef.current.explodeAmount,
            isolateSelectedSystem: viewStateRef.current.isolateSystem,
            targetOrganId: viewStateRef.current.targetOrganId,
          });
          requestRender();
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointermove', onPointerMove);

      // Resize observer
      resizeObserver = new ResizeObserver((entries) => {
        if (disposed || !renderer || !cameraRef.current) return;
        const entry = entries[0];
        if (!entry) return;
        const w = Math.max(200, Math.floor(entry.contentRect.width));
        const h = Math.max(240, Math.floor(entry.contentRect.height));
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      });
      resizeObserver.observe(container);

      setIsLoading3D(false);

      return () => {
        disposed = true;
        if (rafId !== null) cancelAnimationFrame(rafId);
        if (animFrameId !== null) cancelAnimationFrame(animFrameId);
        resizeObserver?.disconnect();
        renderer?.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer?.domElement.removeEventListener('pointerup', onPointerUp);
        renderer?.domElement.removeEventListener('pointermove', onPointerMove);
        renderer?.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer?.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        controls?.dispose();
        rig?.dispose();
        envTarget?.dispose();
        pmrem?.dispose();
        renderer?.dispose();
        rigRef.current = null;
        rendererRef.current = null;
        controlsRef.current = null;
        cameraRef.current = null;
      };
    } catch (err) {
      setIsLoading3D(false);
      setWebglError(err instanceof Error ? err.message : 'Unable to start 3D graphics.');
      setUse2DFallback(true);
      return undefined;
    }
  }, [use2DFallback]);

  // Clear projected labels when hidden
  useEffect(() => {
    if (!showLabels) {
      setProjectedLabels([]);
    } else {
      requestRenderRef.current();
    }
  }, [showLabels]);

  // Labeling actions
  const submitLabelChoice = (chosenId: string) => {
    if (labelFeedback || labelFinished) return;
    const targetId = labelQueue[labelIndex];
    const isCorrect = chosenId === targetId;
    const target = HUMAN_ORGAN_MAP[targetId];
    if (isCorrect) {
      setLabelScore((s) => s + 1);
      setLabelStreak((st) => st + 1);
      setSelectedOrganId(targetId);
      setLabelFeedback({
        correct: true,
        message: `Correct! That highlighted organ is the ${target?.name}.`,
        answeredId: chosenId,
      });
      adjustXP?.(15);
    } else {
      setLabelStreak(0);
      setLabelFeedback({
        correct: false,
        message: `Not quite. The correct answer is the ${target?.name}.`,
        answeredId: chosenId,
      });
    }
  };

  const nextLabelItem = () => {
    const nextIdx = labelIndex + 1;
    if (nextIdx >= labelQueue.length) {
      setLabelFinished(true);
      setLabelFeedback(null);
      return;
    }
    const nextTargetId = labelQueue[nextIdx];
    const target = HUMAN_ORGAN_MAP[nextTargetId];
    const distractors = shuffleArray(HUMAN_ORGANS.filter((o) => o.id !== nextTargetId)).slice(0, 3);
    setLabelIndex(nextIdx);
    setLabelOptions(shuffleArray([target, ...distractors]));
    setLabelFeedback(null);
  };

  // Quiz actions
  const currentQuizQ = quizQuestions[quizIndex];
  const answerQuiz = (optIndex: number) => {
    if (quizSelectedOpt !== null || !currentQuizQ) return;
    setQuizSelectedOpt(optIndex);
    if (optIndex === currentQuizQ.correctIndex) {
      setQuizScore((s) => s + 1);
      adjustXP?.(10);
    }
    setSelectedOrganId(currentQuizQ.organId);
    const organ = HUMAN_ORGAN_MAP[currentQuizQ.organId];
    if (organ && !use2DFallback) {
      focusCameraOn(organ.cameraPosition, organ.cameraTarget);
    }
  };

  const nextQuizQuestion = () => {
    if (quizIndex + 1 >= quizQuestions.length) {
      setQuizFinished(true);
      return;
    }
    setQuizIndex((i) => i + 1);
    setQuizSelectedOpt(null);
    setQuizShowHint(false);
  };

  // AI Tutor action
  const sendAnatomyQuestion = async (promptText?: string) => {
    const q = (promptText ?? chatInput).trim();
    if (!q || chatLoading) return;
    setChatError(null);
    if (!promptText) setChatInput('');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: q,
      organName: selectedOrgan.name,
    };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setChatLoading(true);

    try {
      const res = await fetch('/api/anatomy/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organId: selectedOrgan.id,
          organName: selectedOrgan.name,
          system: BODY_SYSTEM_MAP[selectedOrgan.system]?.name || selectedOrgan.system,
          grade: selectedGrade,
          question: q,
          history: chatMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.answer) {
        throw new Error(data?.error || 'Could not reach the anatomy tutor right now.');
      }
      setChatMessages([
        ...nextHistory,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: String(data.answer),
          organName: selectedOrgan.name,
        },
      ]);
      adjustXP?.(5);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to get an explanation right now. Please try again.');
    } finally {
      setChatLoading(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  const askAiAboutCurrentOrgan = () => {
    setActiveMode('assistant');
    sendAnatomyQuestion(`Explain the ${selectedOrgan.name} in simple words for ${selectedGrade} and tell me why it matters.`);
  };

  const starterPrompts = [
    `What does the ${selectedOrgan.name} do?`,
    `How does the ${selectedOrgan.name} work with other organs?`,
    `Give me a fun fact about the ${selectedOrgan.name}.`,
    `How can I keep my ${selectedOrgan.name} healthy?`,
  ];

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 bg-white text-slate-900 overflow-hidden">
      {/* ================================================================= */}
      {/* COMPACT TOP HEADER BAR                                            */}
      {/* ================================================================= */}
      <header className="shrink-0 bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex flex-wrap items-center gap-2.5 sm:gap-3 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 text-white flex items-center justify-center shrink-0">
            <Activity size={17} />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 truncate">
              NeoNova Human Body Explorer
            </h1>
            <p className="text-[11px] text-slate-500 hidden sm:block truncate">
              Interactive 3D Anatomy · 28 Organs · 7 Systems · {gradeBandMeta.rangeLabel}
            </p>
          </div>
        </div>

        {/* Search Organ Input */}
        <div ref={searchWrapperRef} className="relative flex-1 min-w-[160px] max-w-xs order-3 sm:order-2 w-full sm:w-auto">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 focus-within:border-cyan-500 focus-within:bg-white transition-colors">
            <Search size={14} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search organ (heart, brain, ribs...)"
              aria-label="Search any organ"
              className="w-full text-xs text-slate-800 placeholder-slate-400 bg-transparent focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
          {searchOpen && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg max-h-64 overflow-y-auto z-40 py-1">
              {searchResults.length === 0 ? (
                <div className="px-3 py-2.5 text-xs text-slate-500">No organs match "{searchQuery}".</div>
              ) : (
                searchResults.slice(0, 10).map((organ) => {
                  const sys = BODY_SYSTEM_MAP[organ.system];
                  return (
                    <button
                      key={organ.id}
                      type="button"
                      onClick={() => {
                        setActiveSystem('all');
                        setSelectedOrganId(organ.id);
                        setActiveMode('explore');
                        setSearchOpen(false);
                        setSearchQuery('');
                        if (!use2DFallback) {
                          focusCameraOn(organ.cameraPosition, organ.cameraTarget);
                        }
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">{organ.name}</div>
                        <div className="text-[10px] text-slate-500 truncate">{sys?.name}</div>
                      </div>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sys?.accentHex || '#2563eb' }}
                      />
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Grade 1–12 Selector */}
        <div className="flex items-center gap-1.5 order-2 sm:order-3 ml-auto sm:ml-0">
          <label htmlFor="anatomy-grade-select" className="text-[11px] font-semibold text-slate-500 hidden md:inline">
            Level:
          </label>
          <select
            id="anatomy-grade-select"
            value={selectedGrade}
            onChange={(e) => handleGradeChange(e.target.value)}
            className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            {GRADE_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        {/* Mode Switcher */}
        <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl order-4 w-full sm:w-auto justify-between sm:justify-start">
          {(
            [
              { id: 'explore', label: 'Explore', icon: Compass },
              { id: 'labeling', label: 'Labeling', icon: Tag },
              { id: 'quiz', label: 'Quiz', icon: HelpCircle },
              { id: 'assistant', label: 'AI Tutor', icon: Sparkles },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveMode(item.id)}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon size={13} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* ================================================================= */}
      {/* WORKSPACE: 3D/2D VIEWPORT + EDUCATIONAL PANEL                     */}
      {/* ================================================================= */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
        {/* LEFT: Interactive 3D Canvas Viewport */}
        <section className="relative h-[46vh] min-h-[320px] lg:h-full lg:flex-1 bg-slate-100 border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0 overflow-hidden">
          {/* Isolated WebGL Mount or 2D SVG Fallback */}
          {use2DFallback || contextLost ? (
            <AnatomySvgFallback
              activeSystem={activeSystem}
              selectedOrganId={
                activeMode === 'labeling' && labelSubMode === 'tap' && !labelFeedback ? null : selectedOrganId
              }
              targetOrganId={targetOrganForHighlight}
              onSelectOrgan={(id) => handleOrganSelection(id, false)}
              notice={
                contextLost
                  ? '3D graphics paused by device. Switched to interactive 2D diagram.'
                  : webglError
                    ? 'Interactive 2D diagram active (3D graphics unavailable on this device).'
                    : undefined
              }
            />
          ) : (
            <div ref={mountRef} className="w-full h-full" />
          )}

          {/* Projected 3D Labels Overlay (sibling layer, zero backdrop-filter) */}
          {!use2DFallback && !contextLost && showLabels && projectedLabels.length > 0 && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
              {projectedLabels.map((lbl) => (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => handleOrganSelection(lbl.id, true)}
                  style={{
                    transform: `translate(${Math.round(lbl.x)}px, ${Math.round(lbl.y)}px) translate(-50%, -100%)`,
                  }}
                  className={`absolute top-0 left-0 pointer-events-auto px-2 py-0.5 rounded-md text-[10px] font-bold border shadow-xs whitespace-nowrap cursor-pointer transition-colors ${
                    lbl.isTarget
                      ? 'bg-violet-600 text-white border-violet-700'
                      : lbl.isSelected
                        ? 'bg-cyan-600 text-white border-cyan-700'
                        : 'bg-white text-slate-800 border-slate-300 hover:border-blue-500'
                  }`}
                >
                  {lbl.name}
                </button>
              ))}
            </div>
          )}

          {/* Subtle Top-Left Status Badge (only when hovering or loading) */}
          {isLoading3D && !use2DFallback && (
            <div className="absolute inset-0 bg-slate-100/95 flex flex-col items-center justify-center z-20">
              <div className="w-9 h-9 rounded-full border-2 border-slate-200 border-t-cyan-600 animate-spin mb-3" />
              <p className="text-xs font-semibold text-slate-700">Loading 3D Human Body Model...</p>
            </div>
          )}

          {/* Top-Left Compact Hint / Hovered Organ Readout */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-2 z-10 pointer-events-none">
            {hoveredOrganName && !use2DFallback ? (
              <div className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 shadow-xs text-[11px] font-bold text-slate-900">
                {hoveredOrganName}
              </div>
            ) : (
              <div className="px-2.5 py-1 rounded-lg bg-white/95 border border-slate-200 shadow-xs text-[10px] font-medium text-slate-600">
                {use2DFallback ? 'Tap any organ dot' : 'Drag to rotate · Scroll to zoom · Tap organ'}
              </div>
            )}
          </div>

          {/* Top-Right Compact View Switch (2D/3D) + Camera Reset */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
            <button
              type="button"
              onClick={() => {
                setWebglError(null);
                setContextLost(false);
                setUse2DFallback((prev) => !prev);
              }}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-400 shadow-xs text-[11px] font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
              title="Toggle between interactive 3D and lightweight 2D diagram"
            >
              <Box size={12} className="text-blue-600" />
              <span>{use2DFallback ? '3D View' : '2D View'}</span>
            </button>
            {!use2DFallback && (
              <button
                type="button"
                onClick={() => handleCameraPreset('reset')}
                className="p-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400 shadow-xs text-slate-700 cursor-pointer"
                aria-label="Reset camera view"
                title="Reset camera"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>

          {/* COLLAPSIBLE BOTTOM CONTROL DOCK (crisp solid white surface, NO backdrop-blur) */}
          <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex justify-center pointer-events-none">
            <div className="pointer-events-auto w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-md overflow-hidden">
              <div className="px-3 py-1.5 flex items-center justify-between gap-2 border-b border-slate-100">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveSystem('all')}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                      activeSystem === 'all'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    All Systems
                  </button>
                  {BODY_SYSTEMS.map((sys) => {
                    const active = activeSystem === sys.id;
                    return (
                      <button
                        key={sys.id}
                        type="button"
                        onClick={() => {
                          setActiveSystem(sys.id);
                          const firstOrgan = HUMAN_ORGAN_MAP[sys.primaryOrganId];
                          if (firstOrgan && activeMode === 'explore') {
                            setSelectedOrganId(firstOrgan.id);
                            if (!use2DFallback) {
                              focusCameraOn(firstOrgan.cameraPosition, firstOrgan.cameraTarget);
                            }
                          }
                        }}
                        style={
                          active
                            ? { backgroundColor: sys.accentHex, borderColor: sys.accentHex, color: '#ffffff' }
                            : undefined
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                          active ? '' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {sys.shortName}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setDockCollapsed((c) => !c)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 shrink-0 cursor-pointer"
                  aria-label={dockCollapsed ? 'Show 3D controls' : 'Hide 3D controls'}
                >
                  {dockCollapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>

              {!dockCollapsed && !use2DFallback && (
                <div className="px-3 py-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px]">
                  {/* X-Ray Shell Slider */}
                  <div className="flex items-center gap-1.5 min-w-[115px] flex-1">
                    <Eye size={12} className="text-cyan-600 shrink-0" />
                    <span className="font-semibold text-slate-600 w-8">Skin</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={shellOpacity}
                      onChange={(e) => setShellOpacity(parseFloat(e.target.value))}
                      className="w-full accent-cyan-600 cursor-pointer"
                      aria-label="Body shell opacity"
                    />
                  </div>

                  {/* Explode Slider */}
                  <div className="flex items-center gap-1.5 min-w-[115px] flex-1">
                    <Layers size={12} className="text-violet-600 shrink-0" />
                    <span className="font-semibold text-slate-600 w-10">Explode</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={explodeAmount}
                      onChange={(e) => setExplodeAmount(parseFloat(e.target.value))}
                      className="w-full accent-violet-600 cursor-pointer"
                      aria-label="Explode anatomy layers"
                    />
                  </div>

                  {/* Camera View Buttons + Toggles */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {(['front', 'side', 'back'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleCameraPreset(p)}
                        className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold capitalize cursor-pointer"
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setShowLabels((v) => !v)}
                      className={`px-2 py-0.5 rounded-md font-semibold border cursor-pointer ${
                        showLabels
                          ? 'bg-cyan-50 text-cyan-700 border-cyan-300'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Labels
                    </button>
                    {activeSystem !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setIsolateSystem((v) => !v)}
                        className={`px-2 py-0.5 rounded-md font-semibold border cursor-pointer ${
                          isolateSystem
                            ? 'bg-violet-50 text-violet-700 border-violet-300'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        Isolate
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMotionEnabled((v) => !v)}
                      className={`px-1.5 py-0.5 rounded-md font-semibold border flex items-center gap-0.5 cursor-pointer ${
                        motionEnabled
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                      title={motionEnabled ? 'Pause heartbeat & breathing' : 'Play heartbeat & breathing'}
                    >
                      {motionEnabled ? <Pause size={10} /> : <Play size={10} />}
                      <span>{motionEnabled ? 'Live' : 'Paused'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT / BOTTOM: EDUCATIONAL LEARNING PANEL */}
        <aside className="w-full lg:w-[400px] xl:w-[430px] bg-white flex flex-col lg:h-full lg:overflow-y-auto min-h-0 shrink-0">
          {/* ==================== EXPLORE MODE ==================== */}
          {activeMode === 'explore' && (
            <div className="p-4 sm:p-5 space-y-4">
              {/* System summary banner if filtered */}
              {activeSystemInfo && (
                <div className={`p-3 rounded-xl border ${activeSystemInfo.softBgClass} ${activeSystemInfo.borderClass}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-extrabold ${activeSystemInfo.textClass}`}>
                      {activeSystemInfo.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSystem('all')}
                      className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Show all
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-700 mt-1 leading-relaxed">
                    {activeSystemInfo.summaryByBand[gradeBand]}
                  </p>
                </div>
              )}

              {/* Selected Organ Header */}
              <div className="border-b border-slate-100 pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white"
                        style={{ backgroundColor: BODY_SYSTEM_MAP[selectedOrgan.system]?.accentHex || '#2563eb' }}
                      >
                        {BODY_SYSTEM_MAP[selectedOrgan.system]?.shortName} System
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600">
                        {gradeBandMeta.rangeLabel} · {gradeBandMeta.readingLevel}
                      </span>
                    </div>
                    <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                      {selectedOrgan.name}
                    </h2>
                    <p className="text-xs italic text-slate-500">{selectedOrgan.latinName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={askAiAboutCurrentOrgan}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Sparkles size={12} /> Ask AI
                  </button>
                </div>
                <p className="text-xs text-slate-700 mt-2.5 leading-relaxed">
                  {organGradeContent.summary}
                </p>
              </div>

              {/* Location */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 mb-1">
                  <MapPin size={13} className="text-cyan-600" />
                  <span>Location in the Body</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{organGradeContent.locationNote}</p>
              </div>

              {/* Main Functions */}
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5 mb-2">
                  <BookOpen size={13} className="text-blue-600" />
                  <span>Main Functions</span>
                </h3>
                <ul className="space-y-1.5">
                  {organGradeContent.mainFunctions.map((fn, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 mt-1.5 shrink-0" />
                      <span>{fn}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* How It Works */}
              <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-100">
                <h3 className="text-xs font-extrabold text-blue-900 mb-1">How It Works</h3>
                <p className="text-xs text-slate-700 leading-relaxed">{organGradeContent.howItWorks}</p>
              </div>

              {/* Interesting Scientific Facts */}
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5 mb-2">
                  <Lightbulb size={13} className="text-violet-600" />
                  <span>Interesting Scientific Facts</span>
                </h3>
                <div className="space-y-1.5">
                  {organGradeContent.scientificFacts.map((fact, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-violet-50/40 border border-violet-100 text-xs text-slate-700 leading-relaxed"
                    >
                      {fact}
                    </div>
                  ))}
                </div>
              </div>

              {/* Key Terms */}
              {organGradeContent.keyTerms.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Key Vocabulary
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {organGradeContent.keyTerms.map((term) => (
                      <span
                        key={term}
                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200"
                      >
                        {term}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Body Systems */}
              <div>
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Related Body Systems
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {selectedOrgan.relatedSystems.map((sysId) => {
                    const sys = BODY_SYSTEM_MAP[sysId];
                    if (!sys) return null;
                    return (
                      <button
                        key={sysId}
                        type="button"
                        onClick={() => {
                          setActiveSystem(sysId);
                          const primary = HUMAN_ORGAN_MAP[sys.primaryOrganId];
                          if (primary) {
                            handleOrganSelection(primary.id, true);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer hover:opacity-90 ${sys.softBgClass} ${sys.borderClass} ${sys.textClass}`}
                      >
                        {sys.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Browse All Organs in Current System */}
              <div className="pt-2 border-t border-slate-100">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Organs ({systemOrgans.length})
                </h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {systemOrgans.map((o) => {
                    const active = o.id === selectedOrganId;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => handleOrganSelection(o.id, true)}
                        className={`px-2.5 py-1.5 rounded-lg text-left text-[11px] font-semibold border transition-colors cursor-pointer truncate ${
                          active
                            ? 'bg-cyan-50 border-cyan-400 text-cyan-900'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {o.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== LABELING MODE ==================== */}
          {activeMode === 'labeling' && (
            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Organ Labeling Activity</h2>
                  <p className="text-[11px] text-slate-500">
                    {labelSubMode === 'choice'
                      ? 'Look at the highlighted organ and choose its name.'
                      : 'Find and tap the requested organ directly on the body.'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-extrabold text-blue-700">
                    {labelScore}/{labelQueue.length || 0}
                  </div>
                  <div className="text-[10px] text-slate-500">Streak: {labelStreak}</div>
                </div>
              </div>

              {/* Sub-mode + System Filter */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setLabelSubMode('choice');
                    startLabelingSession(labelSystemFilter);
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    labelSubMode === 'choice' ? 'bg-white text-violet-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Name Highlighted
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLabelSubMode('tap');
                    startLabelingSession(labelSystemFilter);
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    labelSubMode === 'tap' ? 'bg-white text-cyan-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Tap on Body
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="label-sys-filter" className="text-[11px] font-semibold text-slate-600 shrink-0">
                  System:
                </label>
                <select
                  id="label-sys-filter"
                  value={labelSystemFilter}
                  onChange={(e) => startLabelingSession(e.target.value as BodySystemId | 'all')}
                  className="flex-1 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 cursor-pointer"
                >
                  <option value="all">All Body Systems</option>
                  {BODY_SYSTEMS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {labelFinished ? (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-100 text-cyan-700 flex items-center justify-center mx-auto">
                    <Award size={26} />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">Labeling Complete!</h3>
                  <p className="text-xs text-slate-600">
                    You labeled <span className="font-bold text-slate-900">{labelScore}</span> out of{' '}
                    <span className="font-bold text-slate-900">{labelQueue.length}</span> organs correctly.
                  </p>
                  <button
                    type="button"
                    onClick={() => startLabelingSession(labelSystemFilter)}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={13} /> Practice Again
                  </button>
                </div>
              ) : activeLabelTargetId && HUMAN_ORGAN_MAP[activeLabelTargetId] ? (
                <div className="space-y-3">
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-violet-600 transition-all"
                      style={{ width: `${((labelIndex + 1) / Math.max(1, labelQueue.length)) * 100}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">
                    Organ {labelIndex + 1} of {labelQueue.length}
                  </div>

                  {labelSubMode === 'tap' ? (
                    <div className="p-4 rounded-2xl bg-cyan-50/70 border border-cyan-200 space-y-1.5">
                      <div className="text-[11px] font-bold text-cyan-700 uppercase">Find & Tap This Organ</div>
                      <div className="text-lg font-extrabold text-slate-900">
                        {HUMAN_ORGAN_MAP[activeLabelTargetId].name}
                      </div>
                      <p className="text-xs text-slate-600">
                        Hint: {HUMAN_ORGAN_MAP[activeLabelTargetId].gradeContent[gradeBand].locationNote}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="p-3.5 rounded-xl bg-violet-50/60 border border-violet-200 text-xs text-violet-900 font-medium">
                        Which organ is highlighted in <strong>violet</strong> on the body model?
                      </div>
                      <div className="space-y-2">
                        {labelOptions.map((opt) => {
                          const isChosen = labelFeedback?.answeredId === opt.id;
                          const isTarget = opt.id === activeLabelTargetId;
                          let btnClass =
                            'bg-white border-slate-200 hover:border-blue-400 text-slate-800';
                          if (labelFeedback) {
                            if (isTarget) btnClass = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                            else if (isChosen) btnClass = 'bg-rose-50 border-rose-400 text-rose-900';
                            else btnClass = 'bg-slate-50 border-slate-200 text-slate-400';
                          }
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={!!labelFeedback}
                              onClick={() => submitLabelChoice(opt.id)}
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${btnClass}`}
                            >
                              <span>{opt.name}</span>
                              {labelFeedback && isTarget && <CheckCircle2 size={15} className="text-emerald-600" />}
                              {labelFeedback && isChosen && !isTarget && <XCircle size={15} className="text-rose-600" />}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {labelFeedback && (
                    <div
                      className={`p-3 rounded-xl border flex items-start gap-2 text-xs ${
                        labelFeedback.correct
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      {labelFeedback.correct ? (
                        <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <p className="font-semibold">{labelFeedback.message}</p>
                        <button
                          type="button"
                          onClick={nextLabelItem}
                          className="mt-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {labelIndex + 1 >= labelQueue.length ? 'See Score' : 'Next Organ'}
                          <ArrowRight size={12} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* ==================== QUIZ MODE ==================== */}
          {activeMode === 'quiz' && (
            <div className="p-4 sm:p-5 space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Body Systems Quiz</h2>
                <p className="text-[11px] text-slate-500">
                  Test your knowledge across all 7 human body systems ({gradeBandMeta.rangeLabel}).
                </p>
              </div>

              {/* System Quiz Picker */}
              <div className="flex flex-wrap gap-1.5">
                {BODY_SYSTEMS.map((sys) => {
                  const active = quizSystem === sys.id;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => startQuiz(sys.id)}
                      style={
                        active
                          ? { backgroundColor: sys.accentHex, borderColor: sys.accentHex, color: '#ffffff' }
                          : undefined
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        active ? '' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {sys.shortName}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => startQuiz('all')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    quizSystem === 'all'
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  All Mixed
                </button>
              </div>

              {quizFinished ? (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto">
                    <Award size={26} />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">Quiz Finished!</h3>
                  <p className="text-xs text-slate-600">
                    Score: <span className="font-bold text-slate-900">{quizScore}</span> / {quizQuestions.length} (
                    {Math.round((quizScore / Math.max(1, quizQuestions.length)) * 100)}%)
                  </p>
                  <button
                    type="button"
                    onClick={() => startQuiz(quizSystem)}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={13} /> Retake Quiz
                  </button>
                </div>
              ) : currentQuizQ ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                    <span>
                      Question {quizIndex + 1} of {quizQuestions.length}
                    </span>
                    <span className="text-blue-700">Score: {quizScore}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-violet-600 transition-all"
                      style={{ width: `${((quizIndex + 1) / Math.max(1, quizQuestions.length)) * 100}%` }}
                    />
                  </div>

                  <p className="text-sm font-bold text-slate-900 leading-snug pt-1">
                    {currentQuizQ.question}
                  </p>

                  {/* Hint toggle */}
                  {quizSelectedOpt === null && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setQuizShowHint((v) => !v)}
                        className="text-[11px] font-semibold text-violet-700 hover:text-violet-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Lightbulb size={12} /> {quizShowHint ? 'Hide Hint' : 'Need a Hint?'}
                      </button>
                      {quizShowHint && (
                        <div className="mt-1.5 p-2.5 rounded-lg bg-violet-50 border border-violet-100 text-[11px] text-violet-900">
                          {currentQuizQ.hint}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Options */}
                  <div className="space-y-2">
                    {currentQuizQ.options.map((opt, idx) => {
                      const answered = quizSelectedOpt !== null;
                      const isCorrect = idx === currentQuizQ.correctIndex;
                      const isPicked = idx === quizSelectedOpt;
                      let cls = 'bg-white border-slate-200 hover:border-blue-400 text-slate-800';
                      if (answered) {
                        if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                        else if (isPicked) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                        else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answered}
                          onClick={() => answerQuiz(idx)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${cls}`}
                        >
                          <span>{opt}</span>
                          {answered && isCorrect && <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />}
                          {answered && isPicked && !isCorrect && <XCircle size={15} className="text-rose-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Explanation */}
                  {quizSelectedOpt !== null && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="text-xs font-extrabold text-slate-900">
                        {quizSelectedOpt === currentQuizQ.correctIndex ? 'Correct!' : 'Good try — here is why:'}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {currentQuizQ.explanationByBand[gradeBand]}
                      </p>
                      <button
                        type="button"
                        onClick={nextQuizQuestion}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {quizIndex + 1 >= quizQuestions.length ? 'Finish Quiz' : 'Next Question'}
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* ==================== AI TUTOR MODE ==================== */}
          {activeMode === 'assistant' && (
            <div className="flex flex-col h-full min-h-[360px] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 shrink-0">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Sparkles size={15} className="text-cyan-600" />
                    <span>Anatomy AI Tutor</span>
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Focused on <strong>{selectedOrgan.name}</strong> · Tailored for {selectedGrade}
                  </p>
                </div>
                {chatMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setChatMessages([]);
                      setChatError(null);
                    }}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-3 min-h-[200px]">
                {chatMessages.length === 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Ask any question about the <strong>{selectedOrgan.name}</strong> or any human body system.
                      Explanations automatically adapt for <strong>{selectedGrade}</strong>.
                    </p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {starterPrompts.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => sendAnatomyQuestion(p)}
                          className="text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-cyan-50 border border-slate-200 hover:border-cyan-300 text-xs font-medium text-slate-700 cursor-pointer transition-colors"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white ml-8'
                        : 'bg-slate-50 text-slate-800 border border-slate-200 mr-4'
                    }`}
                  >
                    {msg.role === 'assistant' && msg.organName && (
                      <div className="text-[10px] font-bold text-cyan-700 mb-1">
                        {msg.organName} · {selectedGrade}
                      </div>
                    )}
                    {msg.content}
                  </div>
                ))}

                {chatLoading && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 mr-8 text-xs text-slate-500 flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-300 border-t-cyan-600 animate-spin" />
                    <span>Thinking about the {selectedOrgan.name}...</span>
                  </div>
                )}

                {chatError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                    <AlertCircle size={14} className="shrink-0 mt-0.5 text-rose-600" />
                    <span>{chatError}</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendAnatomyQuestion();
                }}
                className="pt-2 border-t border-slate-100 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Ask about ${selectedOrgan.name}...`}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-cyan-500 focus:bg-white text-xs text-slate-800 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || chatLoading}
                  className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white cursor-pointer transition-colors"
                  aria-label="Send question"
                >
                  <Send size={14} />
                </button>
              </form>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function HumanBodyExplorerView(props: HumanBodyExplorerViewProps) {
  const [resetKey, setResetKey] = useState(0);
  return (
    <ExplorerErrorBoundary onReset={() => setResetKey((k) => k + 1)}>
      <HumanBodyExplorerInner key={resetKey} {...props} />
    </ExplorerErrorBoundary>
  );
}
