/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GameMode, GameState, TableConfig, TrickShot } from './types';
import { Navbar } from './components/Navbar';
import { Lobby } from './components/Lobby';
import { Pool3DCanvas } from './components/Pool3DCanvas';
import { TableCustomizer } from './components/TableCustomizer';
import { TrickShotSelector } from './components/TrickShotSelector';
import { GameOverModal } from './components/GameOverModal';
import { soundSystem } from './utils/audio';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('LOBBY');
  const [gameMode, setGameMode] = useState<GameMode>('AI');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState<boolean>(false);
  const [isTrickSelectorOpen, setIsTrickSelectorOpen] = useState<boolean>(false);
  const [selectedTrick, setSelectedTrick] = useState<TrickShot | null>(null);
  
  const [gameOverData, setGameOverData] = useState<{ title: string; message: string } | null>(null);

  const [tableConfig, setTableConfig] = useState<TableConfig>({
    felt: 'obsidian',
    trim: 'brass',
    cue: 'mahogany',
    atmosphere: 'HEAVY_RAIN',
  });

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundSystem.setEnabled(next);
  };

  const handleStartGame = (mode: GameMode) => {
    setGameMode(mode);
    if (mode === 'TRICKS') {
      setIsTrickSelectorOpen(true);
    } else {
      setSelectedTrick(null);
      setGameState('PLAYING');
    }
  };

  const handleSelectTrick = (trick: TrickShot) => {
    setSelectedTrick(trick);
    setGameState('PLAYING');
  };

  const handleGameOver = (title: string, message: string) => {
    setGameOverData({ title, message });
    setGameState('ROUND_OVER');
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans antialiased selection:bg-amber-400 selection:text-neutral-950">
      <Navbar
        onOpenCustomizer={() => setIsCustomizerOpen(true)}
        onOpenStats={() => {}}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onReturnToLobby={() => setGameState('LOBBY')}
        activeView={gameState}
      />

      {gameState === 'LOBBY' && (
        <Lobby
          onStartGame={handleStartGame}
          config={tableConfig}
          onUpdateConfig={(cfg) => setTableConfig(prev => ({ ...prev, ...cfg }))}
          onOpenCustomizer={() => setIsCustomizerOpen(true)}
        />
      )}

      {gameState === 'PLAYING' && (
        <Pool3DCanvas
          mode={gameMode}
          config={tableConfig}
          onReturnToLobby={() => setGameState('LOBBY')}
          onGameOver={handleGameOver}
          selectedTrick={selectedTrick}
        />
      )}

      {isCustomizerOpen && (
        <TableCustomizer
          config={tableConfig}
          onUpdateConfig={(cfg) => setTableConfig(prev => ({ ...prev, ...cfg }))}
          onClose={() => setIsCustomizerOpen(false)}
        />
      )}

      {isTrickSelectorOpen && (
        <TrickShotSelector
          onSelectTrick={handleSelectTrick}
          onClose={() => setIsTrickSelectorOpen(false)}
        />
      )}

      {gameState === 'ROUND_OVER' && gameOverData && (
        <GameOverModal
          title={gameOverData.title}
          message={gameOverData.message}
          onRestart={() => {
            setGameState('PLAYING');
            setGameOverData(null);
          }}
          onLobby={() => {
            setGameState('LOBBY');
            setGameOverData(null);
          }}
        />
      )}
    </div>
  );
}
