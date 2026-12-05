import React, { useState, useEffect, useCallback } from 'react';
import {
  LineChart,
  BookOpen,
  Brain,
  Crosshair,
  Settings,
  Cpu,
  Trophy,
  ShieldCheck,
} from 'lucide-react';
import AnalysisModule from './components/AnalysisModule.jsx';
import OpeningsModule from './components/OpeningsModule.jsx';
import FsrsModule from './components/FsrsModule.jsx';
import TacticsModule from './components/TacticsModule.jsx';
import SettingsModule from './components/SettingsModule.jsx';
import { INITIAL_FSRS_CARDS } from './data/tacticsAndFsrs.js';
import { ENGINE_DEPTH_PRESETS } from './engine/chessEngine.js';

const STORAGE_KEY = 'chesscoach_studio_pro_v1';

function createDefaultState() {
  return {
    engineDepth: 'standard',
    fsrsCards: INITIAL_FSRS_CARDS.map((card) => ({ ...card })),
    solvedTactics: [],
    tacticsRating: 1200,
    masteredTraps: [],
    woodpeckerHistory: [],
    sprintBestScore: 0,
    analyzedGamesCount: 0,
  };
}

/**
 * Аккуратно объединяет сохранённые карточки FSRS с эталонными позициями,
 * чтобы защититься от повреждённых или неполных бэкапов.
 */
function mergeFsrsCards(savedCards) {
  if (!Array.isArray(savedCards)) {
    return INITIAL_FSRS_CARDS.map((card) => ({ ...card }));
  }
  const byId = new Map();
  for (const item of savedCards) {
    if (item && typeof item.id === 'string') {
      byId.set(item.id, item);
    }
  }

  return INITIAL_FSRS_CARDS.map((baseCard) => {
    const saved = byId.get(baseCard.id);
    if (!saved) return { ...baseCard };
    return {
      ...baseCard,
      stability:
        typeof saved.stability === 'number' ? saved.stability : baseCard.stability,
      difficulty:
        typeof saved.difficulty === 'number'
          ? saved.difficulty
          : baseCard.difficulty,
      reps: typeof saved.reps === 'number' ? saved.reps : baseCard.reps,
      lapses: typeof saved.lapses === 'number' ? saved.lapses : baseCard.lapses,
      state: typeof saved.state === 'string' ? saved.state : baseCard.state,
      lastReview:
        typeof saved.lastReview === 'number' ? saved.lastReview : null,
      due: typeof saved.due === 'number' ? saved.due : 0,
      lastIntervalDays:
        typeof saved.lastIntervalDays === 'number'
          ? saved.lastIntervalDays
          : undefined,
    };
  });
}

function sanitizeState(raw) {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') return defaults;

  const validDepths = Object.keys(ENGINE_DEPTH_PRESETS);
  return {
    engineDepth: validDepths.includes(raw.engineDepth)
      ? raw.engineDepth
      : defaults.engineDepth,
    fsrsCards: mergeFsrsCards(raw.fsrsCards),
    solvedTactics: Array.isArray(raw.solvedTactics)
      ? [...new Set(raw.solvedTactics.filter((id) => typeof id === 'string'))]
      : [],
    tacticsRating:
      typeof raw.tacticsRating === 'number' && Number.isFinite(raw.tacticsRating)
        ? Math.max(400, Math.min(3000, Math.round(raw.tacticsRating)))
        : defaults.tacticsRating,
    masteredTraps: Array.isArray(raw.masteredTraps)
      ? [...new Set(raw.masteredTraps.filter((id) => typeof id === 'string'))]
      : [],
    woodpeckerHistory: Array.isArray(raw.woodpeckerHistory)
      ? raw.woodpeckerHistory.filter(
          (item) => item && typeof item.setSize === 'number'
        )
      : [],
    sprintBestScore:
      typeof raw.sprintBestScore === 'number' && raw.sprintBestScore >= 0
        ? Math.floor(raw.sprintBestScore)
        : 0,
    analyzedGamesCount:
      typeof raw.analyzedGamesCount === 'number' && raw.analyzedGamesCount >= 0
        ? Math.floor(raw.analyzedGamesCount)
        : 0,
  };
}

function loadInitialState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

