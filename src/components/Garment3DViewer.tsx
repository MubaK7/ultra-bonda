"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RotateCw, ZoomIn, ZoomOut, RefreshCw, Info, Pause, Play } from "lucide-react";
import { AI_PREVIEW_LABEL } from "@/lib/i18n";
import { Locale } from "@/lib/types";

interface Garment3DViewerProps {
  frontImageUrl: string;
  backImageUrl: string;
  productName: string;
  locale: Locale;
  autoSpin?: boolean;
}

/**
 * Interactive Three.js 3D Studio Turntable Viewer.
 * Renders front and back cleaned studio textures on a softly beveled 3D garment
 * display panel under 3-point studio lighting, with drag-to-rotate, zoom controls,
 * auto-rotate 360°, and photo fallback if WebGL is unavailable.
 *
 * Always displays the mandatory honest preview label in English or Amharic.
 */
export function Garment3DViewer({
  frontImageUrl,
  backImageUrl,
  productName,
  locale,
  autoSpin = true,
}: Garment3DViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState(false);
  const [spinning, setSpinning] = useState(autoSpin);
  const [zoom, setZoom] = useState(3.15);
  const spinningRef = useRef(spinning);
  const zoomRef = useRef(zoom);
  const rotYRef = useRef(0.18);
  const rotXRef = useRef(0.05);

  useEffect(() => {
    spinningRef.current = spinning;
  }, [spinning]);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.1, zoomRef.current);

    // 3-point luxury studio lighting
    const ambient = new THREE.AmbientLight(0xfffaf0, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6b0f2b, 0.45);
    rimLight.position.set(-4, 2, -3);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    // Studio turntable pedestal
    const pedestalGeo = new THREE.CylinderGeometry(1.15, 1.25, 0.12, 64);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0xe6dbc7,
      roughness: 0.65,
      metalness: 0.08,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -1.28;
    group.add(pedestal);

    // Subtle burgundy trim ring
    const ringGeo = new THREE.TorusGeometry(1.16, 0.015, 16, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x6b0f2b,
      roughness: 0.4,
      metalness: 0.35,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -1.22;
    group.add(ring);

    const loader = new THREE.TextureLoader();
    const frontTex = loader.load(frontImageUrl);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    const backTex = loader.load(backImageUrl || frontImageUrl);
    backTex.colorSpace = THREE.SRGBColorSpace;

    // 3D garment display card with thickness representing front & back studio reconstruction
    const sideMat = new THREE.MeshStandardMaterial({
      color: 0xece3d3,
      roughness: 0.8,
      metalness: 0.05,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: 0.72,
      metalness: 0.02,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: backTex,
      roughness: 0.72,
      metalness: 0.02,
    });

    const cardGeo = new THREE.BoxGeometry(1.78, 2.22, 0.09);
    const garmentMesh = new THREE.Mesh(cardGeo, [
      sideMat, // right
      sideMat, // left
      sideMat, // top
      sideMat, // bottom
      frontMat, // front (+z)
      backMat, // back (-z)
    ]);
    garmentMesh.position.y = 0.02;
    group.add(garmentMesh);

    // Drag interaction
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      setSpinning(false);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotYRef.current += dx * 0.012;
      rotXRef.current = Math.max(-0.35, Math.min(0.35, rotXRef.current + dy * 0.008));
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.style.cursor = "grab";
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || 500;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (spinningRef.current) {
        rotYRef.current += 0.008;
      }
      group.rotation.y += (rotYRef.current - group.rotation.y) * 0.12;
      group.rotation.x += (rotXRef.current - group.rotation.x) * 0.12;
      camera.position.z += (zoomRef.current - camera.position.z) * 0.12;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    };
  }, [frontImageUrl, backImageUrl]);

  if (webglError) {
    return (
      <div className="relative rounded-2xl overflow-hidden bg-[#EFE8DA] border border-ink/10 aspect-[4/5] flex flex-col items-center justify-center p-4 text-center">
        <img
          src={frontImageUrl}
          alt={productName}
          className="h-full w-full object-contain rounded-xl"
        />
        <p className="absolute bottom-3 inset-x-3 rounded-lg bg-ink/80 text-cream text-xs px-3 py-2">
          3D preview unavailable on this device — showing studio photo fallback.
        </p>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#FAF7F1] to-[#EAE0CE] border border-ink/10">
      {/* Honest AI Preview Label */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-start justify-between gap-2 pointer-events-none">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1.5 text-[11px] font-medium text-cream backdrop-blur">
          <Info className="w-3.5 h-3.5 shrink-0 text-cream/90" />
          <span>{AI_PREVIEW_LABEL[locale]}</span>
        </div>
      </div>

      <div ref={containerRef} className="w-full h-[420px] sm:h-[500px] touch-none" />

      {/* Interactive Controls */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full bg-cream/90 border border-ink/15 px-3 py-1.5 shadow-sm backdrop-blur">
        <button
          type="button"
          onClick={() => setSpinning((s) => !s)}
          className="rounded-full p-1.5 text-ink hover:bg-burgundy/10 hover:text-burgundy transition-colors"
          title={spinning ? "Pause 360° spin" : "Auto-rotate 360°"}
        >
          {spinning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => {
            rotYRef.current += Math.PI;
            setSpinning(false);
          }}
          className="rounded-full p-1.5 text-ink hover:bg-burgundy/10 hover:text-burgundy transition-colors"
          title="Flip front / back"
        >
          <RotateCw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(2.1, z - 0.35))}
          className="rounded-full p-1.5 text-ink hover:bg-burgundy/10 hover:text-burgundy transition-colors"
          title="Zoom in"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(4.6, z + 0.35))}
          className="rounded-full p-1.5 text-ink hover:bg-burgundy/10 hover:text-burgundy transition-colors"
          title="Zoom out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            rotYRef.current = 0.18;
            rotXRef.current = 0.05;
            setZoom(3.15);
          }}
          className="rounded-full p-1.5 text-ink hover:bg-burgundy/10 hover:text-burgundy transition-colors"
          title="Reset camera"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
