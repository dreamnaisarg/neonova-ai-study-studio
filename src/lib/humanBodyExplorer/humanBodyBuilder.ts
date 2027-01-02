import * as THREE from 'three';
import { BodySystemId } from './types';

export interface OrganEntry {
  organId: string;
  system: BodySystemId;
  group: THREE.Group;
  meshes: THREE.Mesh[];
  materials: THREE.MeshPhysicalMaterial[];
  basePosition: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  baseEmissive: Map<THREE.MeshPhysicalMaterial, THREE.Color>;
  baseOpacity: Map<THREE.MeshPhysicalMaterial, number>;
}

export interface HumanBodyViewState {
  activeSystem: BodySystemId | 'all';
  selectedOrganId: string | null;
  hoveredOrganId: string | null;
  shellOpacity: number; // 0..1
  explodeAmount: number; // 0..1
  isolateSelectedSystem: boolean;
  /** Optional organ ID highlighted for labeling / quiz targeting */
  targetOrganId?: string | null;
}

export interface HumanBodyRig {
  root: THREE.Group;
  pickableMeshes: THREE.Mesh[];
  organs: Map<string, OrganEntry>;
  applyViewState: (state: HumanBodyViewState) => void;
  updateAnimation: (elapsedSec: number, animate: boolean) => void;
  dispose: () => void;
}

function createCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function makeProceduralTextures() {
  const brainBump = createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      // Gyri & sulci folds
      for (let i = 0; i < 180; i++) {
        const cx = ((i * 73) % s);
        const cy = ((i * 41) % s);
        const rx = 14 + (i % 14);
        const ry = 6 + (i % 9);
        const angle = ((i * 19) % 314) / 100;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#cfcfcf';
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#383838';
        ctx.stroke();
        ctx.restore();
      }
    },
    THREE.NoColorSpace,
    2,
    2
  );

  const muscleColor = createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#b9444a';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 3) {
        const shade = (y * 13) % 24;
        ctx.fillStyle = y % 6 === 0 ? `rgba(232,126,130,0.28)` : `rgba(110,28,34,${0.18 + shade / 120})`;
        ctx.fillRect(0, y, s, 1.8);
      }
    },
    THREE.SRGBColorSpace,
    1,
    2
  );

  const muscleBump = createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#7c7c7c';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? '#bcbcbc' : '#4a4a4a';
        ctx.fillRect(0, y, s, 1.5);
      }
    },
    THREE.NoColorSpace,
    1,
    2
  );

  const lungBump = createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#8b8b8b';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 420; i++) {
        const x = (i * 59) % s;
        const y = (i * 97) % s;
        const r = 3 + (i % 6);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#b2b2b2' : '#636363';
        ctx.fill();
      }
    },
    THREE.NoColorSpace,
    2,
    2
  );

  const boneBump = createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#a0a0a0';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 200; i++) {
        const x = (i * 37) % s;
        const y = (i * 61) % s;
        ctx.fillStyle = i % 3 === 0 ? '#bdbdbd' : '#858585';
        ctx.fillRect(x, y, 2, 14 + (i % 16));
      }
    },
    THREE.NoColorSpace,
    1,
    1
  );

  const shadowMap = createCanvasTexture(
    256,
    (ctx, s) => {
      const grad = ctx.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.24)');
      grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.09)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
    },
    THREE.SRGBColorSpace,
    1,
    1
  );

  return {
    brainBump,
    muscleColor,
    muscleBump,
    lungBump,
    boneBump,
    shadowMap,
    dispose: () => {
      brainBump.dispose();
      muscleColor.dispose();
      muscleBump.dispose();
      lungBump.dispose();
      boneBump.dispose();
      shadowMap.dispose();
    },
  };
}

function makeMaterial(params: THREE.MeshPhysicalMaterialParameters): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    roughness: 0.45,
    metalness: 0.0,
    clearcoat: 0.1,
    clearcoatRoughness: 0.55,
    ...params,
  });
}

function createLatheLimb(
  radii: Array<[number, number]>,
  radialSegments = 20
): THREE.LatheGeometry {
  const pts = radii.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  return new THREE.LatheGeometry(pts, radialSegments);
}

function createBoneSegment(
  start: THREE.Vector3,
  end: THREE.Vector3,
  rStart: number,
  rEnd: number,
  material: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

  const shaftGeo = new THREE.CylinderGeometry(rEnd * 0.72, rStart * 0.72, len, 12);
  const shaft = new THREE.Mesh(shaftGeo, material);
  shaft.position.copy(mid);
  shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  group.add(shaft);

  const headA = new THREE.Mesh(new THREE.SphereGeometry(rStart, 12, 10), material);
  headA.position.copy(start);
  group.add(headA);

  const headB = new THREE.Mesh(new THREE.SphereGeometry(rEnd, 12, 10), material);
  headB.position.copy(end);
  group.add(headB);

  return group;
}

