import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Cpu, Layers, Pause, Play, RotateCcw, Sparkles, Unlink, Zap } from 'lucide-react';
import type { HardwareTopology, QuantumGate, SimulationResult } from '../quantum/types';
import { quantumSound } from '../utils/quantumAudio';

interface QpuDigitalTwin3DProps {
  topology: HardwareTopology;
  simulation: SimulationResult;
  activeGate?: QuantumGate | null;
  modeLabel: string;
  externalExplode?: number;
  isPlayingSteps?: boolean;
  onTogglePlaySteps?: () => void;
  onToggleCoupler: (couplerIndex: number) => void;
  onResetCouplers: () => void;
  onCosmicRayZap?: () => void;
}

interface OverlayCouplerPos {
  index: number;
  x: number;
  y: number;
  active: boolean;
  error2Q: number;
  visible: boolean;
}

interface OverlayQubitPos {
  id: number;
  label: string;
  logicalTag: string;
  p1Pct: number;
  x: number;
  y: number;
  isHot: boolean;
  visible: boolean;
}

export const QpuDigitalTwin3D: React.FC<QpuDigitalTwin3DProps> = ({
  topology,
  simulation,
  activeGate,
  modeLabel,
  externalExplode,
  isPlayingSteps,
  onTogglePlaySteps,
  onToggleCoupler,
  onResetCouplers,
  onCosmicRayZap,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [rotation, setRotation] = useState({ yaw: -0.54, pitch: 0.62, zoom: 4.85 });
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [explodeLevel, setExplodeLevel] = useState<number>(0);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [couplerOverlays, setCouplerOverlays] = useState<OverlayCouplerPos[]>([]);
  const [qubitOverlays, setQubitOverlays] = useState<OverlayQubitPos[]>([]);
  const [cosmicFlash, setCosmicFlash] = useState<number>(0);

  const effectiveExplode = externalExplode !== undefined ? externalExplode : explodeLevel;

  const latestPropsRef = useRef({
    topology,
    simulation,
    activeGate,
    effectiveExplode,
    autoOrbit,
  });
  useEffect(() => {
    latestPropsRef.current = {
      topology,
      simulation,
      activeGate,
      effectiveExplode,
      autoOrbit,
    };
  });

  const rotRef = useRef(rotation);
  useEffect(() => {
    rotRef.current = rotation;
  }, [rotation]);

  const cosmicFlashRef = useRef(0);
  useEffect(() => {
    cosmicFlashRef.current = cosmicFlash;
  }, [cosmicFlash]);

  const dragRef = useRef<{ dragging: boolean; lastX: number; lastY: number }>({
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const hasBrokenCoupler = topology.couplers.some((c) => !c.active);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => setWebglError('WebGL unavailable in this browser context.'));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

    // Cryogenic Lab Lighting
    scene.add(new THREE.AmbientLight(0x90c2ff, 0.95));

    const keyLight = new THREE.DirectionalLight(0x00f0ff, 2.0);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe879f9, 1.5);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    const cryoGlow = new THREE.PointLight(0x00f0ff, 2.4, 11);
    cryoGlow.position.set(0, 1.4, 0);
    scene.add(cryoGlow);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Subtle Grid Floor
    const gridHelper = new THREE.GridHelper(10, 20, 0x0ea5e9, 0x0f172a);
    gridHelper.position.y = -0.82;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.28;
    rootGroup.add(gridHelper);

    // Floating Cryo Particles
    const dustCount = 90;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 7.5;
      dustPositions[i * 3 + 1] = (Math.random() - 0.4) * 4.2 + 0.3;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 7.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.036, transparent: true, opacity: 0.45 })
    );
    scene.add(dustPoints);

    // Layer 0: Gold Mixing Chamber Cryo Plate (15 mK)
    const cryoStageGroup = new THREE.Group();
    rootGroup.add(cryoStageGroup);
    const cryoDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.45, 2.58, 0.09, 48),
      new THREE.MeshStandardMaterial({
        color: 0xd99b26,
        metalness: 0.88,
        roughness: 0.25,
        transparent: true,
        opacity: 0.36,
      })
    );
    cryoDisc.position.y = -0.35;
    cryoStageGroup.add(cryoDisc);

    const cryoRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.5, 0.022, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45 })
    );
    cryoRing.rotation.x = Math.PI / 2;
    cryoRing.position.y = -0.3;
    cryoStageGroup.add(cryoRing);

    // Layer 1: Sapphire/Silicon Superconducting QPU Wafer
    const waferGroup = new THREE.Group();
    rootGroup.add(waferGroup);

    const waferMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x091022, metalness: 0.7, roughness: 0.22 })
    );
    waferGroup.add(waferMesh);

    waferGroup.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(3.42, 0.15, 2.82)),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
      )
    );

    const topoGroup = new THREE.Group();
    waferGroup.add(topoGroup);

    // Layer 2: Upper Coaxial Microwave Shield & Feedlines
    const feedlineGroup = new THREE.Group();
    rootGroup.add(feedlineGroup);
    const topPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.72, 1.72, 0.04, 36),
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.85,
        roughness: 0.28,
        transparent: true,
        opacity: 0.2,
      })
    );
    topPlate.position.y = 0.82;
    feedlineGroup.add(topPlate);

    // Microwave Traveling Pulse Orbs
    const pulseOrbs: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.96 })
      );
      orb.visible = false;
      waferGroup.add(orb);
      pulseOrbs.push(orb);
    }

    // Illegal Gate Violation Red Arc
    const violationBridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 1, 12),
      new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0 })
    );
    waferGroup.add(violationBridge);

    // Cosmic Ray Strike Bolt
    const cosmicBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.11, 3.8, 10),
      new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0 })
    );
    cosmicBolt.position.set(0, 1.6, 0);
    cosmicBolt.rotation.z = 0.25;
    rootGroup.add(cosmicBolt);

    let cachedTopoKey = '';
    interface QubitNode3D {
      id: number;
      pos: THREE.Vector3;
      orb: THREE.Mesh;
      halo: THREE.Mesh;
      phaseRing: THREE.Mesh;
      driveBeam: THREE.Mesh;
      blochArrow: THREE.ArrowHelper;
    }
    interface CouplerBridge3D {
      index: number;
      midPos: THREE.Vector3;
      entangleTube: THREE.Mesh;
    }
    let qubitNodes: QubitNode3D[] = [];
    let couplerBridges: CouplerBridge3D[] = [];

    const mapChipCoord = (qx: number, qy: number) => new THREE.Vector3(qx * 1.24, 0.22, qy * 0.98);

    const rebuildTopologyMeshes = (topo: HardwareTopology) => {
      while (topoGroup.children.length > 0) topoGroup.remove(topoGroup.children[0]!);
      while (feedlineGroup.children.length > 1) feedlineGroup.remove(feedlineGroup.children[1]!);
      qubitNodes = [];
      couplerBridges = [];

      for (const q of topo.qubits) {
        const pos = mapChipCoord(q.x, q.y);

        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.25, 0.06, 28),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.2 })
        );
        pad.position.set(pos.x, 0.09, pos.z);
        topoGroup.add(pad);

        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.21, 28, 28),
          new THREE.MeshStandardMaterial({
            color: 0x00f0ff,
            emissive: 0x0077aa,
            emissiveIntensity: 0.65,
            transparent: true,
            opacity: 0.56,
            roughness: 0.12,
          })
        );
        orb.position.set(pos.x, 0.34, pos.z);
        topoGroup.add(orb);

        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.29, 0.018, 12, 36),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.65 })
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.set(pos.x, 0.12, pos.z);
        topoGroup.add(halo);

        const phaseRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.25, 0.012, 10, 32),
          new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.55 })
        );
        phaseRing.position.set(pos.x, 0.34, pos.z);
        topoGroup.add(phaseRing);

        const blochArrow = new THREE.ArrowHelper(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(pos.x, 0.34, pos.z),
          0.2,
          0xffffff,
          0.06,
          0.04
        );
        topoGroup.add(blochArrow);

        const feedline = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.018, 0.78, 12),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            metalness: 0.9,
            roughness: 0.24,
            transparent: true,
            opacity: 0.75,
          })
        );
        feedline.position.set(pos.x, 0.42, pos.z);
        feedlineGroup.add(feedline);

        const driveBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.095, 0.9, 16),
          new THREE.MeshBasicMaterial({
            color: 0x00f0ff,
            transparent: true,
            opacity: 0,
          })
        );
        driveBeam.position.set(pos.x, 0.54, pos.z);
        topoGroup.add(driveBeam);

        qubitNodes.push({ id: q.id, pos, orb, halo, phaseRing, driveBeam, blochArrow });
      }

      topo.couplers.forEach((c, idx) => {
        const qa = topo.qubits[c.u];
        const qb = topo.qubits[c.v];
        if (!qa || !qb) return;

        const uPos = mapChipCoord(qa.x, qa.y);
        const vPos = mapChipCoord(qb.x, qb.y);
        const midPos = uPos.clone().add(vPos).multiplyScalar(0.5);
        const dir = vPos.clone().sub(uPos);
        const len = dir.length();

        const mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(
            c.active ? 0.032 : 0.015,
            c.active ? 0.032 : 0.015,
            Math.max(0.1, len - 0.34),
            14
          ),
          new THREE.MeshStandardMaterial({
            color: c.active ? (c.error2Q > 0.02 ? 0xf59e0b : 0x22d3ee) : 0xf43f5e,
            emissive: c.active ? 0x0891b2 : 0x881337,
            emissiveIntensity: c.active ? 0.65 : 0.9,
            transparent: true,
            opacity: c.active ? 0.94 : 0.38,
          })
        );
        mesh.position.set(midPos.x, 0.14, midPos.z);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        topoGroup.add(mesh);

        const entangleTube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.056, 0.056, Math.max(0.1, len - 0.28), 16),
          new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0 })
        );
        entangleTube.position.set(midPos.x, 0.34, midPos.z);
        entangleTube.quaternion.copy(mesh.quaternion);
        topoGroup.add(entangleTube);

        couplerBridges.push({
          index: idx,
          midPos: new THREE.Vector3(midPos.x, 0.16, midPos.z),
          entangleTube,
        });
      });
    };

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    handleResize();
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    let rafId = 0;
    let lastOverlayUpdate = 0;
    const startTime = performance.now();

    const animateFrame = (now: number) => {
      const t = (now - startTime) * 0.001;
      const { topology: topo, simulation: sim, activeGate: gate, effectiveExplode: exp, autoOrbit: orbit } =
        latestPropsRef.current;

      const topoKey = `${topo.id}:${topo.couplers.map((c) => (c.active ? '1' : '0')).join('')}`;
      if (topoKey !== cachedTopoKey) {
        cachedTopoKey = topoKey;
        rebuildTopologyMeshes(topo);
      }

      if (orbit && !dragRef.current.dragging) {
        rotRef.current = { ...rotRef.current, yaw: rotRef.current.yaw + 0.0032 };
      }

      const { yaw, pitch, zoom } = rotRef.current;
      camera.position.set(
        zoom * Math.cos(pitch) * Math.sin(yaw),
        zoom * Math.sin(pitch) + 0.35,
        zoom * Math.cos(pitch) * Math.cos(yaw)
      );
      camera.lookAt(0, 0.24, 0);

      cryoStageGroup.position.y = -exp * 0.72;
      feedlineGroup.position.y = exp * 0.85;
      dustPoints.rotation.y = t * 0.045;

      const activeSet = new Set(gate?.targets ?? []);
      const isViolation = gate?.annotation === 'violation';

      for (const node of qubitNodes) {
        const bloch = sim.blochVectors[node.id];
        const p1 = bloch?.p1 ?? 0;
        const len = bloch?.length ?? 1;
        const isHot = activeSet.has(node.id);

        const orbMat = node.orb.material as THREE.MeshStandardMaterial;
        const baseColor = new THREE.Color().lerpColors(
          new THREE.Color(0x00f0ff),
          new THREE.Color(0xe879f9),
          Math.min(1, p1 * 1.35)
        );
        orbMat.color.copy(baseColor);
        orbMat.emissive.copy(baseColor);
        orbMat.emissiveIntensity = isHot ? 1.4 : 0.45 + 0.3 * Math.sin(t * 2.5 + node.id);

        // Rotate orbital phase ring smoothly for superposition/entangled qubits
        node.phaseRing.visible = len < 0.96 || p1 > 0.04 || isHot;
        node.phaseRing.rotation.x = Math.PI * 0.35 + Math.sin(t + node.id) * 0.25;
        node.phaseRing.rotation.y = t * 1.4 + node.id;

        if (bloch) {
          const dirVec = new THREE.Vector3(bloch.x, bloch.z, bloch.y);
          const mag = Math.max(0.06, dirVec.length());
          node.blochArrow.setDirection(
            dirVec.lengthSq() > 0.0001 ? dirVec.normalize() : new THREE.Vector3(0, 1, 0)
          );
          node.blochArrow.setLength(Math.max(0.05, 0.2 * mag), 0.055, 0.036);
          node.blochArrow.setColor(len < 0.35 ? 0xfbbf24 : 0xffffff);
        }

        const haloMat = node.halo.material as THREE.MeshBasicMaterial;
        haloMat.color.setHex(
          isHot ? (isViolation ? 0xff3b5c : 0x00f0ff) : len < 0.4 ? 0xe879f9 : 0x38bdf8
        );
        haloMat.opacity = isHot ? 0.98 : 0.45;
        node.halo.scale.setScalar(
          isHot ? 1.18 + 0.14 * Math.sin(t * 8) : 1 + 0.04 * Math.sin(t * 2 + node.id)
        );

        const beamMat = node.driveBeam.material as THREE.MeshBasicMaterial;
        beamMat.color.setHex(isViolation ? 0xff3b5c : gate?.gate === 'H' ? 0x00f0ff : 0xfbbf24);
        beamMat.opacity = isHot ? 0.28 + 0.2 * Math.abs(Math.sin(t * 7)) : 0;
      }

      // Entanglement plasma beams
      for (const bridge of couplerBridges) {
        const coupler = topo.couplers[bridge.index];
        const link = sim.entanglementLinks.find(
          (l) =>
            (l.u === coupler?.u && l.v === coupler?.v) ||
            (l.u === coupler?.v && l.v === coupler?.u)
        );
        const tubeMat = bridge.entangleTube.material as THREE.MeshBasicMaterial;
        tubeMat.opacity =
          coupler?.active && link && link.strength > 0.05
            ? Math.min(0.85, link.strength * (0.55 + 0.25 * Math.sin(t * 4)))
            : 0;
      }

      // Traveling Microwave Pulse Orbs & Violation Arc
      pulseOrbs.forEach((o) => {
        o.visible = false;
      });
      (violationBridge.material as THREE.MeshBasicMaterial).opacity = 0;

      if (gate && gate.targets.length >= 2) {
        const qa = topo.qubits[gate.targets[0]!];
        const qb = topo.qubits[gate.targets[1]!];
        if (qa && qb) {
          const pA = mapChipCoord(qa.x, qa.y).setY(0.32);
          const pB = mapChipCoord(qb.x, qb.y).setY(0.32);
          const isSwap = gate.gate === 'SWAP';
          const count = isSwap ? 3 : 2;
          for (let i = 0; i < count; i++) {
            const orb = pulseOrbs[i]!;
            orb.visible = true;
            const phase = (t * 2.0 + i / count) % 1;
            const alpha = isSwap && i % 2 === 1 ? 1 - phase : phase;
            orb.position.lerpVectors(pA, pB, alpha);
            (orb.material as THREE.MeshBasicMaterial).color.setHex(
              isViolation ? 0xff3b5c : isSwap ? 0xfbbf24 : 0x00f0ff
            );
          }
          if (isViolation) {
            const dir = pB.clone().sub(pA);
            violationBridge.position.copy(pA).add(pB).multiplyScalar(0.5);
            violationBridge.scale.y = Math.max(0.1, dir.length());
            violationBridge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            (violationBridge.material as THREE.MeshBasicMaterial).opacity =
              0.45 + 0.35 * Math.sin(t * 10);
          }
        }
      } else if (sim.entanglementLinks.length > 0) {
        const topLink = sim.entanglementLinks[0]!;
        const qa = topo.qubits[topLink.u];
        const qb = topo.qubits[topLink.v];
        if (qa && qb) {
          const orb = pulseOrbs[0]!;
          orb.visible = true;
          orb.position.lerpVectors(
            mapChipCoord(qa.x, qa.y).setY(0.34),
            mapChipCoord(qb.x, qb.y).setY(0.34),
            0.5 + 0.5 * Math.sin(t * 2.5)
          );
          (orb.material as THREE.MeshBasicMaterial).color.setHex(0xe879f9);
        }
      }

      if (cosmicFlashRef.current > 0) {
        const age = (performance.now() - cosmicFlashRef.current) * 0.001;
        if (age < 0.75) {
          (cosmicBolt.material as THREE.MeshBasicMaterial).opacity = (1 - age / 0.75) * 0.92;
        } else {
          (cosmicBolt.material as THREE.MeshBasicMaterial).opacity = 0;
          cosmicFlashRef.current = 0;
        }
      }

      renderer.render(scene, camera);

      if (now - lastOverlayUpdate > 32) {
        lastOverlayUpdate = now;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w > 0 && h > 0) {
          setCouplerOverlays(
            couplerBridges.map((b) => {
              const proj = b.midPos.clone().project(camera);
              const c = topo.couplers[b.index]!;
              return {
                index: b.index,
                x: (proj.x * 0.5 + 0.5) * w,
                y: (-proj.y * 0.5 + 0.5) * h,
                active: c.active,
                error2Q: c.error2Q,
                visible: proj.z < 1,
              };
            })
          );

          setQubitOverlays(
            qubitNodes.map((qn) => {
              const proj = new THREE.Vector3(qn.pos.x, 0.68, qn.pos.z).project(camera);
              const logicalIdx = sim.logicalToPhysical.indexOf(qn.id);
              const bloch = sim.blochVectors[qn.id];
              return {
                id: qn.id,
                label: topo.qubits[qn.id]?.label ?? `Q${qn.id}`,
                logicalTag: logicalIdx >= 0 ? `q${logicalIdx}` : '',
                p1Pct: Math.round((bloch?.p1 ?? 0) * 100),
                x: (proj.x * 0.5 + 0.5) * w,
                y: (-proj.y * 0.5 + 0.5) * h,
                isHot: activeSet.has(qn.id),
                visible: proj.z < 1,
              };
            })
          );
        }
      }

      rafId = window.requestAnimationFrame(animateFrame);
    };

    rafId = window.requestAnimationFrame(animateFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.dispose();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.hypot(dx, dy) > 2) setAutoOrbit(false);
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setRotation((prev) => ({
      ...prev,
      yaw: prev.yaw - dx * 0.0085,
      pitch: Math.max(0.18, Math.min(1.22, prev.pitch + dy * 0.0065)),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    setRotation((prev) => ({
      ...prev,
      zoom: Math.max(3.4, Math.min(7.8, prev.zoom + e.deltaY * 0.0025)),
    }));
  };

  const triggerCosmicRay = () => {
    setCosmicFlash(performance.now());
    quantumSound.playCrashBuzz();
    if (onCosmicRayZap) {
      onCosmicRayZap();
      return;
    }
    const activeIndices = topology.couplers
      .map((c, idx) => (c.active ? idx : -1))
      .filter((idx) => idx >= 0);
    if (activeIndices.length > 0) {
      const pick = activeIndices[Math.floor(Math.random() * activeIndices.length)]!;
      onToggleCoupler(pick);
    }
  };

  return (
    <div className="glass-panel relative flex flex-col overflow-hidden rounded-2xl">
      {/* Clean Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/60 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm font-semibold text-white">
                3D Cryo-QPU Hardware Chip
              </h3>
              <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                {modeLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Drag to orbit · Scroll to zoom · Click any wire % pill to cut or heal it
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onTogglePlaySteps && (
            <button
              type="button"
              onClick={onTogglePlaySteps}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                isPlayingSteps
                  ? 'border-rose-400/50 bg-rose-500/20 text-rose-100'
                  : 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30'
              }`}
            >
              {isPlayingSteps ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {isPlayingSteps ? 'Pause 3D' : 'Run 3D'}
            </button>
          )}
          <button
            type="button"
            onClick={triggerCosmicRay}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
          >
            <Zap className="h-3.5 w-3.5 text-amber-300" />
            Break Wire
          </button>

          {hasBrokenCoupler && (
            <button
              type="button"
              onClick={() => {
                quantumSound.playAiSuccessArpeggio();
                onResetCouplers();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/25"
            >
              <Unlink className="h-3.5 w-3.5" />
              Heal Wires
            </button>
          )}

          <button
            type="button"
            onClick={() => setExplodeLevel((v) => (v > 0.5 ? 0 : 1))}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              effectiveExplode > 0.3
                ? 'border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {effectiveExplode > 0.3 ? '3D Exploded' : 'Explode 3D'}
          </button>

          <button
            type="button"
            onClick={() => setAutoOrbit((v) => !v)}
            title="Toggle auto-orbit"
            className={`rounded-lg border p-1.5 transition ${
              autoOrbit
                ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-200'
                : 'border-white/10 bg-white/5 text-slate-300'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setRotation({ yaw: -0.54, pitch: 0.62, zoom: 4.85 });
              setExplodeLevel(0);
              setAutoOrbit(true);
            }}
            title="Reset 3D camera"
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 3D WebGL Viewport */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        className="relative h-[370px] w-full cursor-grab select-none overflow-hidden bg-[radial-gradient(circle_at_50%_40%,rgba(14,165,233,0.12),rgba(4,7,15,0.97))] active:cursor-grabbing sm:h-[415px]"
      >
        <div ref={containerRef} className="h-full w-full" />

        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-amber-200">
            {webglError}
          </div>
        )}

        {/* Qubit Labels with Live State Telemetry */}
        {qubitOverlays.map(
          (q) =>
            q.visible && (
              <div
                key={`q_${q.id}`}
                style={{ left: `${q.x}px`, top: `${q.y}px` }}
                title={`${q.label}: ${q.p1Pct}% chance of measuring |1⟩`}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full pb-1 text-center"
              >
                <div
                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold backdrop-blur-sm ${
                    q.isHot
                      ? 'border-cyan-300 bg-cyan-950/90 text-cyan-100 shadow-[0_0_12px_rgba(0,240,255,0.5)]'
                      : 'border-white/15 bg-slate-950/85 text-white'
                  }`}
                >
                  <span>{q.label}</span>
                  {q.logicalTag && <span className="text-cyan-300">({q.logicalTag})</span>}
                  <span className="rounded bg-white/10 px-1 text-[9px] text-emerald-300">
                    {q.p1Pct}%
                  </span>
                </div>
              </div>
            )
        )}

        {/* Clickable Coupler % Pills */}
        {couplerOverlays.map(
          (c) =>
            c.visible && (
              <button
                key={`c_${c.index}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (c.active) quantumSound.playCrashBuzz();
                  else quantumSound.playAiSuccessArpeggio();
                  onToggleCoupler(c.index);
                }}
                style={{ left: `${c.x}px`, top: `${c.y}px` }}
                title={c.active ? 'Click to cut this wire' : 'Click to heal this wire'}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold backdrop-blur-md transition hover:scale-110 ${
                  c.active
                    ? c.error2Q > 0.02
                      ? 'border-amber-400/60 bg-slate-950/90 text-amber-300'
                      : 'border-cyan-400/50 bg-slate-950/90 text-cyan-200'
                    : 'border-rose-400 bg-rose-950/95 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.65)]'
                }`}
              >
                {c.active ? `${(c.error2Q * 100).toFixed(1)}%` : 'CUT ✕'}
              </button>
            )
        )}

        {/* Clean Bottom Legend */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-1.5 text-[11px] backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
              Microwave Wire
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 rounded-full bg-fuchsia-400 shadow-[0_0_8px_#e879f9]" />
              Entanglement
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Cut / Crash
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-400">{topology.vendorInspired}</span>
        </div>
      </div>
    </div>
  );
};
