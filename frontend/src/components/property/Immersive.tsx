import { Maximize2, Minus, MousePointer2, Plus, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Spinner } from '@/components/ui';
import { mediaUrl } from '@/lib/api';
import { generateLayout, ROOM_COLORS, type Layout } from '@/lib/layout';
import type { PropertyType } from '@/types';

/* ───────────────────────── Visor 360° (equirectangular) ───────────────────────── */
export function Panorama360({ url, className = 'h-[420px]' }: { url: string; className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const api = useRef<{ zoom: (d: number) => void; reset: () => void }>();

  useEffect(() => {
    const mount = mountRef.current!;
    setLoading(true);
    setError(false);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 1, 1100);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const geometry = new THREE.SphereGeometry(500, 60, 40);
    geometry.scale(-1, 1, 1);
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    let material: THREE.MeshBasicMaterial | null = null;
    loader.load(
      mediaUrl(url),
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        material = new THREE.MeshBasicMaterial({ map: tex });
        scene.add(new THREE.Mesh(geometry, material));
        setLoading(false);
      },
      undefined,
      () => {
        setError(true);
        setLoading(false);
      },
    );

    let lon = 0;
    let lat = 0;
    let auto = true;
    let dragging = false;
    let sx = 0, sy = 0, slon = 0, slat = 0;
    const el = renderer.domElement;
    el.style.cursor = 'grab';
    el.style.touchAction = 'none';
    const down = (e: PointerEvent) => {
      dragging = true;
      auto = false;
      sx = e.clientX; sy = e.clientY; slon = lon; slat = lat;
      el.style.cursor = 'grabbing';
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      lon = (sx - e.clientX) * 0.15 + slon;
      lat = (e.clientY - sy) * 0.15 + slat;
    };
    const up = () => {
      dragging = false;
      el.style.cursor = 'grab';
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.05, 35, 95);
      camera.updateProjectionMatrix();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('wheel', wheel, { passive: false });
    api.current = {
      zoom: (d) => {
        camera.fov = THREE.MathUtils.clamp(camera.fov + d, 35, 95);
        camera.updateProjectionMatrix();
      },
      reset: () => {
        lon = 0; lat = 0; camera.fov = 75; camera.updateProjectionMatrix(); auto = true;
      },
    };

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    let raf = 0;
    const target = new THREE.Vector3();
    const tick = () => {
      if (auto) lon += 0.04;
      lat = Math.max(-85, Math.min(85, lat));
      const phi = THREE.MathUtils.degToRad(90 - lat);
      const theta = THREE.MathUtils.degToRad(lon);
      target.set(500 * Math.sin(phi) * Math.cos(theta), 500 * Math.cos(phi), 500 * Math.sin(phi) * Math.sin(theta));
      camera.lookAt(target);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('wheel', wheel);
      geometry.dispose();
      material?.map?.dispose();
      material?.dispose();
      renderer.dispose();
      mount.removeChild(el);
    };
  }, [url]);

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-navy-900 ${className}`}>
      <div ref={mountRef} className="h-full w-full" />
      {loading && (
        <div className="absolute inset-0 grid place-items-center bg-navy-900/70">
          <Spinner className="h-8 w-8 text-white" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/80">
          No se pudo cargar la imagen 360°.
        </div>
      )}
      <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
        <MousePointer2 className="h-3.5 w-3.5" /> Arrastra para recorrer · 360°
      </div>
      <div className="absolute bottom-3 right-3 flex gap-1.5">
        {[
          { i: Plus, f: () => api.current?.zoom(-8), l: 'Acercar' },
          { i: Minus, f: () => api.current?.zoom(8), l: 'Alejar' },
          { i: RotateCcw, f: () => api.current?.reset(), l: 'Reiniciar' },
          { i: Maximize2, f: () => mountRef.current?.parentElement?.requestFullscreen?.(), l: 'Pantalla completa' },
        ].map(({ i: I, f, l }) => (
          <button key={l} onClick={f} aria-label={l} className="grid h-9 w-9 place-items-center rounded-xl bg-white/90 text-navy-800 shadow hover:bg-white">
            <I className="h-4 w-4" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Plano esquemático 2D ───────────────────────── */
interface LayoutProps {
  bedrooms: number;
  bathrooms: number;
  areaM2?: number;
  type: PropertyType;
  hasGarage?: boolean;
}

export function FloorPlan(props: LayoutProps & { imageUrl?: string }) {
  const layout = useMemo(() => generateLayout(props), [props.bedrooms, props.bathrooms, props.areaM2, props.type]); // eslint-disable-line
  if (props.imageUrl) {
    return <img src={mediaUrl(props.imageUrl)} alt="Plano del sitio" className="w-full rounded-2xl border border-slate-200 bg-white object-contain" />;
  }
  const scale = 600 / layout.width;
  const H = layout.depth * scale;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <svg viewBox={`-20 -20 ${600 + 40} ${H + 60}`} className="w-full">
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="#EEF2F8" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x="-20" y="-20" width={640} height={H + 60} fill="url(#grid)" />
        {layout.rooms.map((r) => {
          const x = r.x * scale, y = r.y * scale, w = r.w * scale, h = r.h * scale;
          const m2 = (r.w * r.h).toFixed(1);
          return (
            <g key={r.name + r.x}>
              <rect x={x} y={y} width={w} height={h} fill={ROOM_COLORS[r.kind]} stroke="#0D2240" strokeWidth="4" />
              {w > 70 && (
                <>
                  <text x={x + w / 2} y={y + h / 2 - 4} textAnchor="middle" fontSize={w < 110 ? 11 : 14} fontWeight="700" fill="#0D2240">{r.name}</text>
                  <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontSize="11" fill="#4D6B9E">{m2} m²</text>
                </>
              )}
            </g>
          );
        })}
        {/* puerta de ingreso */}
        <path d={`M ${600 * 0.15} 0 a 40 40 0 0 1 40 -40`} fill="none" stroke="#E86A17" strokeWidth="3" transform={`translate(0 ${H}) scale(1 -1)`} />
        <text x="300" y={H + 32} textAnchor="middle" fontSize="12" fill="#64748B">
          Plano esquemático referencial · {layout.width.toFixed(1)} m × {layout.depth.toFixed(1)} m
        </text>
      </svg>
    </div>
  );
}

/* ───────────────────────── Modelo 3D interactivo ───────────────────────── */
function buildMaqueta(layout: Layout) {
  const group = new THREE.Group();
  const wallH = 2.6;
  const t = 0.12;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const outerMat = new THREE.MeshStandardMaterial({ color: 0x0d2240, roughness: 0.6 });

  layout.rooms.forEach((r) => {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(r.w, 0.06, r.h),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(ROOM_COLORS[r.kind]), roughness: 0.9 }),
    );
    floor.position.set(r.x + r.w / 2, 0.03, r.y + r.h / 2);
    floor.receiveShadow = true;
    group.add(floor);
    const walls: [number, number, number, number][] = [
      [r.x + r.w / 2, r.y, r.w, t],
      [r.x + r.w / 2, r.y + r.h, r.w, t],
      [r.x, r.y + r.h / 2, t, r.h],
      [r.x + r.w, r.y + r.h / 2, t, r.h],
    ];
    walls.forEach(([cx, cz, w, d], idx) => {
      const isOuter =
        (idx === 0 && r.y === 0) ||
        (idx === 1 && Math.abs(r.y + r.h - layout.depth) < 0.01) ||
        (idx === 2 && r.x === 0) ||
        (idx === 3 && Math.abs(r.x + r.w - layout.width) < 0.01);
      const len = Math.max(w, d);
      // aberturas de puerta en muros interiores
      const h = isOuter ? wallH : wallH;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), isOuter ? outerMat : wallMat);
      mesh.position.set(cx, h / 2, cz);
      mesh.castShadow = true;
      if (!isOuter && len > 1.6) mesh.scale.set(w > d ? 0.55 : 1, 1, d > w ? 0.55 : 1);
      group.add(mesh);
    });
    // mobiliario simbólico
    const furn = (w: number, h: number, d: number, color: number, fx = 0.5, fz = 0.5) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
      m.position.set(r.x + r.w * fx, h / 2 + 0.06, r.y + r.h * fz);
      m.castShadow = true;
      group.add(m);
    };
    if (r.kind === 'bedroom') furn(Math.min(1.6, r.w * 0.6), 0.5, Math.min(2, r.h * 0.55), 0xe2e8f0, 0.5, 0.6);
    if (r.kind === 'living') { furn(Math.min(2.2, r.w * 0.5), 0.8, 0.8, 0x1598b5, 0.35, 0.25); furn(1.2, 0.75, 0.8, 0x8b5e3c, 0.7, 0.6); }
    if (r.kind === 'kitchen') furn(r.w * 0.85, 0.9, 0.6, 0xe86a17, 0.5, 0.15);
    if (r.kind === 'bath') furn(Math.min(0.8, r.w * 0.5), 0.5, 0.6, 0xffffff, 0.5, 0.3);
  });
  group.position.set(-layout.width / 2, 0, -layout.depth / 2);
  return group;
}

export function Model3DViewer(props: LayoutProps & { modelUrl?: string; className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const layout = useMemo(() => generateLayout(props), [props.bedrooms, props.bathrooms, props.areaM2, props.type]); // eslint-disable-line

  useEffect(() => {
    const mount = mountRef.current!;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f8);
    const camera = new THREE.PerspectiveCamera(45, mount.clientWidth / mount.clientHeight, 0.1, 500);
    const size = Math.max(layout.width, layout.depth);
    camera.position.set(size * 0.9, size * 1.1, size * 1.2);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(size, size * 2, size * 0.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = sc.bottom = -size; sc.right = sc.top = size;
    scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(size * 6, size * 6), new THREE.MeshStandardMaterial({ color: 0xdfe6ef }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.8;
    controls.addEventListener('start', () => (controls.autoRotate = false));

    if (props.modelUrl) {
      setLoading(true);
      new GLTFLoader().load(
        mediaUrl(props.modelUrl),
        (gltf) => {
          const obj = gltf.scene;
          const box = new THREE.Box3().setFromObject(obj);
          const s = size / Math.max(...box.getSize(new THREE.Vector3()).toArray());
          obj.scale.setScalar(s);
          box.setFromObject(obj);
          obj.position.sub(box.getCenter(new THREE.Vector3())).setY(0);
          scene.add(obj);
          setLoading(false);
        },
        undefined,
        () => {
          scene.add(buildMaqueta(layout));
          setLoading(false);
        },
      );
    } else {
      scene.add(buildMaqueta(layout));
    }

    const ro = new ResizeObserver(() => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    });
    ro.observe(mount);
    let raf = 0;
    const tick = () => {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | undefined;
        mat?.dispose?.();
      });
      mount.removeChild(renderer.domElement);
    };
  }, [layout, props.modelUrl]);

  return (
    <div className={`relative overflow-hidden rounded-2xl ${props.className ?? 'h-[420px]'}`}>
      <div ref={mountRef} className="h-full w-full" />
      {loading && (
        <div className="absolute inset-0 grid place-items-center bg-white/60">
          <Spinner className="h-8 w-8" />
        </div>
      )}
      <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-navy-900/75 px-3 py-1 text-xs font-semibold text-white">
        Modelo 3D · arrastra para girar, rueda para acercar
      </div>
    </div>
  );
}
