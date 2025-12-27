
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { Heart, Trophy, Diamond, Play, Users } from 'lucide-react';
import { useStore } from '../../store';
import { GameStatus, GEMINI_COLORS, PlayerState } from '../../types';
import { audio } from '../System/Audio';

const PlayerHUD: React.FC<{ data: PlayerState, index: number }> = ({ data, index }) => {
    const target = ['G', 'E', 'M', 'I', 'N', 'I'];
    const isP1 = index === 1;
    const themeColor = isP1 ? 'text-cyan-400' : 'text-pink-500';

    return (
        <div className={`flex flex-col ${isP1 ? 'items-start' : 'items-end'} w-1/3 p-4`}>
            <div className={`text-sm font-bold ${themeColor} mb-1 font-cyber`}>PLAYER {index} {data.isDead && '(DEAD)'}</div>
            <div className={`text-2xl md:text-4xl font-bold ${themeColor} drop-shadow-md font-cyber`}>
                {data.score.toLocaleString()}
            </div>
            
            <div className="flex space-x-1 mt-2">
                {[...Array(data.maxLives)].map((_, i) => (
                    <Heart 
                        key={i} 
                        className={`w-5 h-5 ${i < data.lives ? (isP1 ? 'text-cyan-500 fill-cyan-500' : 'text-pink-500 fill-pink-500') : 'text-gray-800'}`} 
                    />
                ))}
            </div>

            <div className="flex space-x-1 mt-3">
                {target.map((char, idx) => {
                    const isCollected = data.collectedLetters.includes(idx);
                    return (
                        <div 
                            key={idx}
                            style={{
                                borderColor: isCollected ? GEMINI_COLORS[idx] : '#1f2937',
                                backgroundColor: isCollected ? GEMINI_COLORS[idx] : 'rgba(0,0,0,0.5)',
                                color: isCollected ? 'black' : '#374151'
                            }}
                            className="w-6 h-8 flex items-center justify-center border text-xs font-black rounded transition-all"
                        >
                            {char}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export const HUD: React.FC = () => {
  const { p1, p2, status, level, restartGame, startGame } = useStore();

  if (status === GameStatus.MENU) {
      return (
          <div className="absolute inset-0 flex items-center justify-center z-[100] bg-black/80 p-4 pointer-events-auto">
              <div className="max-w-md w-full bg-gray-900 border border-cyan-500/30 rounded-3xl p-8 text-center shadow-2xl">
                <Users className="w-16 h-16 text-cyan-400 mx-auto mb-4" />
                <h1 className="text-4xl font-black text-white mb-2 font-cyber">GEMINI DUEL</h1>
                <p className="text-gray-400 mb-8">2-PLAYER COMPETITIVE RUNNER</p>
                
                <div className="grid grid-cols-2 gap-4 mb-8 text-left text-xs font-mono">
                    <div className="bg-cyan-900/20 p-3 rounded-lg border border-cyan-500/20">
                        <div className="text-cyan-400 font-bold mb-1">1P: WASD</div>
                        <div className="text-gray-500">W: JUMP</div>
                        <div className="text-gray-500">A/D: MOVE</div>
                        <div className="text-gray-500">S: ABILITY</div>
                    </div>
                    <div className="bg-pink-900/20 p-3 rounded-lg border border-pink-500/20">
                        <div className="text-pink-500 font-bold mb-1">2P: ARROWS</div>
                        <div className="text-gray-500">UP: JUMP</div>
                        <div className="text-gray-500">L/R: MOVE</div>
                        <div className="text-gray-500">ENT: ABILITY</div>
                    </div>
                </div>

                <button 
                  onClick={() => { audio.init(); startGame(); }}
                  className="w-full py-4 bg-gradient-to-r from-cyan-600 to-pink-600 text-white font-black text-xl rounded-xl hover:scale-105 transition-all"
                >
                    START DUEL
                </button>
              </div>
          </div>
      );
  }

  if (status === GameStatus.GAME_OVER || status === GameStatus.VICTORY) {
      const p1Winner = p1.score > p2.score;
      const isDraw = p1.score === p2.score;

      return (
          <div className="absolute inset-0 bg-black/95 z-[100] flex flex-col items-center justify-center p-4 pointer-events-auto">
                <h1 className="text-5xl font-black text-white mb-2 font-cyber">MISSION END</h1>
                <p className="text-cyan-400 mb-8 tracking-widest">FINAL RESULTS</p>
                
                <div className="flex w-full max-w-2xl justify-around mb-12">
                    <div className={`text-center p-6 rounded-2xl border ${p1Winner ? 'border-cyan-400 bg-cyan-400/10' : 'border-gray-800'}`}>
                        <div className="text-cyan-400 text-sm font-bold mb-2">PLAYER 1</div>
                        <div className="text-4xl font-black text-white mb-2">{p1.score.toLocaleString()}</div>
                        {p1Winner && <div className="text-xs bg-cyan-400 text-black font-bold py-1 rounded">WINNER</div>}
                    </div>
                    <div className={`text-center p-6 rounded-2xl border ${(!p1Winner && !isDraw) ? 'border-pink-500 bg-pink-500/10' : 'border-gray-800'}`}>
                        <div className="text-pink-500 text-sm font-bold mb-2">PLAYER 2</div>
                        <div className="text-4xl font-black text-white mb-2">{p2.score.toLocaleString()}</div>
                        {(!p1Winner && !isDraw) && <div className="text-xs bg-pink-500 text-black font-bold py-1 rounded">WINNER</div>}
                    </div>
                </div>

                <button 
                  onClick={() => { audio.init(); restartGame(); }}
                  className="px-12 py-4 bg-white text-black font-black text-xl rounded-full hover:scale-105 transition-all"
                >
                    REMATCH
                </button>
          </div>
      );
  }

  return (
    <div className="absolute inset-0 pointer-events-none flex justify-between items-start z-50">
        <PlayerHUD data={p1} index={1} />
        <div className="mt-6 bg-black/50 px-4 py-2 rounded-full border border-white/10 backdrop-blur-md">
            <span className="text-gray-400 font-mono">LEVEL {level}</span>
        </div>
        <PlayerHUD data={p2} index={2} />
    </div>
  );
};