export function buildHumanBodyModel(): HumanBodyRig {
  const root = new THREE.Group();
  root.name = 'NeoNovaHumanBody';

  const textures = makeProceduralTextures();
  const extraGeometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];

  const organs = new Map<string, OrganEntry>();
  const pickableMeshes: THREE.Mesh[] = [];

  const registerOrgan = (
    organId: string,
    system: BodySystemId,
    group: THREE.Group,
    explodeOffset: [number, number, number]
  ): OrganEntry => {
    group.name = `organ_${organId}`;
    group.userData = { organId, system };

    const meshes: THREE.Mesh[] = [];
    const matSet = new Set<THREE.MeshPhysicalMaterial>();
    const baseEmissive = new Map<THREE.MeshPhysicalMaterial, THREE.Color>();
    const baseOpacity = new Map<THREE.MeshPhysicalMaterial, number>();

    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.userData = { ...mesh.userData, organId, system };
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        meshes.push(mesh);
        pickableMeshes.push(mesh);

        const mat = mesh.material as THREE.MeshPhysicalMaterial;
        if (mat && mat.isMeshPhysicalMaterial && !matSet.has(mat)) {
          matSet.add(mat);
          baseEmissive.set(mat, mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000));
          baseOpacity.set(mat, mat.opacity);
        }
      }
    });

    const entry: OrganEntry = {
      organId,
      system,
      group,
      meshes,
      materials: Array.from(matSet),
      basePosition: group.position.clone(),
      explodeOffset: new THREE.Vector3(...explodeOffset),
      baseEmissive,
      baseOpacity,
    };
    organs.set(organId, entry);
    root.add(group);
    return entry;
  };

  // =========================================================================
  // 0. STUDIO PEDESTAL & SOFT CONTACT SHADOW (grounded strictly at y = 0)
  // =========================================================================
  const stageGroup = new THREE.Group();
  stageGroup.name = 'studio_stage';

  const shadowGeo = new THREE.PlaneGeometry(1.4, 1.4);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.shadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.002;
  stageGroup.add(shadowPlane);

  const discGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.024, 48);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.65,
    metalness: 0.08,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.y = -0.012;
  disc.receiveShadow = true;
  stageGroup.add(disc);

  const ringGeo = new THREE.TorusGeometry(0.462, 0.005, 10, 64);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    roughness: 0.35,
    metalness: 0.25,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.001;
  stageGroup.add(ring);

  extraGeometries.push(shadowGeo, discGeo, ringGeo);
  extraMaterials.push(shadowMat, discMat, ringMat);
  root.add(stageGroup);

  // =========================================================================
  // 1. TRANSLUCENT ANATOMICAL BODY SHELL (non-pickable outer reference)
  // =========================================================================
  const shellGroup = new THREE.Group();
  shellGroup.name = 'outer_body_shell';
  const shellMat = makeMaterial({
    color: 0xbfd7ea,
    roughness: 0.32,
    metalness: 0.02,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    clearcoat: 0.25,
    side: THREE.FrontSide,
  });
  extraMaterials.push(shellMat);

  // Head
  const headGeo = new THREE.SphereGeometry(0.118, 28, 24);
  headGeo.scale(0.88, 1.08, 0.96);
  const shellHead = new THREE.Mesh(headGeo, shellMat);
  shellHead.position.set(0, 1.795, 0.008);
  shellGroup.add(shellHead);

  // Neck
  const neckGeo = new THREE.CylinderGeometry(0.056, 0.068, 0.14, 20);
  const shellNeck = new THREE.Mesh(neckGeo, shellMat);
  shellNeck.position.set(0, 1.62, 0.002);
  shellGroup.add(shellNeck);

  // Torso (anatomical profile via LatheGeometry scaled wider along X)
  const torsoGeo = createLatheLimb(
    [
      [0.01, 0.72],
      [0.145, 0.76],
      [0.165, 0.88],
      [0.148, 1.01],
      [0.156, 1.15],
      [0.172, 1.3],
      [0.184, 1.44],
      [0.165, 1.54],
      [0.085, 1.58],
    ],
    28
  );
  torsoGeo.scale(1.12, 1, 0.72);
  const shellTorso = new THREE.Mesh(torsoGeo, shellMat);
  shellTorso.position.set(0, 0, 0.01);
  shellGroup.add(shellTorso);

  // Arms (left & right)
  const addShellArm = (side: -1 | 1) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.21, 1.49, 0.0),
      new THREE.Vector3(side * 0.265, 1.32, 0.01),
      new THREE.Vector3(side * 0.295, 1.12, 0.02),
      new THREE.Vector3(side * 0.315, 0.91, 0.045),
      new THREE.Vector3(side * 0.328, 0.77, 0.06),
    ]);
    const armGeo = new THREE.TubeGeometry(armCurve, 22, 0.048, 14, false);
    const arm = new THREE.Mesh(armGeo, shellMat);
    shellGroup.add(arm);

    const shoulderGeo = new THREE.SphereGeometry(0.064, 16, 14);
    const shoulder = new THREE.Mesh(shoulderGeo, shellMat);
    shoulder.position.set(side * 0.21, 1.49, 0);
    shellGroup.add(shoulder);

    const handGeo = new THREE.SphereGeometry(0.04, 12, 10);
    handGeo.scale(0.65, 1.35, 0.45);
    const hand = new THREE.Mesh(handGeo, shellMat);
    hand.position.set(side * 0.33, 0.74, 0.065);
    shellGroup.add(hand);
  };
  addShellArm(-1);
  addShellArm(1);

  // Legs (left & right)
  const addShellLeg = (side: -1 | 1) => {
    const legGeo = createLatheLimb(
      [
        [0.036, 0.04],
        [0.041, 0.14],
        [0.056, 0.34],
        [0.051, 0.47],
        [0.072, 0.64],
        [0.088, 0.79],
      ],
      20
    );
    const leg = new THREE.Mesh(legGeo, shellMat);
    leg.position.set(side * 0.102, 0, 0);
    shellGroup.add(leg);

    const footGeo = new THREE.SphereGeometry(0.052, 14, 10);
    footGeo.scale(0.88, 0.52, 1.75);
    const foot = new THREE.Mesh(footGeo, shellMat);
    foot.position.set(side * 0.104, 0.028, 0.055);
    shellGroup.add(foot);
  };
  addShellLeg(-1);
  addShellLeg(1);

  // Keep shell non-raycastable so clicking selects organs directly
  shellGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.renderOrder = 2;
      m.castShadow = false;
    }
  });
  root.add(shellGroup);

  // =========================================================================
  // 2. SKELETAL SYSTEM (6 selectable groups)
  // =========================================================================
  const makeBoneMat = (tint = 0xece4d1) =>
    makeMaterial({
      color: tint,
      roughness: 0.52,
      metalness: 0.0,
      bumpMap: textures.boneBump,
      bumpScale: 0.0025,
      clearcoat: 0.08,
    });

  // Skull
  const skullGroup = new THREE.Group();
  const skullMat = makeBoneMat(0xede6d5);
  const craniumGeo = new THREE.SphereGeometry(0.095, 24, 20);
  craniumGeo.scale(0.88, 0.98, 1.0);
  const cranium = new THREE.Mesh(craniumGeo, skullMat);
  cranium.position.set(0, 1.815, -0.002);
  skullGroup.add(cranium);

  const jawGeo = new THREE.CylinderGeometry(0.058, 0.04, 0.072, 16);
  jawGeo.scale(1.0, 1.0, 1.1);
  const jaw = new THREE.Mesh(jawGeo, skullMat);
  jaw.position.set(0, 1.718, 0.036);
  skullGroup.add(jaw);

  // Eye sockets (subtle dark recess)
  const socketMat = makeMaterial({ color: 0x334155, roughness: 0.9 });
  [-1, 1].forEach((side) => {
    const sock = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), socketMat);
    sock.scale.set(1, 0.88, 0.45);
    sock.position.set(side * 0.031, 1.785, 0.086);
    skullGroup.add(sock);
  });
  registerOrgan('skull', 'skeletal', skullGroup, [0, 0.14, 0.0]);

  // Spine (vertebral column)
  const spineGroup = new THREE.Group();
  const spineMat = makeBoneMat(0xe6decb);
  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    const y = 0.84 + t * 0.78;
    const zCurve = Math.sin(t * Math.PI * 1.65) * 0.018 - 0.058;
    const r = 0.025 - t * 0.008;
    const vert = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.029, 12), spineMat);
    vert.position.set(0, y, zCurve);
    spineGroup.add(vert);
  }
  registerOrgan('spine', 'skeletal', spineGroup, [0, 0, -0.22]);

  // Ribcage (sternum + 10 curved rib pairs + clavicles)
  const ribGroup = new THREE.Group();
  const ribMat = makeBoneMat(0xeae2cf);
  const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.24, 0.016), ribMat);
  sternum.position.set(0, 1.36, 0.106);
  ribGroup.add(sternum);

  // Clavicles
  [-1, 1].forEach((side) => {
    const clavCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.018, 1.495, 0.095),
      new THREE.Vector3(side * 0.11, 1.505, 0.06),
      new THREE.Vector3(side * 0.195, 1.49, 0.005),
    ]);
    const clav = new THREE.Mesh(new THREE.TubeGeometry(clavCurve, 12, 0.011, 8, false), ribMat);
    ribGroup.add(clav);
  });

  // Curved ribs
  for (let i = 0; i < 9; i++) {
    const yTop = 1.46 - i * 0.033;
    const widthScale = 0.125 + Math.sin((i / 8) * Math.PI) * 0.042;
    const depthFront = i < 7 ? 0.105 : 0.088;
    [-1, 1].forEach((side) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, yTop + 0.012, -0.055),
        new THREE.Vector3(side * widthScale * 0.85, yTop, -0.04),
        new THREE.Vector3(side * widthScale, yTop - 0.014, 0.025),
        new THREE.Vector3(side * (i < 7 ? 0.022 : widthScale * 0.62), yTop - 0.028, depthFront),
      ]);
      const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.0078, 8, false), ribMat);
      ribGroup.add(rib);
    });
  }
  registerOrgan('ribcage', 'skeletal', ribGroup, [0, 0.03, 0.2]);

  // Pelvis
  const pelvisGroup = new THREE.Group();
  const pelvisMat = makeBoneMat(0xe5dcC8);
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.024, 10, 18, Math.PI * 1.4), pelvisMat);
    wing.position.set(side * 0.085, 0.84, 0.008);
    wing.rotation.set(0.32, side * 0.52, side * 0.48);
    wing.scale.set(0.95, 1.15, 0.62);
    pelvisGroup.add(wing);
  });
  const sacrum = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.11, 10), pelvisMat);
  sacrum.rotation.x = Math.PI;
  sacrum.position.set(0, 0.82, -0.038);
  pelvisGroup.add(sacrum);
  registerOrgan('pelvis', 'skeletal', pelvisGroup, [0, -0.06, -0.1]);

  // Arm bones (humerus, radius, ulna)
  const armsGroup = new THREE.Group();
  const armBoneMat = makeBoneMat(0xece4d1);
  [-1, 1].forEach((side) => {
    armsGroup.add(
      createBoneSegment(
        new THREE.Vector3(side * 0.205, 1.48, 0.0),
        new THREE.Vector3(side * 0.275, 1.18, 0.015),
        0.024,
        0.022,
        armBoneMat
      )
    );
    armsGroup.add(
      createBoneSegment(
        new THREE.Vector3(side * 0.27, 1.16, 0.022),
        new THREE.Vector3(side * 0.308, 0.86, 0.052),
        0.014,
        0.012,
        armBoneMat
      )
    );
    armsGroup.add(
      createBoneSegment(
        new THREE.Vector3(side * 0.286, 1.16, 0.005),
        new THREE.Vector3(side * 0.326, 0.86, 0.042),
        0.014,
        0.011,
        armBoneMat
      )
    );
  });
  registerOrgan('arms_bones', 'skeletal', armsGroup, [0, 0, -0.08]);

  // Leg bones (femur, patella, tibia, fibula)
  const legsGroup = new THREE.Group();
  const legBoneMat = makeBoneMat(0xece4d1);
  [-1, 1].forEach((side) => {
    legsGroup.add(
      createBoneSegment(
        new THREE.Vector3(side * 0.115, 0.78, 0.005),
        new THREE.Vector3(side * 0.102, 0.46, 0.008),
        0.032,
        0.028,
        legBoneMat
      )
    );
    const patella = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), legBoneMat);
    patella.scale.set(0.95, 0.9, 0.6);
    patella.position.set(side * 0.102, 0.465, 0.042);
    legsGroup.add(patella);

    legsGroup.add(
      createBoneSegment(
        new THREE.Vector3(side * 0.1, 0.44, 0.006),
        new THREE.Vector3(side * 0.1, 0.075, 0.002),
        0.024,
        0.02,
        legBoneMat
      )
    );
    legsGroup.add(
      createBoneSegment(
        new THREE.Vector3(side * 0.125, 0.425, -0.004),
        new THREE.Vector3(side * 0.12, 0.08, -0.002),
        0.01,
        0.009,
        legBoneMat
      )
    );
  });
  registerOrgan('legs_bones', 'skeletal', legsGroup, [0, -0.04, -0.1]);

  // =========================================================================
  // 3. MUSCULAR SYSTEM (4 major muscle groups)
  // =========================================================================
  const makeMuscleMat = (tint = 0xbe4a51) =>
    makeMaterial({
      color: tint,
      map: textures.muscleColor,
      bumpMap: textures.muscleBump,
      bumpScale: 0.004,
      roughness: 0.48,
      clearcoat: 0.12,
      transparent: true,
      opacity: 0.92,
    });

  // Pectorals
  const pecsGroup = new THREE.Group();
  const pecMat = makeMuscleMat(0xb9454d);
  [-1, 1].forEach((side) => {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 14), pecMat);
    pec.scale.set(1.08, 0.72, 0.42);
    pec.position.set(side * 0.078, 1.385, 0.118);
    pec.rotation.z = side * -0.1;
    pecsGroup.add(pec);
  });
  registerOrgan('pectorals', 'muscular', pecsGroup, [0, 0.05, 0.34]);

  // Biceps
  const bicepsGroup = new THREE.Group();
  const bicepMat = makeMuscleMat(0xc34f56);
  [-1, 1].forEach((side) => {
    const bGeo = new THREE.SphereGeometry(0.044, 16, 12);
    bGeo.scale(0.84, 2.05, 0.95);
    const b = new THREE.Mesh(bGeo, bicepMat);
    b.position.set(side * 0.255, 1.28, 0.032);
    b.rotation.z = side * 0.22;
    bicepsGroup.add(b);
  });
  registerOrgan('biceps', 'muscular', bicepsGroup, [0, 0.02, 0.26]);

  // Abdominals (rectus abdominis 6-pack)
  const absGroup = new THREE.Group();
  const absMat = makeMuscleMat(0xb8464c);
  for (let row = 0; row < 3; row++) {
    [-1, 1].forEach((side) => {
      const ab = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.068, 0.024), absMat);
      ab.position.set(side * 0.032, 1.15 - row * 0.078, 0.116 - row * 0.004);
      ab.scale.set(0.95, 0.92, 1.0);
      absGroup.add(ab);
    });
  }
  registerOrgan('abs', 'muscular', absGroup, [0, -0.02, 0.38]);

  // Quadriceps
  const quadGroup = new THREE.Group();
  const quadMat = makeMuscleMat(0xc04b52);
  [-1, 1].forEach((side) => {
    const qGeo = createLatheLimb(
      [
        [0.028, 0.49],
        [0.055, 0.56],
        [0.068, 0.65],
        [0.06, 0.75],
        [0.035, 0.8],
      ],
      18
    );
    qGeo.scale(0.88, 1.0, 0.82);
    const q = new THREE.Mesh(qGeo, quadMat);
    q.position.set(side * 0.104, 0, 0.036);
    quadGroup.add(q);
  });
  registerOrgan('quadriceps', 'muscular', quadGroup, [0, -0.04, 0.26]);

  // =========================================================================
  // 4. NERVOUS SYSTEM (brain, spinal_cord)
  // =========================================================================
  const brainGroup = new THREE.Group();
  const brainMat = makeMaterial({
    color: 0xe6a5b2,
    bumpMap: textures.brainBump,
    bumpScale: 0.006,
    roughness: 0.42,
    clearcoat: 0.18,
  });
  [-1, 1].forEach((side) => {
    const hemi = new THREE.Mesh(new THREE.SphereGeometry(0.058, 22, 18), brainMat);
    hemi.scale.set(0.76, 0.98, 1.24);
    hemi.position.set(side * 0.034, 1.825, 0.0);
    brainGroup.add(hemi);
  });
  // Cerebellum
  const cereb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), brainMat);
  cereb.scale.set(1.38, 0.72, 0.82);
  cereb.position.set(0, 1.756, -0.044);
  brainGroup.add(cereb);
  // Brainstem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.075, 12), brainMat);
  stem.position.set(0, 1.72, -0.018);
  brainGroup.add(stem);
  registerOrgan('brain', 'nervous', brainGroup, [0, 0.22, 0.04]);

  const cordGroup = new THREE.Group();
  const cordMat = makeMaterial({
    color: 0xf0d68a,
    emissive: 0x3b2f00,
    emissiveIntensity: 0.18,
    roughness: 0.38,
  });
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.7, -0.022),
    new THREE.Vector3(0, 1.48, -0.042),
    new THREE.Vector3(0, 1.22, -0.052),
    new THREE.Vector3(0, 0.95, -0.042),
  ]);
  const cordMesh = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 28, 0.0095, 10, false), cordMat);
  cordGroup.add(cordMesh);
  // Peripheral nerve pairs branching subtly
  for (let i = 0; i < 10; i++) {
    const t = 0.08 + i * 0.09;
    const p = cordCurve.getPoint(t);
    [-1, 1].forEach((side) => {
      const nCurve = new THREE.CatmullRomCurve3([
        p.clone(),
        new THREE.Vector3(side * 0.08, p.y - 0.025, p.z + 0.01),
        new THREE.Vector3(side * 0.14, p.y - 0.055, p.z + 0.03),
      ]);
      const nMesh = new THREE.Mesh(new THREE.TubeGeometry(nCurve, 8, 0.0032, 6, false), cordMat);
      cordGroup.add(nMesh);
    });
  }
  registerOrgan('spinal_cord', 'nervous', cordGroup, [0, 0.02, -0.28]);

  // =========================================================================
  // 5. CIRCULATORY SYSTEM (heart, vessels)
  // =========================================================================
  const heartGroup = new THREE.Group();
  const heartMat = makeMaterial({
    color: 0xc8233a,
    roughness: 0.34,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
  });
  const ventricle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 16), heartMat);
  ventricle.scale.set(0.95, 1.22, 0.9);
  ventricle.rotation.z = 0.28;
  heartGroup.add(ventricle);

  const atriumL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), heartMat);
  atriumL.position.set(0.026, 0.038, -0.005);
  heartGroup.add(atriumL);

  const atriumR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), heartMat);
  atriumR.position.set(-0.024, 0.035, 0.004);
  heartGroup.add(atriumR);

  // Aortic arch cap
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.005, 0.045, 0.005),
    new THREE.Vector3(-0.002, 0.088, 0.005),
    new THREE.Vector3(0.024, 0.084, -0.015),
    new THREE.Vector3(0.02, 0.025, -0.032),
  ]);
  heartGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 16, 0.012, 10, false), heartMat));
  heartGroup.position.set(0.026, 1.31, 0.032);
  registerOrgan('heart', 'circulatory', heartGroup, [0.04, 0.02, 0.16]);

  const vesselsGroup = new THREE.Group();
  const arteryMat = makeMaterial({ color: 0xdc2626, roughness: 0.35, clearcoat: 0.2 });
  const veinMat = makeMaterial({ color: 0x2563eb, roughness: 0.35, clearcoat: 0.2 });

  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.014, 1.39, -0.005),
    new THREE.Vector3(0.01, 1.18, -0.018),
    new THREE.Vector3(0.01, 0.92, -0.012),
  ]);
  vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(aortaCurve, 18, 0.01, 10, false), arteryMat));

  const venaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.016, 1.48, -0.002),
    new THREE.Vector3(-0.016, 1.24, -0.01),
    new THREE.Vector3(-0.016, 0.92, -0.008),
  ]);
  vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(venaCurve, 18, 0.01, 10, false), veinMat));

  // Carotid & jugular + iliac branches
  [-1, 1].forEach((side) => {
    const neckArt = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.018, 1.42, 0.002),
      new THREE.Vector3(side * 0.03, 1.62, 0.006),
      new THREE.Vector3(side * 0.028, 1.72, 0.0),
    ]);
    vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(neckArt, 10, 0.0055, 8, false), side === 1 ? arteryMat : veinMat));

    const iliac = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.01, 0.92, -0.01),
      new THREE.Vector3(side * 0.075, 0.78, 0.005),
      new THREE.Vector3(side * 0.095, 0.5, 0.016),
    ]);
    vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(iliac, 14, 0.0065, 8, false), arteryMat));

    const armV = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.022, 1.42, -0.002),
      new THREE.Vector3(side * 0.21, 1.44, 0.008),
      new THREE.Vector3(side * 0.275, 1.15, 0.025),
    ]);
    vesselsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(armV, 12, 0.005, 8, false), side === -1 ? arteryMat : veinMat));
  });
  registerOrgan('vessels', 'circulatory', vesselsGroup, [0, 0, 0.08]);

  // =========================================================================
  // 6. RESPIRATORY SYSTEM (trachea, lungs_left, lungs_right, diaphragm)
  // =========================================================================
  const tracheaGroup = new THREE.Group();
  const tracheaMat = makeMaterial({ color: 0x7dd3fc, roughness: 0.45 });
  const windpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.014, 0.22, 14), tracheaMat);
  windpipe.position.set(0, 1.505, 0.022);
  tracheaGroup.add(windpipe);
  for (let i = 0; i < 8; i++) {
    const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0032, 6, 14), tracheaMat);
    cRing.rotation.x = Math.PI / 2;
    cRing.position.set(0, 1.43 + i * 0.022, 0.022);
    tracheaGroup.add(cRing);
  }
  [-1, 1].forEach((side) => {
    const bronchus = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.4, 0.022),
      new THREE.Vector3(side * 0.052, 1.375, 0.015),
    ]);
    tracheaGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bronchus, 8, 0.009, 8, false), tracheaMat));
  });
  registerOrgan('trachea', 'respiratory', tracheaGroup, [0, 0.05, 0.12]);

  const makeLungMat = () =>
    makeMaterial({
      color: 0xe68b9b,
      bumpMap: textures.lungBump,
      bumpScale: 0.004,
      roughness: 0.56,
      clearcoat: 0.06,
      transparent: true,
      opacity: 0.9,
    });

  // Left lung (+X anatomical left — slightly smaller with cardiac notch)
  const leftLungGroup = new THREE.Group();
  const leftLungGeo = createLatheLimb(
    [
      [0.018, -0.115],
      [0.068, -0.1],
      [0.078, -0.02],
      [0.072, 0.055],
      [0.044, 0.11],
      [0.015, 0.128],
    ],
    22
  );
  leftLungGeo.scale(0.82, 1.0, 0.94);
  const leftLungMesh = new THREE.Mesh(leftLungGeo, makeLungMat());
  leftLungGroup.add(leftLungMesh);
  leftLungGroup.position.set(0.092, 1.335, 0.016);
  registerOrgan('lungs_left', 'respiratory', leftLungGroup, [0.18, 0.02, 0.1]);

  // Right lung (-X anatomical right — 3 lobes, slightly fuller)
  const rightLungGroup = new THREE.Group();
  const rightLungGeo = createLatheLimb(
    [
      [0.022, -0.115],
      [0.076, -0.098],
      [0.086, -0.015],
      [0.078, 0.06],
      [0.048, 0.115],
      [0.016, 0.132],
    ],
    22
  );
  rightLungGeo.scale(0.9, 1.0, 0.96);
  const rightLungMesh = new THREE.Mesh(rightLungGeo, makeLungMat());
  rightLungGroup.add(rightLungMesh);
  rightLungGroup.position.set(-0.095, 1.345, 0.016);
  registerOrgan('lungs_right', 'respiratory', rightLungGroup, [-0.18, 0.02, 0.1]);

  // Diaphragm
  const diaphragmGroup = new THREE.Group();
  const diaphMat = makeMaterial({ color: 0xb95367, roughness: 0.55 });
  const diaphGeo = new THREE.SphereGeometry(0.145, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.45);
  diaphGeo.scale(1.12, 0.34, 0.65);
  const diaphMesh = new THREE.Mesh(diaphGeo, diaphMat);
  diaphragmGroup.add(diaphMesh);
  diaphragmGroup.position.set(0, 1.185, 0.012);
  registerOrgan('diaphragm', 'respiratory', diaphragmGroup, [0, -0.04, 0.12]);

  // =========================================================================
  // 7. DIGESTIVE SYSTEM (7 organs)
  // =========================================================================
  // Esophagus
  const esoGroup = new THREE.Group();
  const esoMat = makeMaterial({ color: 0xd97d72, roughness: 0.5 });
  const esoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 1.61, -0.015),
    new THREE.Vector3(-0.008, 1.42, -0.018),
    new THREE.Vector3(0.018, 1.24, -0.004),
    new THREE.Vector3(0.036, 1.15, 0.024),
  ]);
  esoGroup.add(new THREE.Mesh(new THREE.TubeGeometry(esoCurve, 18, 0.012, 10, false), esoMat));
  registerOrgan('esophagus', 'digestive', esoGroup, [0, 0.02, -0.04]);

  // Liver
  const liverGroup = new THREE.Group();
  const liverMat = makeMaterial({
    color: 0x8d3b32,
    roughness: 0.36,
    clearcoat: 0.25,
  });
  const liverGeo = new THREE.SphereGeometry(0.088, 22, 16);
  liverGeo.scale(1.24, 0.62, 0.72);
  const liverMesh = new THREE.Mesh(liverGeo, liverMat);
  liverMesh.position.set(-0.058, 1.125, 0.035);
  liverMesh.rotation.z = 0.24;
  liverGroup.add(liverMesh);
  registerOrgan('liver', 'digestive', liverGroup, [-0.14, 0.0, 0.14]);

  // Gallbladder
  const gbGroup = new THREE.Group();
  const gbMat = makeMaterial({ color: 0x3b8f4f, roughness: 0.38, clearcoat: 0.2 });
  const gbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), gbMat);
  gbMesh.scale.set(0.85, 1.35, 0.85);
  gbMesh.position.set(-0.06, 1.072, 0.062);
  gbMesh.rotation.z = -0.35;
  gbGroup.add(gbMesh);
  registerOrgan('gallbladder', 'digestive', gbGroup, [-0.12, -0.02, 0.18]);

  // Stomach (curved J-shape pouch)
  const stomachGroup = new THREE.Group();
  const stomachMat = makeMaterial({ color: 0xd96b6b, roughness: 0.42, clearcoat: 0.22 });
  const stomCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.036, 1.15, 0.025),
    new THREE.Vector3(0.082, 1.125, 0.038),
    new THREE.Vector3(0.086, 1.055, 0.044),
    new THREE.Vector3(0.028, 1.035, 0.036),
    new THREE.Vector3(-0.005, 1.052, 0.024),
  ]);
  stomachGroup.add(new THREE.Mesh(new THREE.TubeGeometry(stomCurve, 22, 0.036, 14, false), stomachMat));
  registerOrgan('stomach', 'digestive', stomachGroup, [0.12, 0.0, 0.15]);

  // Pancreas
  const pancGroup = new THREE.Group();
  const pancMat = makeMaterial({ color: 0xe3b868, roughness: 0.56 });
  const pancCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.032, 1.03, 0.006),
    new THREE.Vector3(0.015, 1.045, 0.002),
    new THREE.Vector3(0.082, 1.058, -0.008),
  ]);
  pancGroup.add(new THREE.Mesh(new THREE.TubeGeometry(pancCurve, 12, 0.016, 10, false), pancMat));
  registerOrgan('pancreas', 'digestive', pancGroup, [0.02, -0.02, 0.06]);

  // Small intestine (compact coiled tube)
  const smallIntGroup = new THREE.Group();
  const smallMat = makeMaterial({ color: 0xe29880, roughness: 0.48, clearcoat: 0.12 });
  const coilPts: THREE.Vector3[] = [];
  for (let i = 0; i < 6; i++) {
    const y = 0.995 - i * 0.022;
    const xAmp = 0.064 - (i === 5 ? 0.022 : 0);
    const dir = i % 2 === 0 ? 1 : -1;
    coilPts.push(new THREE.Vector3(dir * xAmp * -0.8, y, 0.034));
    coilPts.push(new THREE.Vector3(0, y - 0.008, 0.056 + (i % 2) * 0.008));
    coilPts.push(new THREE.Vector3(dir * xAmp * 0.85, y - 0.014, 0.036));
  }
  smallIntGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 64, 0.0175, 10, false), smallMat)
  );
  registerOrgan('small_intestine', 'digestive', smallIntGroup, [0, -0.04, 0.18]);

  // Large intestine (ascending, transverse, descending colon framing the small intestine)
  const largeIntGroup = new THREE.Group();
  const largeMat = makeMaterial({ color: 0xc26e61, roughness: 0.52 });
  const colonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.095, 0.865, 0.03),
    new THREE.Vector3(-0.104, 0.98, 0.036),
    new THREE.Vector3(-0.088, 1.028, 0.046),
    new THREE.Vector3(0.0, 1.022, 0.052),
    new THREE.Vector3(0.092, 1.032, 0.04),
    new THREE.Vector3(0.102, 0.93, 0.032),
    new THREE.Vector3(0.062, 0.852, 0.026),
    new THREE.Vector3(0.0, 0.83, 0.012),
    new THREE.Vector3(0.0, 0.785, -0.005),
  ]);
  largeIntGroup.add(new THREE.Mesh(new THREE.TubeGeometry(colonCurve, 42, 0.024, 12, false), largeMat));
  registerOrgan('large_intestine', 'digestive', largeIntGroup, [0, -0.06, 0.14]);

  // =========================================================================
  // 8. URINARY SYSTEM (kidneys, ureters, bladder)
  // =========================================================================
  const kidneysGroup = new THREE.Group();
  const kidneyMat = makeMaterial({ color: 0x8f3a4e, roughness: 0.4, clearcoat: 0.2 });
  [-1, 1].forEach((side) => {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), kidneyMat);
    k.scale.set(0.76, 1.38, 0.68);
    k.position.set(side * 0.068, side === -1 ? 1.015 : 1.035, -0.028);
    k.rotation.z = side * 0.2;
    kidneysGroup.add(k);
  });
  registerOrgan('kidneys', 'urinary', kidneysGroup, [0, 0, -0.14]);

  const uretersGroup = new THREE.Group();
  const ureterMat = makeMaterial({ color: 0xe6c79c, roughness: 0.48 });
  [-1, 1].forEach((side) => {
    const uCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.056, side === -1 ? 1.0 : 1.02, -0.022),
      new THREE.Vector3(side * 0.044, 0.91, -0.005),
      new THREE.Vector3(side * 0.02, 0.822, 0.028),
    ]);
    uretersGroup.add(new THREE.Mesh(new THREE.TubeGeometry(uCurve, 14, 0.0048, 8, false), ureterMat));
  });
  registerOrgan('ureters', 'urinary', uretersGroup, [0, -0.02, -0.08]);

  const bladderGroup = new THREE.Group();
  const bladderMat = makeMaterial({ color: 0xd9a066, roughness: 0.44, clearcoat: 0.16 });
  const bladderMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), bladderMat);
  bladderMesh.scale.set(1.08, 0.9, 0.88);
  bladderMesh.position.set(0, 0.805, 0.034);
  bladderGroup.add(bladderMesh);
  registerOrgan('bladder', 'urinary', bladderGroup, [0, -0.08, 0.12]);

  // Helper references for smooth physiological animation
  const heartEntry = organs.get('heart');
  const leftLungEntry = organs.get('lungs_left');
  const rightLungEntry = organs.get('lungs_right');
  const diaphragmEntry = organs.get('diaphragm');
  const cordEntry = organs.get('spinal_cord');

  const highlightColorSelected = new THREE.Color(0x06b6d4); // NeoNova Cyan
  const highlightColorTarget = new THREE.Color(0x7c3aed); // NeoNova Violet
  const highlightColorHover = new THREE.Color(0x2563eb); // NeoNova Blue

  const applyViewState = (state: HumanBodyViewState) => {
    // Adjust translucent body shell
    const clampedShell = THREE.MathUtils.clamp(state.shellOpacity, 0, 1);
    shellGroup.visible = clampedShell > 0.01;
    shellMat.opacity = clampedShell * 0.46;

    organs.forEach((entry) => {
      const inSystem = state.activeSystem === 'all' || entry.system === state.activeSystem;
      const isSelected = state.selectedOrganId === entry.organId;
      const isHovered = state.hoveredOrganId === entry.organId;
      const isTarget = state.targetOrganId === entry.organId;

      if (state.activeSystem !== 'all' && !inSystem && state.isolateSelectedSystem) {
        entry.group.visible = false;
      } else {
        entry.group.visible = true;
      }

      // Exploded view offset
      entry.group.position.copy(entry.basePosition).addScaledVector(entry.explodeOffset, state.explodeAmount);

      entry.materials.forEach((mat) => {
        const origOp = entry.baseOpacity.get(mat) ?? 1;
        const origEm = entry.baseEmissive.get(mat) ?? new THREE.Color(0x000000);

        if (isTarget) {
          mat.emissive.copy(highlightColorTarget);
          mat.emissiveIntensity = 0.55;
          mat.transparent = origOp < 0.99;
          mat.opacity = Math.max(origOp, 0.96);
          mat.depthWrite = true;
        } else if (isSelected) {
          mat.emissive.copy(highlightColorSelected);
          mat.emissiveIntensity = 0.42;
          mat.transparent = origOp < 0.99;
          mat.opacity = Math.max(origOp, 0.96);
          mat.depthWrite = true;
        } else if (isHovered && inSystem) {
          mat.emissive.copy(highlightColorHover);
          mat.emissiveIntensity = 0.28;
          mat.transparent = origOp < 0.99;
          mat.opacity = origOp;
          mat.depthWrite = true;
        } else if (!inSystem) {
          // Non-active system ghosted softly when not isolated
          mat.emissive.copy(origEm);
          mat.emissiveIntensity = 0.0;
          mat.transparent = true;
          mat.opacity = 0.14;
          mat.depthWrite = false;
        } else {
          mat.emissive.copy(origEm);
          mat.emissiveIntensity = entry.organId === 'spinal_cord' ? 0.18 : 0.0;
          mat.transparent = origOp < 0.99;
          mat.opacity = origOp;
          mat.depthWrite = true;
        }
        mat.needsUpdate = false;
      });
    });
  };

  const updateAnimation = (elapsedSec: number, animate: boolean) => {
    if (!animate) {
      if (heartEntry) heartEntry.group.scale.set(1, 1, 1);
      if (leftLungEntry) leftLungEntry.group.scale.set(1, 1, 1);
      if (rightLungEntry) rightLungEntry.group.scale.set(1, 1, 1);
      return;
    }

    // Subtle heartbeat (~72 BPM double-pulse lub-dub)
    if (heartEntry) {
      const cycle = (elapsedSec * 1.2) % 1;
      const beat1 = Math.exp(-Math.pow((cycle - 0.16) / 0.055, 2));
      const beat2 = Math.exp(-Math.pow((cycle - 0.34) / 0.045, 2)) * 0.55;
      const s = 1 + (beat1 + beat2) * 0.055;
      heartEntry.group.scale.set(s, s * 0.99, s);
    }

    // Gentle breathing (~14 breaths/min)
    const breath = 0.5 + 0.5 * Math.sin(elapsedSec * 1.45 - Math.PI / 2);
    if (leftLungEntry) {
      leftLungEntry.group.scale.set(1 + breath * 0.045, 1 + breath * 0.025, 1 + breath * 0.055);
    }
    if (rightLungEntry) {
      rightLungEntry.group.scale.set(1 + breath * 0.045, 1 + breath * 0.025, 1 + breath * 0.055);
    }
    if (diaphragmEntry) {
      diaphragmEntry.group.scale.set(1 + breath * 0.02, 1 - breath * 0.14, 1 + breath * 0.02);
    }

    // Soft neural signal shimmer on spinal cord
    if (cordEntry && cordEntry.materials[0]) {
      const pulse = 0.14 + 0.1 * Math.sin(elapsedSec * 2.6);
      if (cordEntry.materials[0].emissive.r > 0.18 && cordEntry.materials[0].emissive.g > 0.14) {
        cordEntry.materials[0].emissiveIntensity = pulse;
      }
    }
  };

  const dispose = () => {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
          disposedGeos.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m && !disposedMats.has(m)) {
            disposedMats.add(m);
            m.dispose();
          }
        });
      }
    });

    extraGeometries.forEach((g) => {
      if (!disposedGeos.has(g)) g.dispose();
    });
    extraMaterials.forEach((m) => {
      if (!disposedMats.has(m)) m.dispose();
    });
    textures.dispose();
  };

  return {
    root,
    pickableMeshes,
    organs,
    applyViewState,
    updateAnimation,
    dispose,
  };
}
