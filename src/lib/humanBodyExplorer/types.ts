export type BodySystemId =
  | 'skeletal'
  | 'muscular'
  | 'nervous'
  | 'digestive'
  | 'respiratory'
  | 'circulatory'
  | 'urinary';

export type GradeBand = 'g1_3' | 'g4_6' | 'g7_9' | 'g10_12';

export interface GradeAdaptationContent {
  summary: string;
  mainFunctions: string[];
  howItWorks: string;
  locationNote: string;
  scientificFacts: string[];
  keyTerms: string[];
}

export interface OrganInfo {
  id: string;
  name: string;
  latinName: string;
  system: BodySystemId;
  relatedSystems: BodySystemId[];
  relatedOrganIds: string[];
  searchKeywords: string[];
  /** Approximate world-space anchor point on the 3D body model (meters, y=0 at feet). */
  labelAnchor: [number, number, number];
  /** Camera target (controls.target) when focusing on this organ. */
  cameraTarget: [number, number, number];
  /** Camera position when zooming in on this organ. */
  cameraPosition: [number, number, number];
  accentColor: string;
  gradeContent: Record<GradeBand, GradeAdaptationContent>;
}

export interface BodySystemInfo {
  id: BodySystemId;
  name: string;
  shortName: string;
  /** Distinct crisp accent color suited for white UI canvas */
  accentHex: string;
  badgeClass: string;
  softBgClass: string;
  textClass: string;
  borderClass: string;
  summaryByBand: Record<GradeBand, string>;
  keyRole: string;
  primaryOrganId: string;
}

export interface AnatomyQuizQuestion {
  id: string;
  system: BodySystemId;
  organId: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanationByBand: Record<GradeBand, string>;
}

export interface GradeBandMeta {
  id: GradeBand;
  label: string;
  shortLabel: string;
  readingLevel: string;
  rangeLabel: string;
}

export type ExplorerMode = 'explore' | 'labeling' | 'quiz' | 'assistant';

export type CameraPresetId = 'front' | 'side' | 'back' | 'reset';
