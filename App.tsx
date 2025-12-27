
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Environment } from './components/World/Environment';
import { Player } from './components/World/Player';
import { LevelManager } from './components/World/LevelManager';
import { Effects } from './components/World/Effects';
import { HUD } from './components/UI/HUD';
import { useStore } from './store';

const CameraController = () => {
  const { camera } = useThree();
  const { laneCount } = useStore();
  
  useFrame((state, delta) => {
    // 2인용이므로 더 넓은 시야를 확보하기 위해 카메라를 뒤로 뺌
    const extraLanes = Math.max(0, laneCount - 3);
    const targetY = 7.0 + (extraLanes * 0.5);
    const targetZ = 12.0 + (extraLanes * 0.8);

    const targetPos = new THREE.Vector3(0, targetY, targetZ);
    camera.position.lerp(targetPos, delta * 2.0);
    camera.lookAt(0, 0, -20); 
  });
  
  return null;
};

function Scene() {
  return (
    <>
        <Environment />
        <group>
            <Player playerIndex={1} />
            <Player playerIndex={2} />
            <LevelManager />
        </group>
        <Effects />
    </>
  );
}

function App() {
  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none">
      <HUD />
      <Canvas
        shadows
        dpr={[1, 1.5]} 
        gl={{ antialias: false, stencil: false, depth: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 8, 15], fov: 60 }}
      >
        <CameraController />
        <Suspense fallback={null}>
            <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default App;
