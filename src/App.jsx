import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Shuffle,
  Calendar,
  Users,
  Eye,
  EyeOff,
  RotateCcw,
  Lock,
  Armchair,
  Compass,
  Info,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Sun,
  Wind,
  CheckCircle2,
  MapPin
} from 'lucide-react';

// ============================================================================
// CONSTANTS & SEAT LAYOUT CONFIGURATION (15 TOTAL = 3 FIXED + 12 SHUFFLEABLE)
// ============================================================================

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DEFAULT_TEACHERS = [
  { id: 't1', name: 'Teacher 1', color: '#ef4444' },
  { id: 't2', name: 'Teacher 2', color: '#3b82f6' },
  { id: 't3', name: 'Teacher 3', color: '#10b981' },
  { id: 't4', name: 'Teacher 4', color: '#a855f7' },
  { id: 't5', name: 'Teacher 5', color: '#f97316' },
  { id: 't6', name: 'Teacher 6', color: '#ec4899' },
  { id: 't7', name: 'Teacher 7', color: '#06b6d4' },
  { id: 't8', name: 'Teacher 8', color: '#84cc16' },
  { id: 't9', name: 'Teacher 9', color: '#6366f1' },
  { id: 't10', name: 'Teacher 10', color: '#f43f5e' },
  { id: 't11', name: 'Teacher 11', color: '#14b8a6' },
  { id: 't12', name: 'Teacher 12', color: '#d97706' }
];

const DEFAULT_FIXED_FRONT = {
  'F-L': 'Front Left (Fixed)',
  'F-D': 'Driver (Fixed)',
  'F-R': 'Front Right (Fixed)'
};

// 3D Coordinates: X = left(-)/right(+), Y = height, Z = front(+)/back(-)
// Auto faces +Z direction
const SEATS = [
  // Fixed Front Row (3 seats)
  { id: 'F-L', label: 'Front Left', zone: 'Front Row', zoneKey: 'front', fixed: true, pos: [-0.62, 0.92, 1.55], rotY: 0 },
  { id: 'F-D', label: 'Driver', zone: 'Front Row', zoneKey: 'front', fixed: true, pos: [0.0, 0.95, 1.65], rotY: 0 },
  { id: 'F-R', label: 'Front Right', zone: 'Front Row', zoneKey: 'front', fixed: true, pos: [0.62, 0.92, 1.55], rotY: 0 },

  // Inside Cabin - Bench A (4 seats, behind driver partition, facing backward toward -Z)
  { id: 'A1', label: 'Inside A1', zone: 'Inside Bench A (Back-Facing)', zoneKey: 'insideA', fixed: false, pos: [-0.66, 0.9, 0.72], rotY: Math.PI },
  { id: 'A2', label: 'Inside A2', zone: 'Inside Bench A (Back-Facing)', zoneKey: 'insideA', fixed: false, pos: [-0.22, 0.9, 0.72], rotY: Math.PI },
  { id: 'A3', label: 'Inside A3', zone: 'Inside Bench A (Back-Facing)', zoneKey: 'insideA', fixed: false, pos: [0.22, 0.9, 0.72], rotY: Math.PI },
  { id: 'A4', label: 'Inside A4', zone: 'Inside Bench A (Back-Facing)', zoneKey: 'insideA', fixed: false, pos: [0.66, 0.9, 0.72], rotY: Math.PI },

  // Inside Cabin - Bench B (4 seats, facing forward toward +Z, face-to-face with Bench A)
  { id: 'B1', label: 'Inside B1', zone: 'Inside Bench B (Front-Facing)', zoneKey: 'insideB', fixed: false, pos: [-0.66, 0.9, -0.78], rotY: 0 },
  { id: 'B2', label: 'Inside B2', zone: 'Inside Bench B (Front-Facing)', zoneKey: 'insideB', fixed: false, pos: [-0.22, 0.9, -0.78], rotY: 0 },
  { id: 'B3', label: 'Inside B3', zone: 'Inside Bench B (Front-Facing)', zoneKey: 'insideB', fixed: false, pos: [0.22, 0.9, -0.78], rotY: 0 },
  { id: 'B4', label: 'Inside B4', zone: 'Inside Bench B (Front-Facing)', zoneKey: 'insideB', fixed: false, pos: [0.66, 0.9, -0.78], rotY: 0 },

  // Backside Open Bench (4 seats, rear exterior facing backward toward -Z in open air)
  { id: 'O1', label: 'Back Open 1', zone: 'Back Open (Exterior)', zoneKey: 'backOpen', fixed: false, pos: [-0.66, 0.9, -1.62], rotY: Math.PI },
  { id: 'O2', label: 'Back Open 2', zone: 'Back Open (Exterior)', zoneKey: 'backOpen', fixed: false, pos: [-0.22, 0.9, -1.62], rotY: Math.PI },
  { id: 'O3', label: 'Back Open 3', zone: 'Back Open (Exterior)', zoneKey: 'backOpen', fixed: false, pos: [0.22, 0.9, -1.62], rotY: Math.PI },
  { id: 'O4', label: 'Back Open 4', zone: 'Back Open (Exterior)', zoneKey: 'backOpen', fixed: false, pos: [0.66, 0.9, -1.62], rotY: Math.PI }
];