const NAV_TABS = [
  {
    id: 'analysis',
    label: 'Анализ и ECO',
    shortLabel: 'Анализ',
    icon: LineChart,
  },
  {
    id: 'openings',
    label: 'Дебюты и Ловушки',
    shortLabel: 'Дебюты',
    icon: BookOpen,
  },
  {
    id: 'fsrs',
    label: 'Повторение FSRS',
    shortLabel: 'FSRS',
    icon: Brain,
  },
  {
    id: 'tactics',
    label: 'Тактика',
    shortLabel: 'Тактика',
    icon: Crosshair,
  },
  {
    id: 'settings',
    label: 'Настройки и тесты',
    shortLabel: 'Настройки',
    icon: Settings,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('analysis');
  const [appState, setAppState] = useState(loadInitialState);
  const [fsrsSessionKey, setFsrsSessionKey] = useState(0);

  // Автоматическое сохранение в localStorage при каждом изменении прогресса
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch {
      // Игнорируем переполнение квоты или приватный режим браузера
    }
  }, [appState]);

  const handleChangeEngineDepth = useCallback((depthId) => {
    setAppState((prev) => ({
      ...prev,
      engineDepth: depthId,
    }));
  }, []);

  const handleRecordAnalysis = useCallback(() => {
    setAppState((prev) => ({
      ...prev,
      analyzedGamesCount: prev.analyzedGamesCount + 1,
    }));
  }, []);

  const handleMasterTrap = useCallback((trapId) => {
    setAppState((prev) => {
      if (prev.masteredTraps.includes(trapId)) return prev;
      return {
        ...prev,
        masteredTraps: [...prev.masteredTraps, trapId],
      };
    });
  }, []);

  const handleUpdateFsrsCard = useCallback((updatedCard) => {
    setAppState((prev) => ({
      ...prev,
      fsrsCards: prev.fsrsCards.map((c) =>
        c.id === updatedCard.id ? updatedCard : c
      ),
    }));
  }, []);

  const handleSolveTactic = useCallback((puzzleId, solvedCleanly, ratingDelta) => {
    setAppState((prev) => {
      const alreadySolved = prev.solvedTactics.includes(puzzleId);
      const nextSolved = alreadySolved
        ? prev.solvedTactics
        : [...prev.solvedTactics, puzzleId];
      const delta = alreadySolved ? 0 : solvedCleanly ? ratingDelta : Math.min(4, ratingDelta);
      return {
        ...prev,
        solvedTactics: nextSolved,
        tacticsRating: Math.max(600, Math.min(2600, prev.tacticsRating + delta)),
      };
    });
  }, []);

  const handleCompleteWoodpecker = useCallback((cycleRecord) => {
    setAppState((prev) => ({
      ...prev,
      woodpeckerHistory: [...prev.woodpeckerHistory, cycleRecord],
    }));
  }, []);

  const handleFinishSprint = useCallback((score) => {
    setAppState((prev) => ({
      ...prev,
      sprintBestScore: Math.max(prev.sprintBestScore, score),
    }));
  }, []);

  const handleImportBackup = useCallback((parsedData) => {
    try {
      const clean = sanitizeState(parsedData);
      setAppState(clean);
      setFsrsSessionKey((k) => k + 1);
      return {
        ok: true,
        message: `Бэкап успешно восстановлен! Загружено решённых задач: ${clean.solvedTactics.length}, анти-ловушек: ${clean.masteredTraps.length}, циклов Вудпекера: ${clean.woodpeckerHistory.length}.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: `Ошибка восстановления бэкапа: ${err.message}`,
      };
    }
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = createDefaultState();
    setAppState(fresh);
    setFsrsSessionKey((k) => k + 1);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Игнорируем
    }
  }, []);

  const activePreset =
    ENGINE_DEPTH_PRESETS[appState.engineDepth] || ENGINE_DEPTH_PRESETS.standard;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Верхняя шапка приложения */}
      <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          {/* Бренд */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-xl font-bold text-emerald-400 shadow-lg shadow-emerald-500/10">
              ♞
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-white">
                  ChessCoach <span className="text-emerald-400">Studio Pro</span>
                </h1>
                <span className="hidden rounded-md border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300 sm:inline-block">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Анализ • ECO • Дебюты • FSRS • Тактика
              </p>
            </div>
          </div>

          {/* Живые бейджи прогресса */}
          <div className="hidden items-center gap-2 lg:flex">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-slate-400">Тактика:</span>
              <strong className="font-mono text-white">
                {appState.tacticsRating}
              </strong>
              <span className="text-slate-500">
                ({appState.solvedTactics.length}/24)
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-slate-400">Ловушки:</span>
              <strong className="font-mono text-emerald-300">
                {appState.masteredTraps.length}/6
              </strong>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-300 transition hover:border-emerald-500/40 hover:text-white"
              title="Изменить глубину движка в настройках"
            >
              <Cpu className="h-3.5 w-3.5 text-emerald-400" />
              <span>Движок:</span>
              <strong className="text-emerald-300">{activePreset.label}</strong>
            </button>
          </div>
        </div>

        {/* Панель навигации по 5 модулям */}
        <nav
          aria-label="Основные модули"
          className="border-t border-slate-800/70 bg-slate-900/50"
        >
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Основной контент активного модуля */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5">
        {activeTab === 'analysis' && (
          <AnalysisModule
            engineDepth={appState.engineDepth}
            onRecordAnalysis={handleRecordAnalysis}
          />
        )}

        {activeTab === 'openings' && (
          <OpeningsModule
            engineDepth={appState.engineDepth}
            masteredTraps={appState.masteredTraps}
            onMasterTrap={handleMasterTrap}
          />
        )}

        {activeTab === 'fsrs' && (
          <FsrsModule
            key={fsrsSessionKey}
            cards={appState.fsrsCards}
            onUpdateCard={handleUpdateFsrsCard}
          />
        )}

        {activeTab === 'tactics' && (
          <TacticsModule
            solvedTactics={appState.solvedTactics}
            tacticsRating={appState.tacticsRating}
            woodpeckerHistory={appState.woodpeckerHistory}
            sprintBestScore={appState.sprintBestScore}
            onSolveTactic={handleSolveTactic}
            onCompleteWoodpecker={handleCompleteWoodpecker}
            onFinishSprint={handleFinishSprint}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsModule
            engineDepth={appState.engineDepth}
            onChangeEngineDepth={handleChangeEngineDepth}
            appState={appState}
            onImportBackup={handleImportBackup}
            onResetProgress={handleResetProgress}
          />
        )}
      </main>

      {/* Футер */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-4 text-center text-[11px] text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4">
          <span>
            ChessCoach Studio Pro • 100% Client-Side (React + Vite + Tailwind + chess.js)
          </span>
          <span>
            63 дебюта ECO • 51 верифицированная позиция • Прогресс сохраняется локально
          </span>
        </div>
      </footer>
    </div>
  );
}