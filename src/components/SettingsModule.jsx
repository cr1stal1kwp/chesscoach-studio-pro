import React, { useState, useRef } from 'react';
import {
  Cpu,
  Download,
  Upload,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Play,
  AlertTriangle,
  Database,
  Activity,
} from 'lucide-react';
import {
  ENGINE_DEPTH_PRESETS,
  findBestMove,
  formatEval,
  runAllSelfTests,
} from '../engine/chessEngine.js';

export default function SettingsModule({
  engineDepth = 'standard',
  onChangeEngineDepth,
  appState,
  onImportBackup,
  onResetProgress,
}) {
  const fileInputRef = useRef(null);

  // Состояние бэкапа и сброса
  const [backupMessage, setBackupMessage] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Мини-бенчмарк движка
  const [benchResult, setBenchResult] = useState(null);

  // Отчёт автотестов на 51 позицию
  const [testReport, setTestReport] = useState(null);
  const [testGroupFilter, setTestGroupFilter] = useState('all');

  const handleRunEngineBenchmark = () => {
    // Типовая острая позиция из Итальянской партии для проверки скорости и оценки
    const testFen =
      'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7';
    const t0 = performance.now();
    const res = findBestMove(testFen, engineDepth);
    const ms = Math.max(1, Math.round(performance.now() - t0));
    setBenchResult({
      depth: res.depth,
      nodes: res.nodes,
      bestSan: res.bestMove?.san || '—',
      evalStr: formatEval(res.scoreCp),
      ms,
    });
  };

  const handleExportBackup = () => {
    try {
      const payload = {
        app: 'ChessCoach Studio Pro',
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        data: appState,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `chesscoach-backup-${dateStamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupMessage({
        type: 'success',
        text: `Бэкап успешно сохранён (chesscoach-backup-${dateStamp}.json).`,
      });
    } catch (err) {
      setBackupMessage({
        type: 'error',
        text: `Ошибка экспорта бэкапа: ${err.message}`,
      });
    }
  };

  const handleImportFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const dataObj = parsed?.data || parsed;
        if (!dataObj || typeof dataObj !== 'object') {
          throw new Error('Некорректная структура JSON-файла');
        }
        const result = onImportBackup(dataObj);
        setBackupMessage({
          type: result.ok ? 'success' : 'error',
          text: result.message,
        });
      } catch (err) {
        setBackupMessage({
          type: 'error',
          text: `Не удалось прочитать JSON-бэкап: ${err.message}`,
        });
      } finally {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmReset = () => {
    onResetProgress();
    setConfirmReset(false);
    setBackupMessage({
      type: 'success',
      text: 'Весь локальный прогресс полностью сброшен до начального состояния.',
    });
  };

  const handleRunSelfTests = () => {
    const report = runAllSelfTests();
    setTestReport(report);
    setTestGroupFilter('all');
  };

  const filteredResults = testReport
    ? testReport.results.filter((item) => {
        if (testGroupFilter === 'all') return true;
        if (testGroupFilter === 'failed') return !item.passed;
        return item.group === testGroupFilter;
      })
    : [];

  return (
    <div className="space-y-6">
      {/* Верхняя сетка: Глубина движка + Бэкап и сброс */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Блок 1: Настройка встроенного фонового движка */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  Глубина встроенного движка
                </h2>
                <p className="text-xs text-slate-400">
                  Влияет на анализ партий и автономный спарринг
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {Object.values(ENGINE_DEPTH_PRESETS).map((preset) => {
              const active = engineDepth === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onChangeEngineDepth(preset.id);
                    setBenchResult(null);
                  }}
                  className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-emerald-500/70 bg-emerald-500/15 shadow-sm'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        {preset.label}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                        depth {preset.depth} + Q{preset.qDepth}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {preset.description}
                    </p>
                  </div>
                  <div
                    className={`mt-1 h-4 w-4 shrink-0 rounded-full border-2 ${
                      active
                        ? 'border-emerald-400 bg-emerald-400'
                        : 'border-slate-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <button
              type="button"
              onClick={handleRunEngineBenchmark}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
            >
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              Тест оценки движка
            </button>

            {benchResult ? (
              <div className="text-right font-mono text-[11px] text-slate-300">
                Ход: <strong className="text-emerald-300">{benchResult.bestSan}</strong> ({benchResult.evalStr}) •{' '}
                <span className="text-amber-300">{benchResult.nodes} узлов</span> •{' '}
                {benchResult.ms} мс
              </div>
            ) : (
              <span className="text-[11px] text-slate-500">
                Проверка альфа-бета поиска в браузере
              </span>
            )}
          </div>
        </div>

        {/* Блок 2: Экспорт / Импорт JSON-бэкапа и сброс прогресса */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Хранение прогресса и JSON-бэкап
              </h2>
              <p className="text-xs text-slate-400">
                Все данные хранятся локально в <code className="text-slate-300">localStorage</code> (без сервера)
              </p>
            </div>
          </div>

          {/* Сводка текущего прогресса */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-center">
              <p className="font-mono text-base font-extrabold text-emerald-400">
                {appState?.solvedTactics?.length || 0}/24
              </p>
              <p className="text-[10px] text-slate-400">Тактика</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-center">
              <p className="font-mono text-base font-extrabold text-amber-300">
                {appState?.masteredTraps?.length || 0}/6
              </p>
              <p className="text-[10px] text-slate-400">Анти-ловушки</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-center">
              <p className="font-mono text-base font-extrabold text-cyan-300">
                {appState?.woodpeckerHistory?.length || 0}
              </p>
              <p className="text-[10px] text-slate-400">Циклы Вудпекера</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-center">
              <p className="font-mono text-base font-extrabold text-white">
                {appState?.sprintBestScore || 0}
              </p>
              <p className="text-[10px] text-slate-400">Рекорд спринта</p>
            </div>
          </div>

          {/* Кнопки экспорта и импорта */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Download className="h-4 w-4" />
              Экспорт JSON-бэкапа
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-100 transition hover:border-amber-500/50 hover:text-amber-200"
            >
              <Upload className="h-4 w-4 text-amber-400" />
              Импорт JSON-бэкапа
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFileChange}
              className="hidden"
            />
          </div>

          {backupMessage && (
            <div
              className={`rounded-xl border p-3 text-xs ${
                backupMessage.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              {backupMessage.text}
            </div>
          )}

          {/* Полный сброс прогресса с подтверждением */}
          <div className="border-t border-slate-800 pt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-4 w-4" />
                Сбросить весь прогресс
              </button>
            ) : (
              <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 p-3.5 space-y-3">
                <div className="flex items-start gap-2 text-xs text-rose-100">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <p>
                    <strong>Подтвердите полный сброс:</strong> все решённые задачи, карточки FSRS, анти-ловушки, циклы Вудпекера и рекорды будут удалены. Рекомендуем сначала скачать JSON-бэкап.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-400"
                  >
                    Да, сбросить всё
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* БЛОК 3: АВТОТЕСТЫ ВСЕХ 51 ВСТРОЕННОЙ ПОЗИЦИИ (PASS / FAIL)          */}
      {/* =================================================================== */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Программный аудит всех 51 встроенной позиции
              </h2>
              <p className="text-xs text-slate-400">
                Проверка FEN, PGN, таймстемпов %clk, базы ECO и легальности всех ходов решений через <code className="text-emerald-300">chess.js</code>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunSelfTests}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
          >
            <Play className="h-4 w-4" />
            Запустить автотесты (51 позиция)
          </button>
        </div>

        {!testReport ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 p-8 text-center">
            <p className="text-xs text-slate-400">
              Нажмите <strong>«Запустить автотесты»</strong>, чтобы в реальном времени провалидировать 5 партий с %clk, 10 дебютов с ветками, 6 анти-ловушек, 6 карточек FSRS и 24 задачи тактики.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Главный статус Pass / Fail */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                testReport.failed === 0
                  ? 'border-emerald-500/50 bg-emerald-500/15'
                  : 'border-rose-500/50 bg-rose-500/15'
              }`}
            >
              <div className="flex items-center gap-3">
                {testReport.failed === 0 ? (
                  <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                ) : (
                  <XCircle className="h-7 w-7 text-rose-400" />
                )}
                <div>
                  <p className="text-sm font-extrabold text-white">
                    {testReport.failed === 0
                      ? `ALL PASSED: ${testReport.passed} из ${testReport.total} позиций валидны!`
                      : `ОБНАРУЖЕНЫ ОШИБКИ: ${testReport.failed} из ${testReport.total}`}
                  </p>
                  <p className="text-xs text-slate-300">
                    Время полного аудита: <span className="font-mono font-bold">{testReport.durationMs} мс</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs font-bold">
                <span className="rounded-lg bg-emerald-500/25 px-3 py-1 text-emerald-200">
                  PASS: {testReport.passed}
                </span>
                <span className="rounded-lg bg-rose-500/25 px-3 py-1 text-rose-200">
                  FAIL: {testReport.failed}
                </span>
              </div>
            </div>

            {/* Сводка по 5 группам */}
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-5">
              {Object.entries(testReport.summaryByGroup).map(([group, stats]) => (
                <button
                  key={group}
                  type="button"
                  onClick={() =>
                    setTestGroupFilter((prev) => (prev === group ? 'all' : group))
                  }
                  className={`rounded-xl border p-3 text-left transition ${
                    testGroupFilter === group
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <p className="text-[11px] font-semibold text-slate-300 truncate">
                    {group}
                  </p>
                  <p
                    className={`mt-1 font-mono text-sm font-extrabold ${
                      stats.failed === 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {stats.passed} / {stats.total} PASS
                  </p>
                </button>
              ))}
            </div>

            {/* Фильтр и подробная таблица всех 51 теста */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTestGroupFilter('all')}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    testGroupFilter === 'all'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  Все ({testReport.total})
                </button>
                <button
                  type="button"
                  onClick={() => setTestGroupFilter('failed')}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    testGroupFilter === 'failed'
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  Только Fail ({testReport.failed})
                </button>
              </div>
              <span className="text-[11px] text-slate-500">
                Показано проверок: {filteredResults.length}
              </span>
            </div>

            <div className="max-h-96 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-900 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">Статус</th>
                    <th className="px-3 py-2.5">Группа</th>
                    <th className="px-3 py-2.5">Позиция / Объект</th>
                    <th className="px-3 py-2.5">Результат проверки</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredResults.map((row) => (
                    <tr key={`${row.group}-${row.id}`} className="hover:bg-slate-900/60">
                      <td className="px-3 py-2">
                        {row.passed ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            PASS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                            <XCircle className="h-3 w-3" />
                            FAIL
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-slate-400 whitespace-nowrap">
                        {row.group}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-100">
                        {row.name}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-300">
                        {row.passed ? (
                          row.details
                        ) : (
                          <span className="text-rose-400">{row.error}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}