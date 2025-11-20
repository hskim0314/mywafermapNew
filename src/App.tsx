import React, { useMemo, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useControls } from 'leva';

// 캔버스 텍스처 생성 함수 (4x4 그리드, 색상 props 사용)
// 캔버스 텍스처 생성 함수 (특정 좌표를 랜덤으로 설정)
const createCanvasTexture = (primaryColor: string, specialColor: string) => {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const size = 16;
  canvas.width = size+2;
  canvas.height = size+2;

  // 그리드 크기 설정
  const rows = 8;
  const cols = 8;
  const cellWidth = size / cols;
  const cellHeight = size / rows;

  // 랜덤으로 특정 좌표 선택
  const randomRow = Math.floor(Math.random() * rows);
  const randomCol = Math.floor(Math.random() * cols);

  // 배경색 설정
  context!.fillStyle = 'white';
  context!.fillRect(0, 0, size, size);

  // 그리드 그리기
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      // 랜덤으로 선택된 좌표의 사각형을 specialColor로 칠하기
      if (row === randomRow && col === randomCol) {
        context!.fillStyle = specialColor; // 특별한 사각형 색상
      } else {
        context!.fillStyle = primaryColor; // 나머지 사각형 색상
      }
      context!.fillRect(col * cellWidth, row * cellHeight, cellWidth, cellHeight);
    }
  }

  // 텍스처로 변환
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
};

const Box2: React.FC<{ position: [number, number, number]; primaryColor: string; specialColor: string; boxSize: number; height: number; }> = ({ position, primaryColor, specialColor, boxSize, height }) => {
  // 캔버스 텍스처를 메모이제이션하여 재사용
  const canvasTexture = useMemo(() => createCanvasTexture(primaryColor, specialColor), []);

  // 재질 배열 생성 (특정 면에 텍스처 적용)
  const materials = useMemo(() => [
    // new THREE.MeshStandardMaterial({ transparent: true, opacity: 0 }), // 앞면 (보이지 않음)
    // new THREE.MeshStandardMaterial({ transparent: true, opacity: 0 }), // 뒷면 (보이지 않음)
    // new THREE.MeshStandardMaterial({ transparent: true, opacity: 0 }), // 윗면 (보이지 않음)
    // new THREE.MeshStandardMaterial({ transparent: true, opacity: 0 }), // 아랫면 (보이지 않음)
    // new THREE.MeshStandardMaterial({ transparent: true, opacity: 0 }), // 왼쪽면 (보이지 않음)
    new THREE.MeshStandardMaterial({ color: 'black' }), // 앞면
    new THREE.MeshStandardMaterial({ color: 'black' }), // 뒷면
    new THREE.MeshStandardMaterial({ color: 'black' }), // 윗면
    new THREE.MeshStandardMaterial({ color: 'black' }), // 아랫면
    new THREE.MeshStandardMaterial({ map: canvasTexture }), // 오른쪽면 (텍스처 적용)
    new THREE.MeshStandardMaterial({ color: 'black' }), // 왼쪽면    
  ], [canvasTexture]);

  return (
    <mesh position={position} material={materials}>
      <boxGeometry args={[boxSize, boxSize, height]} />
    </mesh>
  );
};

const BoxInCircle: React.FC<{ radius: number; boxSize: number }> = ({ radius, boxSize }) => {
  const boxes: JSX.Element[] = [];

  // 원 내부에 사각형을 배치하며 높이와 색상을 랜덤으로 설정
  for (let x = -radius; x <= radius; x += boxSize) {
    for (let y = -radius; y <= radius; y += boxSize) {
      if (Math.sqrt(x * x + y * y) + boxSize / 2 <= radius) {
        const height = Math.random() * 10 + 1; // 높이 랜덤 설정 (1 ~ 6)
        boxes.push(
          // <mesh
          //   key={`${x}-${y}`}
          //   position={[x, y, height / 2]} // 높이의 절반 위치로 이동
          // >
          //   <boxGeometry args={[boxSize, boxSize, height]} />
          //   <meshStandardMaterial color={color} wireframe={false} />
          // </mesh>  
          
          <Box2
          position={[x, y + radius, height / 2]}       
          primaryColor='yellow'
          specialColor='blue'
          boxSize={boxSize}
          height={height}
          />
        );
      }
    }
  }

  return <>{boxes}</>;
};

const CameraHelper: React.FC = () => {
  const { camera, scene } = useThree();

  useEffect(() => {
    const helper = new THREE.CameraHelper(camera);
    scene.add(helper);
    return () => {
      scene.remove(helper);
    };
  }, [camera, scene]);

  return null;
};

const SceneFog: React.FC<{ color?: string; density?: number }> = ({ color = '#f4f4f4', density = 0.0008 }) => {
  const { scene } = useThree();

  useEffect(() => {
    const fog = new THREE.FogExp2(color, density);
    scene.fog = fog;
    return () => {
      scene.fog = null;
    };
  }, [scene, color, density]);

  return null;
};

const App: React.FC = () => {
  const showCameraHelper = false;
  const fogDensity = 0.0005; // 더 옅은 안개
  const { backgroundColor, radius, boxSize } = useControls('Scene Controls', {
    backgroundColor: {
      label: 'Background',
      value: '#ffffff',
    },
    radius: {
      label: 'Radius',
      value: 20,
      min: 5,
      max: 200,
      step: 1,
    },
    boxSize: {
      label: 'Box Size',
      value: 3,
      min: 1,
      max: 20,
      step: 0.5,
    },
  });

  const viewDistance = Math.max(radius * 3, 60);
  const minDistance = Math.max(radius * 1.2, 20);
  const maxDistance = Math.max(radius * 8, 200);

  return (
    <div style={{ width: '1900px', height: '900px', background: backgroundColor}}>      
    <Canvas camera={{ position: [viewDistance, viewDistance, viewDistance], fov: 40 }}>
      <ambientLight intensity={1} />
      {/* <pointLight position={[20, 20, 20]} /> */}
      <gridHelper args={[100, 25, 'white', '#555']} position={[0, 0, 0]} />
      <axesHelper args={[200]} />
      {fogDensity > 0 && <SceneFog density={fogDensity} color="#f9f9f9" />}
      {showCameraHelper && <CameraHelper />}
      <BoxInCircle radius={radius} boxSize={boxSize} />
      <OrbitControls />
    </Canvas>
    </div>
  );
}

export default App;