const SHUFFLEABLE_SEATS = SEATS.filter(s => !s.fixed);
const ZONE_SEATS = {
  insideA: ['A1', 'A2', 'A3', 'A4'],
  insideB: ['B1', 'B2', 'B3', 'B4'],
  backOpen: ['O1', 'O2', 'O3', 'O4']
};

const CAMERA_PRESETS = {
  orbit: { label: '3D Orbit', theta: 0.78, phi: 1.12, radius: 7.4, target: [0, 1.15, 0] },
  inside: { label: 'Inside Cabin', theta: 1.52, phi: 1.24, radius: 4.5, target: [0, 1.15, 0.0] },
  back: { label: 'Back Open', theta: 2.85, phi: 1.18, radius: 5.5, target: [0, 1.1, -1.0] },
  top: { label: 'Top View', theta: 0.01, phi: 0.22, radius: 7.8, target: [0, 0.8, 0.0] }
};

// ============================================================================
// FAIR WEEKLY SHUFFLE ALGORITHM (12 TEACHERS, 12 SEATS, NO CONSECUTIVE OPEN)
// ============================================================================

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateFairWeeklySchedule(teachers) {
  const schedule = {};
  const shuffledTeachers = shuffleArray(teachers.map(t => t.id));
  const groups = [
    shuffledTeachers.slice(0, 4),
    shuffledTeachers.slice(4, 8),
    shuffledTeachers.slice(8, 12)
  ];

  const offset = Math.floor(Math.random() * 3);
  const zoneCycle = ['backOpen', 'insideA', 'insideB'];

  DAYS.forEach((day, dayIdx) => {
    const dayAssignments = {};

    groups.forEach((group, groupIdx) => {
      const zoneKey = zoneCycle[(dayIdx + groupIdx + offset) % 3];
      const seatsInZone = shuffleArray(ZONE_SEATS[zoneKey]);
      const groupMembers = shuffleArray(group);

      groupMembers.forEach((teacherId, idx) => {
        dayAssignments[seatsInZone[idx]] = teacherId;
      });
    });

    schedule[day] = dayAssignments;
  });

  return schedule;
}

function generateSingleDaySchedule(teachers) {
  const shuffledSeats = shuffleArray(SHUFFLEABLE_SEATS.map(s => s.id));
  const dayAssignments = {};
  teachers.forEach((teacher, idx) => {
    dayAssignments[shuffledSeats[idx]] = teacher.id;
  });
  return dayAssignments;
}

// ============================================================================
// THREE.JS LOADER HOOK
// ============================================================================

