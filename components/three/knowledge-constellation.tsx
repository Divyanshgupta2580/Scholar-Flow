"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface KnowledgeConstellationProps {
  variant?: "hero" | "ambient";
  className?: string;
}

/**
 * Interactive Three.js 3D Academic Knowledge Constellation.
 * Renders a central faceted AI core, three orbital rings (Learn, Ask, Achieve),
 * and floating neural knowledge particles with subtle pointer parallax.
 */
export function KnowledgeConstellation({
  variant = "hero",
  className = "",
}: KnowledgeConstellationProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      // Graceful fallback if WebGL context cannot be created
      return;
    }

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.z = variant === "hero" ? 6.2 : 5.4;

    const root = new THREE.Group();
    scene.add(root);

    // Lights
    const ambientLight = new THREE.AmbientLight(0x88aaff, 0.9);
    scene.add(ambientLight);

    const blueLight = new THREE.PointLight(0x168bff, 18, 20);
    blueLight.position.set(3.5, 3, 4);
    scene.add(blueLight);

    const purpleLight = new THREE.PointLight(0x744bff, 16, 20);
    purpleLight.position.set(-3.5, -2.5, 3);
    scene.add(purpleLight);

    // 1. Central AI Knowledge Core (solid + wireframe lattice)
    const coreGeo = new THREE.IcosahedronGeometry(variant === "hero" ? 1.15 : 1.0, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x101a3d,
      emissive: 0x162b6e,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.72,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    root.add(coreMesh);

    const wireGeo = new THREE.IcosahedronGeometry(variant === "hero" ? 1.24 : 1.08, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x247bff,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    root.add(wireMesh);

    // 2. Three orbital rings (Learn • Ask • Achieve)
    const ringConfigs = [
      { radius: 1.85, tube: 0.014, color: 0x168bff, rx: Math.PI * 0.34, ry: 0.2 },
      { radius: 2.25, tube: 0.012, color: 0x247bff, rx: -Math.PI * 0.28, ry: 0.65 },
      { radius: 2.65, tube: 0.011, color: 0x744bff, rx: Math.PI * 0.16, ry: -0.45 },
    ];

    const rings: THREE.Mesh[] = [];
    const ringGeos: THREE.TorusGeometry[] = [];
    const ringMats: THREE.MeshBasicMaterial[] = [];

    for (const cfg of ringConfigs) {
      const rGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 96);
      const rMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: variant === "hero" ? 0.55 : 0.4,
      });
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.rotation.set(cfg.rx, cfg.ry, 0);
      root.add(ring);
      rings.push(ring);
      ringGeos.push(rGeo);
      ringMats.push(rMat);
    }

    // 3. Orbiting satellite nodes
    const nodeGeo = new THREE.SphereGeometry(0.055, 12, 12);
    const nodeMatBlue = new THREE.MeshBasicMaterial({ color: 0x168bff });
    const nodeMatPurple = new THREE.MeshBasicMaterial({ color: 0x744bff });
    const satellites: Array<{ mesh: THREE.Mesh; radius: number; speed: number; phase: number; tilt: number }> = [];

    const satCount = variant === "hero" ? 8 : 5;
    for (let i = 0; i < satCount; i++) {
      const mesh = new THREE.Mesh(nodeGeo, i % 2 === 0 ? nodeMatBlue : nodeMatPurple);
      root.add(mesh);
      satellites.push({
        mesh,
        radius: 1.85 + (i % 3) * 0.4,
        speed: 0.35 + (i % 4) * 0.12,
        phase: (i / satCount) * Math.PI * 2,
        tilt: ((i % 3) - 1) * 0.55,
      });
    }

    // 4. Ambient starfield / knowledge particles
    const particleCount = variant === "hero" ? 140 : 60;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const c1 = new THREE.Color(0x168bff);
    const c2 = new THREE.Color(0x744bff);

    for (let i = 0; i < particleCount; i++) {
      const r = 2.6 + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      const mixed = c1.clone().lerp(c2, Math.random());
      colors[i * 3] = mixed.r;
      colors[i * 3 + 1] = mixed.g;
      colors[i * 3 + 2] = mixed.b;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particlesGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const particlesMat = new THREE.PointsMaterial({
      size: variant === "hero" ? 0.045 : 0.038,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    root.add(particles);

    // Pointer parallax state
    let targetX = 0;
    let targetY = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.55;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.4;
    };

    if (variant === "hero" && !prefersReducedMotion) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const elapsed = (now - startTime) * 0.001;

      coreMesh.rotation.y = elapsed * 0.22;
      coreMesh.rotation.x = Math.sin(elapsed * 0.35) * 0.14;
      wireMesh.rotation.y = -elapsed * 0.16;
      wireMesh.rotation.z = elapsed * 0.1;

      rings.forEach((ring, idx) => {
        ring.rotation.z = elapsed * (0.14 + idx * 0.05) * (idx % 2 === 0 ? 1 : -1);
      });

      satellites.forEach((sat) => {
        const angle = sat.phase + elapsed * sat.speed;
        sat.mesh.position.set(
          Math.cos(angle) * sat.radius,
          Math.sin(angle) * sat.radius * Math.sin(sat.tilt),
          Math.sin(angle) * sat.radius * Math.cos(sat.tilt)
        );
      });

      particles.rotation.y = elapsed * 0.04;

      // Smooth pointer damping
      root.rotation.y += (targetX - root.rotation.y) * 0.05;
      root.rotation.x += (targetY - root.rotation.x) * 0.05;

      renderer.render(scene, camera);

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (prefersReducedMotion) {
      renderFrame(startTime);
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (variant === "hero" && !prefersReducedMotion) {
        window.removeEventListener("pointermove", handlePointerMove);
      }
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ringGeos.forEach((g) => g.dispose());
      ringMats.forEach((m) => m.dispose());
      nodeGeo.dispose();
      nodeMatBlue.dispose();
      nodeMatPurple.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      renderer.dispose();
    };
  }, [variant]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
