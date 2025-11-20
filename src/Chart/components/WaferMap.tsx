import { useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";

// 기본 색상 맵 (상태 -> 색상)
// 기본 색상 맵 (상태 -> 색상) 또는 연속형 value 컬러맵
const DEFAULT_PALETTE: Record<string, string> = {
  good: "#4caf50",
  bad: "#f44336",
  warn: "#ffb300",
  empty: "#cfd8dc",
};

// 연속형 컬러맵 (0~1 구간)
function continuousColorMap(t: number): string {
  // t : 0~1
  const r = Math.floor(255 * t);
  const g = Math.floor(255 * (1 - t));
  const b = Math.floor(180 * (1 - Math.abs(t - 0.5) * 2));
  return `rgb(${r},${g},${b})`;
}

export type DieDatum = {
  id: string | number;
  x: number; // grid x
  y: number; // grid y
  status?: string; // good/bad/warn/...
  value?: number; // optional metric
};

type WaferMap3DProps = {
  diameter?: number; // wafer diameter in world units
  pitch?: number; // spacing between dies
  dieSize?: number; // die size
  rows?: number;
  cols?: number;
  data?: DieDatum[]; // if not provided, will generate a demo pattern
  palette?: Record<string, string>;
  onDieClick?: (die: DieDatum | null) => void;
  useContinuousColorMap?: boolean;
};

function generateDemo(rows: number, cols: number): DieDatum[] {
  const arr: DieDatum[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const r = Math.random();
      const status = r > 0.95 ? "bad" : r > 0.8 ? "warn" : "good";
      arr.push({ id: `${i}-${j}`, x: i - Math.floor(cols / 2), y: j - Math.floor(rows / 2), status });
    }
  }
  return arr;
}


interface DieInstancedProps {
  data: DieDatum[];
  dieSize: number;
  pitch: number;
  palette: Record<string, string>;
  selectedId: string | number | null;
  useContinuousColorMap?: boolean;
}

// A small helper component that renders all dies using InstancedMesh for performance
function DieInstanced({
  data,
  dieSize,
  pitch,
  palette,
  selectedId,
  useContinuousColorMap = false,
}: DieInstancedProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = data.length;

  // we compute transforms and colors once
  const { matrices, colors } = useMemo(() => {
    const mats: THREE.Matrix4[] = [];
    const cols: string[] = [];
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3();

    // value min-max 구하기
    const values = data.map((d) => d.value ?? null).filter((v) => v !== null) as number[];
    const vmin = values.length > 0 ? Math.min(...values) : 0;
    const vmax = values.length > 0 ? Math.max(...values) : 1;
    const vrange = vmax - vmin || 1;

    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      pos.set(d.x * pitch, d.y * pitch, 0);
      m.identity();
      m.makeTranslation(pos.x, pos.y, 0);
      mats.push(m.clone());

      if (useContinuousColorMap && d.value != null) {
        const t = (d.value - vmin) / vrange;
        cols.push(continuousColorMap(t));
      } else {
        cols.push(palette[d.status || "empty"] || palette.empty || "#888");
      }
    }
    return { matrices: mats, colors: cols };
  }, [data, pitch, palette, useContinuousColorMap]);

  // set instance matrices and colors on mount
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      mesh.setMatrixAt(i, matrices[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    // colors
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      color.set(colors[i]);
      mesh.setColorAt(i, color);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [matrices, colors, count]);

  // highlight selected by scaling its matrix slightly on each frame
  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (selectedId == null) return;
    const idx = data.findIndex((d) => d.id === selectedId);
    if (idx >= 0) {
      // create scaled matrix for selected instance
      const base = matrices[idx];
      const scaled = base.clone();
      const s = 1.15;
      const scaleMat = new THREE.Matrix4().makeScale(s, s, 1.0);
      scaled.multiply(scaleMat);
      mesh.setMatrixAt(idx, scaled);
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow receiveShadow>
      <boxGeometry args={[dieSize, dieSize, dieSize * 0.2]} />
      <meshStandardMaterial vertexColors />
    </instancedMesh>
  );
}

interface InteractionLayerProps {
  data: DieDatum[];
  onClick: (d: DieDatum | null) => void;
  onHover: (d: DieDatum | null) => void;
}

// Raycast + interaction layer (picks instances and maps to DieDatum)
function InteractionLayer({ data, onClick, onHover }: InteractionLayerProps) {
  const { gl, scene, camera } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const pointer = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    function handlePointerMove(e: PointerEvent) {
      const rect = gl.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(scene.children, true);
      // find nearest instancedMesh
      const inst = intersects.find((it) => it.instanceId !== undefined);
      if (inst && inst.instanceId !== undefined) {
        const id = inst.instanceId as number;
        onHover(data[id]);
      } else onHover(null);
    }
    function handlePointerDown(e: PointerEvent) {
      const rect = gl.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(scene.children, true);
      const inst = intersects.find((it) => it.instanceId !== undefined);
      if (inst && inst.instanceId !== undefined) {
        const id = inst.instanceId as number;
        onClick(data[id]);
      } else onClick(null);
    }
    gl.domElement.addEventListener("pointermove", handlePointerMove);
    gl.domElement.addEventListener("pointerdown", handlePointerDown);
    return () => {
      gl.domElement.removeEventListener("pointermove", handlePointerMove);
      gl.domElement.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [gl, scene, camera, raycaster, pointer, data, onClick, onHover]);

  return null;
}

export default function WaferMap3D(props: WaferMap3DProps) {
  const {
    diameter = 300,
    pitch = 6,
    dieSize = 5,
    rows = 60,
    cols = 60,
    useContinuousColorMap = true,
    data: inputData,
    palette = DEFAULT_PALETTE,
    onDieClick,
  } = props;

  const data = useMemo(() => inputData ?? generateDemo(rows, cols), [inputData, rows, cols]);
  const [selected, setSelected] = useState<DieDatum | null>(null);
  const [hovered, setHovered] = useState<DieDatum | null>(null);

  return (
    <div className="w-screen h-screen bg-white overflow-hidden">
      <Canvas shadows camera={{ position: [0, 0, Math.max(rows, cols) * 1.2], fov: 60 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[0, 0, 100]} intensity={0.8} />

        {/* wafer surface */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.11]} receiveShadow>
          <circleGeometry args={[diameter / 2, 128]} />
          <meshStandardMaterial metalness={0.5} roughness={0.6} color="#0b0f1a" />
        </mesh>

        <DieInstanced
          data={data}
          dieSize={dieSize}
          pitch={pitch}
          palette={palette}
          selectedId={selected?.id ?? null}
          useContinuousColorMap={useContinuousColorMap}
        />

        <InteractionLayer
          data={data}
          onClick={(d) => {
            setSelected(d);
            if (onDieClick) onDieClick(d);
          }}
          onHover={(d) => setHovered(d)}
        />

        <OrbitControls enablePan enableZoom enableRotate />

        {/* labels via HTML overlay */}
        {hovered && (
          <Html position={[hovered.x * pitch, hovered.y * pitch, dieSize * 0.4]} center>
            <div className="p-2 bg-white/90 rounded text-sm shadow">{`ID: ${hovered.id} \n status: ${hovered.status}`}</div>
          </Html>
        )}
      </Canvas>
    </div>
  );
}

// Demo viewer: can be used directly in an app
export function WaferMapViewer() {
  const [palette] = useState<Record<string, string>>(DEFAULT_PALETTE);
  return (
    <div className="w-screen h-screen">
      <WaferMap3D rows={60} cols={60} dieSize={4.0} pitch={5.0} diameter={300} palette={palette} />
    </div>
  );
}

