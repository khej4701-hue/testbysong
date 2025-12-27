
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { create } from 'zustand';
import { GameStatus, RUN_SPEED_BASE, PlayerState } from './types';

const INITIAL_PLAYER_STATE: PlayerState = {
  score: 0,
  lives: 3,
  maxLives: 3,
  collectedLetters: [],
  gemsCollected: 0,
  hasDoubleJump: false,
  hasImmortality: false,
  isImmortalityActive: false,
  isDead: false
};

interface GameState {
  status: GameStatus;
  p1: PlayerState;
  p2: PlayerState;
  speed: number;
  level: number;
  laneCount: number;
  distance: number;
  
  startGame: () => void;
  restartGame: () => void;
  takeDamage: (playerIndex: 1 | 2) => void;
  collectGem: (playerIndex: 1 | 2, value: number) => void;
  collectLetter: (playerIndex: 1 | 2, index: number) => void;
  advanceLevel: () => void;
  openShop: () => void;
  closeShop: () => void;
  activateImmortality: (playerIndex: 1 | 2) => void;
  setDistance: (dist: number) => void;
  buyItem: (playerIndex: 1 | 2, type: 'DOUBLE_JUMP' | 'MAX_LIFE' | 'HEAL' | 'IMMORTAL', cost: number) => boolean;
}

const GEMINI_TARGET = ['G', 'E', 'M', 'I', 'N', 'I'];
const MAX_LEVEL = 3;

export const useStore = create<GameState>((set, get) => ({
  status: GameStatus.MENU,
  p1: { ...INITIAL_PLAYER_STATE },
  p2: { ...INITIAL_PLAYER_STATE },
  speed: 0,
  level: 1,
  laneCount: 5, // Increased for 2 players
  distance: 0,

  startGame: () => set({ 
    status: GameStatus.PLAYING,
    p1: { ...INITIAL_PLAYER_STATE },
    p2: { ...INITIAL_PLAYER_STATE },
    speed: RUN_SPEED_BASE,
    level: 1,
    laneCount: 5,
    distance: 0
  }),

  restartGame: () => set({ 
    status: GameStatus.PLAYING,
    p1: { ...INITIAL_PLAYER_STATE },
    p2: { ...INITIAL_PLAYER_STATE },
    speed: RUN_SPEED_BASE,
    level: 1,
    laneCount: 5,
    distance: 0
  }),

  takeDamage: (playerIndex) => {
    const key = playerIndex === 1 ? 'p1' : 'p2';
    const player = get()[key];
    if (player.isImmortalityActive || player.isDead) return;

    if (player.lives > 1) {
      set({ [key]: { ...player, lives: player.lives - 1 } });
    } else {
      set({ [key]: { ...player, lives: 0, isDead: true } });
      
      // Check if both are dead
      const otherKey = playerIndex === 1 ? 'p2' : 'p1';
      if (get()[otherKey].isDead) {
        set({ status: GameStatus.GAME_OVER, speed: 0 });
      }
    }
  },

  collectGem: (playerIndex, value) => {
    const key = playerIndex === 1 ? 'p1' : 'p2';
    const player = get()[key];
    set({ [key]: { ...player, score: player.score + value, gemsCollected: player.gemsCollected + 1 } });
  },

  collectLetter: (playerIndex, index) => {
    const key = playerIndex === 1 ? 'p1' : 'p2';
    const player = get()[key];
    const { speed, level } = get();

    if (!player.collectedLetters.includes(index)) {
      const newLetters = [...player.collectedLetters, index];
      const nextSpeed = speed + (RUN_SPEED_BASE * 0.05); // Smaller individual increase for balance

      set({ 
        [key]: { ...player, collectedLetters: newLetters },
        speed: nextSpeed
      });

      if (newLetters.length === GEMINI_TARGET.length) {
        if (level < MAX_LEVEL) {
          get().advanceLevel();
        } else {
          set({ status: GameStatus.VICTORY });
        }
      }
    }
  },

  advanceLevel: () => {
    const { level, laneCount, speed } = get();
    set({
      level: level + 1,
      laneCount: Math.min(laneCount + 2, 9),
      speed: speed + (RUN_SPEED_BASE * 0.3),
      // Keep playing, letters reset for both
      p1: { ...get().p1, collectedLetters: [] },
      p2: { ...get().p2, collectedLetters: [] }
    });
  },

  activateImmortality: (playerIndex) => {
    const key = playerIndex === 1 ? 'p1' : 'p2';
    const player = get()[key];
    if (player.hasImmortality && !player.isImmortalityActive) {
      set({ [key]: { ...player, isImmortalityActive: true } });
      setTimeout(() => {
        const currentPlayer = get()[key];
        set({ [key]: { ...currentPlayer, isImmortalityActive: false } });
      }, 5000);
    }
  },

  buyItem: (playerIndex, type, cost) => {
    const key = playerIndex === 1 ? 'p1' : 'p2';
    const player = get()[key];
    if (player.score >= cost) {
      let update: Partial<PlayerState> = { score: player.score - cost };
      switch (type) {
        case 'DOUBLE_JUMP': update.hasDoubleJump = true; break;
        case 'MAX_LIFE': update.maxLives = player.maxLives + 1; update.lives = player.lives + 1; break;
        case 'HEAL': update.lives = Math.min(player.lives + 1, player.maxLives); break;
        case 'IMMORTAL': update.hasImmortality = true; break;
      }
      set({ [key]: { ...player, ...update } });
      return true;
    }
    return false;
  },

  openShop: () => set({ status: GameStatus.SHOP }),
  closeShop: () => set({ status: GameStatus.PLAYING }),
  setDistance: (dist) => set({ distance: dist })
}));