function useThreeJS() {
  const [loaded, setLoaded] = useState(Boolean(typeof window !== 'undefined' && window.THREE));

  useEffect(() => {
    if (window.THREE) {
      setLoaded(true);
      return;
    }
    const existing = document.querySelector('script[data-threejs="true"]');
    if (existing) {
      existing.addEventListener('load', () => setLoaded(true));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    script.async = true;
    script.dataset.threejs = 'true';
    script.onload = () => setLoaded(true);
    document.head.appendChild(script);
  }, []);

  return loaded;
}

// ============================================================================
// INTERACTIVE 3D AUTO-RICKSHAW COMPONENT
// ============================================================================

function AutoRickshaw3D({
  threeLoaded,
  teachers,
  fixedFront,
  dayAssignments,
  roofVisible,
  cameraPreset,
  selectedSeatId,
  onSelectSeat
}) {
  const mountRef = useRef(null);
  const sceneDataRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    roofGroup: null,
    seatMeshes: {},
    avatarGroup: null,
    highlightRing: null,
    spherical: { theta: 0.78, phi: 1.12, radius: 7.4 },
    targetSpherical: { theta: 0.78, phi: 1.12, radius: 7.4 },
    lookAt: { x: 0, y: 1.15, z: 0 },
    targetLookAt: { x: 0, y: 1.15, z: 0 },
    isDragging: false,
    dragMoved: false,
    prevPointer: { x: 0, y: 0 },
    animFrameId: null
  });

  const [projectedLabels, setProjectedLabels] = useState([]);

  const teacherMap = useMemo(() => {
    const m = {};
    teachers.forEach(t => { m[t.id] = t; });
    return m;
  }, [teachers]);

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    if (!preset) return;
    const sd = sceneDataRef.current;
    sd.targetSpherical = { theta: preset.theta, phi: preset.phi, radius: preset.radius };
    sd.targetLookAt = { x: preset.target[0], y: preset.target[1], z: preset.target[2] };
  }, [cameraPreset]);

  useEffect(() => {
    const sd = sceneDataRef.current;
    if (sd.roofGroup) {
      sd.roofGroup.visible = roofVisible;
    }
  }, [roofVisible]);

  useEffect(() => {
    if (!threeLoaded || !mountRef.current || !window.THREE) return;

    const THREE = window.THREE;
    const container = mountRef.current;
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eef2f6');
    scene.fog = new THREE.Fog('#eef2f6', 14, 28);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.85);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 0.95);
    dirLight.position.set(6, 11, 7);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 25;
    dirLight.shadow.camera.left = -5;
    dirLight.shadow.camera.right = 5;
    dirLight.shadow.camera.top = 5;
    dirLight.shadow.camera.bottom = -5;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.4);
    fillLight.position.set(-6, 5, -6);
    scene.add(fillLight);

    const groundGeo = new THREE.CircleGeometry(14, 48);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.92 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const roadGeo = new THREE.PlaneGeometry(4.2, 22);
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.005;
    road.receiveShadow = true;
    scene.add(road);

    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let z = -9; z <= 9; z += 2.2) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.0), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.01, z);
      scene.add(dash);
    }

    const autoGroup = new THREE.Group();
    scene.add(autoGroup);

    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.15 });
    const darkYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4, metalness: 0.1 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.2 });
    const darkGreenMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.5, metalness: 0.1 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.38,
      roughness: 0.1,
      metalness: 0.1
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.75,
      side: THREE.DoubleSide
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.9
    });
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.6
    });

    const addBox = (parent, w, h, d, x, y, z, mat, castShadow = true) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    addBox(autoGroup, 1.88, 0.16, 4.15, 0, 0.45, 0.1, floorMat);
    addBox(autoGroup, 0.08, 0.52, 3.8, -0.94, 0.76, 0.05, yellowMat);
    addBox(autoGroup, 0.08, 0.52, 3.8, 0.94, 0.76, 0.05, yellowMat);
    addBox(autoGroup, 0.095, 0.12, 3.82, -0.94, 0.62, 0.05, darkGreenMat);
    addBox(autoGroup, 0.095, 0.12, 3.82, 0.94, 0.62, 0.05, darkGreenMat);

    addBox(autoGroup, 1.72, 0.72, 0.65, 0, 0.88, 2.2, yellowMat);
    addBox(autoGroup, 1.35, 0.32, 0.45, 0, 0.62, 2.55, darkYellowMat);
    for (let i = -3; i <= 3; i++) {
      addBox(autoGroup, 0.22, 0.12, 0.12, i * 0.22, 0.42, 2.75, i % 2 === 0 ? blackMat : yellowMat);
    }

    const hlGroup = new THREE.Group();
    hlGroup.position.set(0, 0.92, 2.55);
    const hlBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 20), chromeMat);
    hlBezel.rotation.x = Math.PI / 2;
    hlGroup.add(hlBezel);
    const hlBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.13, 20), headlightMat);
    hlBulb.rotation.x = Math.PI / 2;
    hlGroup.add(hlBulb);
    autoGroup.add(hlGroup);

    const indMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.4 });
    addBox(autoGroup, 0.16, 0.1, 0.08, -0.68, 0.96, 2.52, indMat);
    addBox(autoGroup, 0.16, 0.1, 0.08, 0.68, 0.96, 2.52, indMat);

    const mudguard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16, 1, true, -Math.PI / 2, Math.PI),
      yellowMat
    );
    mudguard.rotation.z = Math.PI / 2;
    mudguard.position.set(0, 0.42, 2.38);
    autoGroup.add(mudguard);

    addBox(autoGroup, 1.72, 0.08, 0.08, 0, 1.26, 2.12, yellowMat);
    addBox(autoGroup, 1.72, 0.08, 0.08, 0, 2.22, 1.98, blackMat);
    addBox(autoGroup, 0.07, 1.0, 0.07, -0.84, 1.74, 2.05, blackMat);
    addBox(autoGroup, 0.07, 1.0, 0.07, 0.84, 1.74, 2.05, blackMat);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.9, 0.03), glassMat);
    windshield.position.set(0, 1.74, 2.05);
    windshield.rotation.x = -0.14;
    autoGroup.add(windshield);

    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.03), blackMat);
    wiper.position.set(0.12, 1.48, 2.1);
    wiper.rotation.z = -0.55;
    autoGroup.add(wiper);

    addBox(autoGroup, 0.24, 0.03, 0.03, -0.96, 1.52, 2.04, blackMat);
    addBox(autoGroup, 0.08, 0.16, 0.05, -1.08, 1.56, 2.04, blackMat);
    addBox(autoGroup, 0.24, 0.03, 0.03, 0.96, 1.52, 2.04, blackMat);
    addBox(autoGroup, 0.08, 0.16, 0.05, 1.08, 1.56, 2.04, blackMat);

    const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.62, 10), blackMat);
    steerCol.position.set(0, 1.05, 2.02);
    steerCol.rotation.x = -0.25;
    autoGroup.add(steerCol);
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 10), chromeMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.32, 1.94);
    autoGroup.add(handleBar);

    addBox(autoGroup, 1.82, 0.72, 0.08, 0, 0.92, 1.15, darkYellowMat);
    addBox(autoGroup, 1.82, 0.76, 0.1, 0, 0.94, -1.22, yellowMat);
    addBox(autoGroup, 1.84, 0.05, 0.05, 0, 0.56, -1.96, blackMat);
    addBox(autoGroup, 0.05, 0.5, 0.75, -0.92, 0.8, -1.58, blackMat);
    addBox(autoGroup, 0.05, 0.5, 0.75, 0.92, 0.8, -1.58, blackMat);
    addBox(autoGroup, 0.2, 0.1, 0.08, -0.74, 0.56, -1.98, taillightMat);
    addBox(autoGroup, 0.2, 0.1, 0.08, 0.74, 0.56, -1.98, taillightMat);

    const pillarPositions = [
      [-0.9, 1.62, 1.15],
      [0.9, 1.62, 1.15],
      [-0.9, 1.62, -1.22],
      [0.9, 1.62, -1.22]
    ];
    pillarPositions.forEach(([px, py, pz]) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.24, 8), blackMat);
      pillar.position.set(px, py, pz);
      autoGroup.add(pillar);
    });

    const roofGroup = new THREE.Group();
    addBox(roofGroup, 1.92, 0.09, 3.42, 0, 2.26, 0.35, canopyMat);
    addBox(roofGroup, 1.96, 0.06, 0.08, 0, 2.22, 2.04, yellowMat);
    addBox(roofGroup, 1.96, 0.06, 0.08, 0, 2.22, -1.34, yellowMat);
    addBox(roofGroup, 0.08, 0.06, 3.42, -0.96, 2.22, 0.35, yellowMat);
    addBox(roofGroup, 0.08, 0.06, 3.42, 0.96, 2.22, 0.35, yellowMat);
    addBox(roofGroup, 1.5, 0.04, 0.04, 0, 2.38, -0.2, chromeMat);
    addBox(roofGroup, 1.5, 0.04, 0.04, 0, 2.38, -1.1, chromeMat);
    addBox(roofGroup, 0.04, 0.04, 0.94, -0.75, 2.38, -0.65, chromeMat);
    addBox(roofGroup, 0.04, 0.04, 0.94, 0.75, 2.38, -0.65, chromeMat);

    autoGroup.add(roofGroup);
    sceneDataRef.current.roofGroup = roofGroup;

    const createWheel = (x, y, z) => {
      const wg = new THREE.Group();
      wg.position.set(x, y, z);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 22), rubberMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 14), chromeMat);
      rim.rotation.z = Math.PI / 2;
      wg.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.26, 10), yellowMat);
      hub.rotation.z = Math.PI / 2;
      wg.add(hub);
      autoGroup.add(wg);
    };
    createWheel(0, 0.36, 2.38);
    createWheel(-0.98, 0.36, -1.12);
    createWheel(0.98, 0.36, -1.12);

    const seatMeshes = {};
    SEATS.forEach(seat => {
      const cushionMat = new THREE.MeshStandardMaterial({
        color: seat.fixed ? 0x475569 : (seat.zoneKey === 'backOpen' ? 0x0f766e : 0x1e293b),
        roughness: 0.75
      });
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.42), cushionMat);
      cushion.position.set(seat.pos[0], seat.pos[1] - 0.18, seat.pos[2]);
      cushion.castShadow = true;
      cushion.receiveShadow = true;
      cushion.userData = { seatId: seat.id };
      autoGroup.add(cushion);
      seatMeshes[seat.id] = cushion;
    });

    const ringGeo = new THREE.RingGeometry(0.24, 0.31, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
    const highlightRing = new THREE.Mesh(ringGeo, ringMat);
    highlightRing.rotation.x = -Math.PI / 2;
    highlightRing.visible = false;
    autoGroup.add(highlightRing);

    const avatarGroup = new THREE.Group();
    autoGroup.add(avatarGroup);

    const sd = sceneDataRef.current;
    sd.scene = scene;
    sd.camera = camera;
    sd.renderer = renderer;
    sd.seatMeshes = seatMeshes;
    sd.avatarGroup = avatarGroup;
    sd.highlightRing = highlightRing;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (e) => {
      sd.isDragging = true;
      sd.dragMoved = false;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      sd.prevPointer = { x: clientX, y: clientY };
    };

    const onPointerMove = (e) => {
      if (!sd.isDragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const dx = clientX - sd.prevPointer.x;
      const dy = clientY - sd.prevPointer.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        sd.dragMoved = true;
      }
      sd.targetSpherical.theta -= dx * 0.008;
      sd.targetSpherical.phi = Math.max(0.18, Math.min(1.48, sd.targetSpherical.phi - dy * 0.008));
      sd.prevPointer = { x: clientX, y: clientY };
    };

    const onPointerUp = (e) => {
      if (!sd.isDragging) return;
      sd.isDragging = false;

      if (!sd.dragMoved) {
        const rect = renderer.domElement.getBoundingClientRect();
        const clientX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
        const clientY = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);
        const interactables = [...Object.values(sd.seatMeshes), ...sd.avatarGroup.children];
        const hits = raycaster.intersectObjects(interactables, true);
        if (hits.length > 0) {
          let obj = hits[0].object;
          while (obj && !obj.userData?.seatId && obj.parent) {
            obj = obj.parent;
          }
          if (obj?.userData?.seatId) {
            onSelectSeat(obj.userData.seatId);
          }
        }
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      sd.targetSpherical.radius = Math.max(3.6, Math.min(12.5, sd.targetSpherical.radius + e.deltaY * 0.004));
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    domEl.addEventListener('touchstart', onPointerDown, { passive: true });
    domEl.addEventListener('touchmove', onPointerMove, { passive: true });
    domEl.addEventListener('touchend', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let frameCount = 0;
    const animate = () => {
      sd.animFrameId = requestAnimationFrame(animate);

      const lerp = 0.1;
      sd.spherical.theta += (sd.targetSpherical.theta - sd.spherical.theta) * lerp;
      sd.spherical.phi += (sd.targetSpherical.phi - sd.spherical.phi) * lerp;
      sd.spherical.radius += (sd.targetSpherical.radius - sd.spherical.radius) * lerp;

      sd.lookAt.x += (sd.targetLookAt.x - sd.lookAt.x) * lerp;
      sd.lookAt.y += (sd.targetLookAt.y - sd.lookAt.y) * lerp;
      sd.lookAt.z += (sd.targetLookAt.z - sd.lookAt.z) * lerp;

      const { theta, phi, radius } = sd.spherical;
      camera.position.set(
        sd.lookAt.x + radius * Math.sin(phi) * Math.sin(theta),
        sd.lookAt.y + radius * Math.cos(phi),
        sd.lookAt.z + radius * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(sd.lookAt.x, sd.lookAt.y, sd.lookAt.z);

      renderer.render(scene, camera);

      frameCount++;
      if (frameCount % 2 === 0 && container) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextLabels = [];

        SEATS.forEach(seat => {
          const vec = new THREE.Vector3(seat.pos[0], seat.pos[1] + 0.78, seat.pos[2]);
          vec.project(camera);
          if (vec.z < 1) {
            const x = (vec.x * 0.5 + 0.5) * w;
            const y = (-vec.y * 0.5 + 0.5) * h;
            nextLabels.push({ seatId: seat.id, x, y, visible: x > 10 && x < w - 10 && y > 10 && y < h - 10 });
          }
        });
        setProjectedLabels(nextLabels);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(sd.animFrameId);
      resizeObserver.disconnect();
      domEl.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      domEl.removeEventListener('touchstart', onPointerDown);
      domEl.removeEventListener('touchmove', onPointerMove);
      domEl.removeEventListener('touchend', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
  }, [threeLoaded, onSelectSeat]);

  useEffect(() => {
    const sd = sceneDataRef.current;
    if (!sd.avatarGroup || !window.THREE) return;

    const THREE = window.THREE;
    const group = sd.avatarGroup;

    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const fixedShirtMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
    const driverShirtMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 });

    SEATS.forEach(seat => {
      let shirtMat = null;
      let isTeacher = false;

      if (seat.fixed) {
        shirtMat = seat.id === 'F-D' ? driverShirtMat : fixedShirtMat;
      } else {
        const assignedTeacherId = dayAssignments?.[seat.id];
        if (assignedTeacherId && teacherMap[assignedTeacherId]) {
          shirtMat = new THREE.MeshStandardMaterial({
            color: teacherMap[assignedTeacherId].color,
            roughness: 0.45
          });
          isTeacher = true;
        }
      }

      if (!shirtMat) return;

      const person = new THREE.Group();
      person.position.set(seat.pos[0], seat.pos[1], seat.pos[2]);
      person.rotation.y = seat.rotY;
      person.userData = { seatId: seat.id };

      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(isTeacher ? 0.15 : 0.13, isTeacher ? 0.16 : 0.14, 0.42, 12),
        shirtMat
      );
      torso.position.y = 0.1;
      torso.castShadow = true;
      person.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(isTeacher ? 0.125 : 0.11, 14, 14), skinMat);
      head.position.y = 0.42;
      head.castShadow = true;
      person.add(head);

      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(isTeacher ? 0.13 : 0.115, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hairMat
      );
      hair.position.y = 0.43;
      person.add(hair);

      group.add(person);
    });
  }, [dayAssignments, teacherMap, threeLoaded]);

  useEffect(() => {
    const sd = sceneDataRef.current;
    if (!sd.highlightRing) return;
    const seat = SEATS.find(s => s.id === selectedSeatId);
    if (seat) {
      sd.highlightRing.position.set(seat.pos[0], seat.pos[1] - 0.1, seat.pos[2]);
      sd.highlightRing.visible = true;
    } else {
      sd.highlightRing.visible = false;
    }
  }, [selectedSeatId]);

  return (
    <div className="relative w-full h-[380px] sm:h-[440px] lg:h-[500px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-inner select-none">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {!threeLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100/90 text-slate-600 gap-2">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-slate-800 rounded-full animate-spin" />
          <span className="text-sm font-medium">Loading 3D Indian Auto-Rickshaw...</span>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {projectedLabels.map(lbl => {
          if (!lbl.visible) return null;
          const seat = SEATS.find(s => s.id === lbl.seatId);
          if (!seat) return null;

          const teacherId = !seat.fixed ? dayAssignments?.[seat.id] : null;
          const teacher = teacherId ? teacherMap[teacherId] : null;
          const isSelected = selectedSeatId === seat.id;

          if (!teacher && seat.id !== 'F-D' && !isSelected) return null;

          const badgeText = teacher ? teacher.name : fixedFront[seat.id];

          return (
            <div
              key={lbl.seatId}
              style={{
                transform: `translate(-50%, -100%) translate(${lbl.x}px, ${lbl.y}px)`
              }}
              className="absolute top-0 left-0 transition-opacity duration-150"
            >
              <div
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold shadow-md whitespace-nowrap border ${
                  teacher
                    ? 'bg-white/95 text-slate-800 border-slate-200'
                    : 'bg-slate-800/90 text-amber-300 border-slate-700'
                } ${isSelected ? 'ring-2 ring-amber-400 scale-110 z-10' : ''}`}
              >
                {teacher && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: teacher.color }}
                  />
                )}
                <span>{badgeText}</span>
                <span className="text-[9px] opacity-65 font-mono">({seat.id})</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-sm text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-2 shadow">
        <Compass className="w-3.5 h-3.5 text-amber-400" />
        <span className="hidden sm:inline">Drag to orbit 360° • Scroll to zoom • Click any seat</span>
        <span className="sm:hidden">Drag to orbit • Tap any seat</span>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const threeLoaded = useThreeJS();

  const [teachers, setTeachers] = useState(DEFAULT_TEACHERS);
  const [fixedFront, setFixedFront] = useState(DEFAULT_FIXED_FRONT);
  const [showFrontConfig, setShowFrontConfig] = useState(false);

  const [schedule, setSchedule] = useState(() => generateFairWeeklySchedule(DEFAULT_TEACHERS));
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [roofVisible, setRoofVisible] = useState(true);
  const [cameraPreset, setCameraPreset] = useState('orbit');
  const [selectedSeatId, setSelectedSeatId] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const triggerToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2400);
  }, []);

  const handleTeacherNameChange = (id, newName) => {
    setTeachers(prev => prev.map(t => (t.id === id ? { ...t, name: newName } : t)));
  };

  const handleShuffleWeek = () => {
    setSchedule(generateFairWeeklySchedule(teachers));
    triggerToast('Fresh fair weekly rotation generated for all 12 teachers!');
  };

  const handleShuffleCurrentDay = () => {
    setSchedule(prev => ({
      ...prev,
      [selectedDay]: generateSingleDaySchedule(teachers)
    }));
    triggerToast(`Shuffled all 12 teachers for ${selectedDay}!`);
  };

  const handleSelectSeat = useCallback((seatId) => {
    setSelectedSeatId(seatId);
  }, []);

  const currentDayAssignments = schedule[selectedDay] || {};

  const getTeacherSeatForDay = useCallback((teacherId, day) => {
    const dayMap = schedule[day] || {};
    const entry = Object.entries(dayMap).find(([, tId]) => tId === teacherId);
    if (!entry) return null;
    return SEATS.find(s => s.id === entry[0]);
  }, [schedule]);

  const selectedSeatInfo = useMemo(() => {
    if (!selectedSeatId) return null;
    const seat = SEATS.find(s => s.id === selectedSeatId);
    if (!seat) return null;

    if (seat.fixed) {
      return {
        ...seat,
        personName: fixedFront[seat.id],
        isTeacher: false,
        color: '#475569',
        weeklySeats: null
      };
    }

    const tId = currentDayAssignments[seat.id];
    const teacher = teachers.find(t => t.id === tId);
    if (teacher) {
      const weeklySeats = DAYS.map((day, idx) => ({
        day,
        shortDay: SHORT_DAYS[idx],
        seat: getTeacherSeatForDay(teacher.id, day)
      }));
      return {
        ...seat,
        teacherId: teacher.id,
        personName: teacher.name,
        isTeacher: true,
        color: teacher.color,
        weeklySeats
      };
    }

    return null;
  }, [selectedSeatId, fixedFront, currentDayAssignments, teachers, getTeacherSeatForDay]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-12">
      <header className="bg-slate-900 text-white border-b-4 border-amber-400 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center font-black text-lg shadow-sm">
              🛺
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight flex items-center gap-2">
                <span>Auto-Rickshaw 3D Seat Shuffler</span>
                <span className="hidden sm:inline-block text-[11px] font-bold uppercase tracking-wider bg-amber-400 text-slate-900 px-2 py-0.5 rounded-full">
                  12 Teachers + 3 Fixed
                </span>
              </h1>
              <p className="text-xs text-slate-300">
                Front 3 Fixed (Driver, Left, Right) • 12 Teachers Only (8 Inside Face-to-Face + 4 Back Open)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShuffleCurrentDay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs sm:text-sm font-semibold transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Shuffle {selectedDay.slice(0, 3)}</span>
            </button>
            <button
              onClick={handleShuffleWeek}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs sm:text-sm font-bold shadow transition cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              <span>Shuffle Week</span>
            </button>
          </div>
        </div>
      </header>

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-amber-300 border border-amber-400/40 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-sm font-medium animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-amber-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                {DAYS.map((day, idx) => {
                  const active = selectedDay === day;
                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(day)}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="hidden sm:inline">{day}</span>
                      <span className="sm:hidden">{SHORT_DAYS[idx]}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 px-2 text-xs font-semibold text-slate-500">
                <Calendar className="w-3.5 h-3.5 text-amber-500" />
                <span>Viewing: <strong className="text-slate-800">{selectedDay}</strong></span>
              </div>
            </div>

            <AutoRickshaw3D
              threeLoaded={threeLoaded}
              teachers={teachers}
              fixedFront={fixedFront}
              dayAssignments={currentDayAssignments}
              roofVisible={roofVisible}
              cameraPreset={cameraPreset}
              selectedSeatId={selectedSeatId}
              onSelectSeat={handleSelectSeat}
            />

            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {Object.entries(CAMERA_PRESETS).map(([key, preset]) => (
                  <button
                    key={key}
                    onClick={() => setCameraPreset(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      cameraPreset === key
                        ? 'bg-slate-900 text-amber-400'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setRoofVisible(v => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  roofVisible
                    ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                    : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                }`}
              >
                {roofVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{roofVisible ? 'Hide Roof (See Inside)' : 'Show Roof'}</span>
              </button>
            </div>

            {selectedSeatInfo && (
              <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-md space-y-3 border-l-4 border-amber-400">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shadow"
                      style={{ backgroundColor: selectedSeatInfo.color }}
                    >
                      {selectedSeatInfo.id}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base">{selectedSeatInfo.personName}</span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            selectedSeatInfo.fixed
                              ? 'bg-slate-700 text-slate-300'
                              : 'bg-amber-400/20 text-amber-300'
                          }`}
                        >
                          {selectedSeatInfo.fixed ? 'Fixed (Excluded)' : 'Teacher'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        <span>{selectedSeatInfo.zone}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedSeatId(null)}
                    className="text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-slate-800 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>

                {selectedSeatInfo.weeklySeats && (
                  <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-400 mr-1">Mon–Sat Seats:</span>
                    {selectedSeatInfo.weeklySeats.map(item => (
                      <button
                        key={item.day}
                        onClick={() => {
                          setSelectedDay(item.day);
                          if (item.seat) setSelectedSeatId(item.seat.id);
                        }}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          selectedDay === item.day
                            ? 'bg-amber-400 text-slate-900'
                            : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {item.shortDay}: <span className="font-mono">{item.seat?.id || '—'}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-400" />
                  <h2 className="font-bold text-sm">12 Teachers (All Shuffleable Seats)</h2>
                </div>
                <span className="text-[11px] text-amber-300 font-semibold">Edit names</span>
              </div>

              <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto">
                {teachers.map((teacher, idx) => {
                  const assignedSeat = getTeacherSeatForDay(teacher.id, selectedDay);
                  const isHighlighted = assignedSeat && selectedSeatId === assignedSeat.id;
                  return (
                    <div
                      key={teacher.id}
                      className={`flex items-center gap-2 p-1.5 rounded-xl border transition ${
                        isHighlighted
                          ? 'border-amber-400 bg-amber-50/70'
                          : 'border-slate-200 bg-slate-50/70 focus-within:border-amber-400 focus-within:bg-white'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-lg text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-sm"
                        style={{ backgroundColor: teacher.color }}
                      >
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={teacher.name}
                        onChange={(e) => handleTeacherNameChange(teacher.id, e.target.value)}
                        placeholder={`Teacher ${idx + 1}`}
                        className="w-full min-w-0 bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                      />
                      {assignedSeat && (
                        <button
                          onClick={() => setSelectedSeatId(assignedSeat.id)}
                          title="Highlight seat in 3D"
                          className="shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-slate-200 hover:bg-amber-300 text-slate-800 transition cursor-pointer"
                        >
                          {assignedSeat.id}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="px-3 pb-3 space-y-2 border-t border-slate-100 pt-3">
                <button
                  onClick={() => setShowFrontConfig(v => !v)}
                  className="w-full flex items-center justify-between text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 px-3 py-2 rounded-xl transition cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                    <span>Fixed Front 3 (Driver, Left, Right)</span>
                  </span>
                  {showFrontConfig ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {showFrontConfig && (
                  <div className="space-y-2 pt-1">
                    {[
                      { id: 'F-D', label: 'Driver (Center)' },
                      { id: 'F-L', label: 'Front Left' },
                      { id: 'F-R', label: 'Front Right' }
                    ].map(item => (
                      <div key={item.id} className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold text-slate-500 w-10">{item.id}</span>
                        <input
                          type="text"
                          value={fixedFront[item.id]}
                          onChange={(e) => setFixedFront(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="flex-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-amber-500" />
                <span>14+1 Auto Seating Zones</span>
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-200">
                  <div className="font-bold text-slate-800 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-slate-500" /> Front Row (3)
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">1 Driver + Left & Right (Fixed)</p>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="font-bold text-amber-900 flex items-center gap-1">
                    <Armchair className="w-3 h-3 text-amber-600" /> Inside A (4)
                  </div>
                  <p className="text-[11px] text-amber-700 mt-0.5">A1–A4 • Back-facing cabin</p>
                </div>
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="font-bold text-blue-900 flex items-center gap-1">
                    <Armchair className="w-3 h-3 text-blue-600" /> Inside B (4)
                  </div>
                  <p className="text-[11px] text-blue-700 mt-0.5">B1–B4 • Front-facing cabin</p>
                </div>
                <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200">
                  <div className="font-bold text-teal-900 flex items-center gap-1">
                    <Wind className="w-3 h-3 text-teal-600" /> Back Open (4)
                  </div>
                  <p className="text-[11px] text-teal-700 mt-0.5">O1–O4 • Rear exterior open</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <div>
                <h2 className="font-bold text-base">Week-Wise 12-Teacher Seating Schedule (Mon – Sat)</h2>
                <p className="text-xs text-slate-300">
                  Every teacher gets 4 Inside days (2 Bench A + 2 Bench B) & 2 non-consecutive Back Open days. Click any row to highlight in 3D.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <span className="px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300">A1–A4 Inside A</span>
              <span className="px-2.5 py-1 rounded-full bg-blue-400/20 text-blue-300">B1–B4 Inside B</span>
              <span className="px-2.5 py-1 rounded-full bg-teal-400/20 text-teal-300">O1–O4 Back Open</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4 font-extrabold">Teacher</th>
                  {DAYS.map(day => {
                    const isSelected = selectedDay === day;
                    return (
                      <th
                        key={day}
                        onClick={() => setSelectedDay(day)}
                        className={`py-3 px-3 font-extrabold cursor-pointer transition text-center ${
                          isSelected ? 'bg-amber-400 text-slate-900' : 'hover:bg-slate-200'
                        }`}
                      >
                        {day}
                      </th>
                    );
                  })}
                  <th className="py-3 px-3 font-extrabold text-center">Fairness Tally</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {teachers.map(teacher => {
                  const activeDaySeat = getTeacherSeatForDay(teacher.id, selectedDay);
                  const isRowHighlighted = activeDaySeat && selectedSeatId === activeDaySeat.id;

                  let insideCount = 0;
                  let openCount = 0;
                  DAYS.forEach(d => {
                    const s = getTeacherSeatForDay(teacher.id, d);
                    if (s?.zoneKey === 'backOpen') openCount++;
                    else if (s) insideCount++;
                  });

                  return (
                    <tr
                      key={teacher.id}
                      onClick={() => {
                        if (activeDaySeat) setSelectedSeatId(activeDaySeat.id);
                      }}
                      className={`cursor-pointer transition ${
                        isRowHighlighted ? 'bg-amber-50' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-bold text-slate-800 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                            style={{ backgroundColor: teacher.color }}
                          />
                          <span>{teacher.name || 'Unnamed Teacher'}</span>
                        </div>
                      </td>
                      {DAYS.map(day => {
                        const seat = getTeacherSeatForDay(teacher.id, day);
                        const isDayActive = selectedDay === day;
                        let pillStyle = 'bg-slate-100 text-slate-700 border-slate-200';
                        let shortZone = '';

                        if (seat?.zoneKey === 'insideA') {
                          pillStyle = 'bg-amber-50 text-amber-900 border-amber-200';
                          shortZone = 'Inside A';
                        } else if (seat?.zoneKey === 'insideB') {
                          pillStyle = 'bg-blue-50 text-blue-900 border-blue-200';
                          shortZone = 'Inside B';
                        } else if (seat?.zoneKey === 'backOpen') {
                          pillStyle = 'bg-teal-50 text-teal-900 border-teal-200';
                          shortZone = 'Back Open';
                        }

                        return (
                          <td
                            key={day}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDay(day);
                              if (seat) setSelectedSeatId(seat.id);
                            }}
                            className={`py-2 px-2 text-center cursor-pointer transition ${
                              isDayActive ? 'bg-amber-50/70' : ''
                            }`}
                          >
                            {seat ? (
                              <div
                                className={`inline-flex flex-col items-center px-2.5 py-1 rounded-xl border text-xs font-bold ${pillStyle} hover:scale-105 transition`}
                              >
                                <span className="font-mono text-[13px]">{seat.id}</span>
                                <span className="text-[10px] font-medium opacity-80">{shortZone}</span>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2 px-3 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          <span className="text-blue-700">{insideCount} In</span>
                          <span className="text-slate-400">/</span>
                          <span className="text-teal-700">{openCount} Open</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
