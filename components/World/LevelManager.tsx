
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text3D, Center } from '@react-three/drei';
import { v4 as uuidv4 } from 'uuid';
import { useStore } from '../../store';
import { GameObject, ObjectType, LANE_WIDTH, SPAWN_DISTANCE, REMOVE_DISTANCE, GameStatus, GEMINI_COLORS } from '../../types';
import { audio } from '../System/Audio';

const OBSTACLE_HEIGHT = 1.6;
const OBSTACLE_GEOMETRY = new THREE.ConeGeometry(0.9, OBSTACLE_HEIGHT, 6);
const GEM_GEOMETRY = new THREE.IcosahedronGeometry(0.3, 0);
const FONT_URL = "https://cdn.jsdelivr.net/npm/three/examples/fonts/helvetiker_bold.typeface.json";

export const LevelManager: React.FC = () => {
  const { 
    status, speed, collectGem, collectLetter, laneCount, openShop, level, p1, p2, setDistance
  } = useStore();
  
  const objectsRef = useRef<GameObject[]>([]);
  const [renderTrigger, setRenderTrigger] = useState(0);
  const distanceTraveled = useRef(0);
  const nextLetterDistance = useRef(100);

  useEffect(() => {
    if (status === GameStatus.MENU || status === GameStatus.GAME_OVER) {
        objectsRef.current = [];
        distanceTraveled.current = 0;
        nextLetterDistance.current = 100;
        setRenderTrigger(t => t + 1);
    }
  }, [status]);

  useFrame((state, delta) => {
    if (status !== GameStatus.PLAYING) return;

    const safeDelta = Math.min(delta, 0.05); 
    const dist = speed * safeDelta;
    distanceTraveled.current += dist;

    const currentObjects = objectsRef.current;
    const keptObjects: GameObject[] = [];
    let hasChanges = false;

    // Get both player positions
    const players: {pos: THREE.Vector3, index: 1 | 2, dead: boolean}[] = [
        { pos: new THREE.Vector3(), index: 1, dead: p1.isDead },
        { pos: new THREE.Vector3(), index: 2, dead: p2.isDead }
    ];

    players.forEach(p => {
        const obj = state.scene.getObjectByName(`Player-${p.index}`);
        if (obj) obj.getWorldPosition(p.pos);
    });

    for (const obj of currentObjects) {
        const prevZ = obj.position[2];
        obj.position[2] += dist;

        if (obj.active) {
            for (const p of players) {
                if (p.dead) continue;

                const zThreshold = 2.0;
                const inZZone = (prevZ < p.pos.z + zThreshold) && (obj.position[2] > p.pos.z - zThreshold);
                const dx = Math.abs(obj.position[0] - p.pos.x);

                if (inZZone && dx < 1.0) {
                    if (obj.type === ObjectType.OBSTACLE || obj.type === ObjectType.ALIEN || obj.type === ObjectType.MISSILE) {
                        if (p.pos.y < OBSTACLE_HEIGHT - 0.2) {
                            window.dispatchEvent(new CustomEvent('player-hit', { detail: { playerIndex: p.index } }));
                            obj.active = false;
                            hasChanges = true;
                        }
                    } else if (obj.type === ObjectType.GEM) {
                        collectGem(p.index, obj.points || 50);
                        audio.playGemCollect();
                        obj.active = false;
                        hasChanges = true;
                    } else if (obj.type === ObjectType.LETTER && obj.targetIndex !== undefined) {
                        collectLetter(p.index, obj.targetIndex);
                        audio.playLetterCollect();
                        obj.active = false;
                        hasChanges = true;
                    } else if (obj.type === ObjectType.SHOP_PORTAL) {
                        openShop();
                        obj.active = false;
                        hasChanges = true;
                    }
                }
            }
        }

        if (obj.position[2] < REMOVE_DISTANCE) keptObjects.push(obj);
        else hasChanges = true;
    }

    // Spawn logic
    let furthestZ = keptObjects.length > 0 ? Math.min(...keptObjects.map(o => o.position[2])) : -20;
    if (furthestZ > -SPAWN_DISTANCE) {
        const spawnZ = furthestZ - (15 + speed * 0.2);
        const lane = Math.floor(Math.random() * laneCount) - Math.floor(laneCount / 2);
        
        if (distanceTraveled.current > nextLetterDistance.current) {
            const target = ['G','E','M','I','N','I'];
            const idx = Math.floor(Math.random() * target.length);
            keptObjects.push({
                id: uuidv4(),
                type: ObjectType.LETTER,
                position: [lane * LANE_WIDTH, 1.0, spawnZ],
                active: true,
                color: GEMINI_COLORS[idx],
                value: target[idx],
                targetIndex: idx
            });
            nextLetterDistance.current += 150;
        } else {
            const isObstacle = Math.random() > 0.4;
            keptObjects.push({
                id: uuidv4(),
                type: isObstacle ? ObjectType.OBSTACLE : ObjectType.GEM,
                position: [lane * LANE_WIDTH, isObstacle ? OBSTACLE_HEIGHT/2 : 1.2, spawnZ],
                active: true,
                color: isObstacle ? '#ff0054' : '#00ffff',
                points: 50
            });
        }
        hasChanges = true;
    }

    if (hasChanges) {
        objectsRef.current = keptObjects;
        setRenderTrigger(t => t + 1);
    }
  });

  return (
    <group>
      {objectsRef.current.map(obj => obj.active && <GameEntity key={obj.id} data={obj} />)}
    </group>
  );
};

const GameEntity: React.FC<{ data: GameObject }> = React.memo(({ data }) => {
    const visualRef = useRef<THREE.Group>(null);
    useFrame((state, delta) => {
        if (visualRef.current && data.type !== ObjectType.OBSTACLE) {
            visualRef.current.rotation.y += delta * 2;
            visualRef.current.position.y = data.position[1] + Math.sin(state.clock.elapsedTime * 4) * 0.1;
        }
    });

    return (
        <group position={[data.position[0], 0, data.position[2]]}>
            <group ref={visualRef} position={[0, data.position[1], 0]}>
                {data.type === ObjectType.OBSTACLE && (
                    <mesh geometry={OBSTACLE_GEOMETRY}>
                        <meshStandardMaterial color="#330011" roughness={0.3} metalness={0.8} />
                    </mesh>
                )}
                {data.type === ObjectType.GEM && (
                    <mesh geometry={GEM_GEOMETRY}>
                        <meshStandardMaterial color={data.color} emissive={data.color} emissiveIntensity={2} />
                    </mesh>
                )}
                {data.type === ObjectType.LETTER && (
                    <Center scale={[1.2, 1.2, 1.2]}>
                        <Text3D font={FONT_URL} size={0.8} height={0.2}>
                            {data.value}
                            <meshStandardMaterial color={data.color} emissive={data.color} emissiveIntensity={1.5} />
                        </Text3D>
                    </Center>
                )}
            </group>
        </group>
    );
});
