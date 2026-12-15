import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sliders, 
  Layers, 
  Volume2, 
  Bot, 
  ShieldCheck, 
  Check, 
  Eye, 
  Zap, 
  Activity,
  RotateCcw,
  Sparkles,
  Lock
} from 'lucide-react';
import { GainzAlgoSettings } from '../types';

interface GainzAlgoSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GainzAlgoSettings;
  onSaveSettings: (updated: Partial<GainzAlgoSettings>) => void;
}

const DEFAULT_RECOMMENDED_SETTINGS: GainzAlgoSettings = {
  sensitivity: 'day',
  showSignals: true,
  showCloud: true,
  showOrderBlocks: true,
  showTargets: true,
  showVolumeDelta: true,
  soundAlerts: true,
  autoTraderEnabled: false,
  autoStartOnFundsDetected: true,
  minConfidence: 85,
  maxRiskPerTrade: 2,
  defaultLeverage: 10,
  maxConcurrentTradesPerAsset: 3,
  autoDcaEnabled: true,
  dcaGridStepPercent: 1.5,
  basketTakeProfitPercent: 3.0,
  basketStopLossPercent: 2.0,
  aiGuardianEnabled: true,
  aiGuardianMode: 'smart_trailing',
  aiMicroLossShield: true,
  aiBreakevenThreshold: 0.8,
  aiMaxGivebackPercent: 25,
};

export const GainzAlgoSettingsModal: React.FC<GainzAlgoSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
}) => {
  // Local independent form buffer so typing/sliders never get interrupted by background sync
  const [formState, setFormState] = useState<GainzAlgoSettings>(settings);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle');

  // Initialize form state ONLY when opening the modal
  useEffect(() => {
    if (isOpen) {
      setFormState({
        ...DEFAULT_RECOMMENDED_SETTINGS,
        ...settings,
      });
      setSaveStatus('idle');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const updateField = (patch: Partial<GainzAlgoSettings>) => {
    let nextState = formState;
    setFormState((prev) => {
      nextState = { ...prev, ...patch };
      return nextState;
    });
    // Also notify parent and persist to server immediately
    onSaveSettings(nextState);
    setSaveStatus('saved');
    setTimeout(() => {
      setSaveStatus('idle');
    }, 2500);
  };

  const handleSaveAndClose = () => {
    onSaveSettings(formState);
    setSaveStatus('saved');
    setTimeout(() => {
      onClose();
    }, 400);
  };

  const handleResetDefaults = () => {
    setFormState(DEFAULT_RECOMMENDED_SETTINGS);
    onSaveSettings(DEFAULT_RECOMMENDED_SETTINGS);
    setSaveStatus('saved');
    setTimeout(() => {
      setSaveStatus('idle');
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md select-none animate-fadeIn">
      <div className="bg-[#0f141c] border border-slate-800 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="bg-[#090d14] px-5 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#00e676]/10 text-[#00e676] border border-[#00e676]/30">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm sm:text-base text-white font-['JetBrains_Mono']">
                  PARÁMETROS GAINZALGO V2 ALPHA
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  PERSISTENTE
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Calibración del motor algorítmico, bot 24/7 y visualización institucional
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Protection Banner */}
        <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900/60 to-emerald-950/40 border-b border-emerald-500/20 px-4 py-2 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-emerald-300">
            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-[11px]">
              Tus ajustes se guardan permanentemente en el servidor y no se restablecen automáticamente.
            </span>
          </div>
          {saveStatus === 'saved' && (
            <span className="text-[10px] font-mono font-bold text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30 animate-pulse">
              <Check className="w-3 h-3" /> Guardado
            </span>
          )}
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1 custom-scrollbar">
          {/* Sensitivity Mode */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-2">
              Modo de Sensibilidad Algorítmica
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'scalping', name: 'Scalping', desc: 'Rápido (1m - 5m)' },
                { id: 'day', name: 'Day Trading', desc: 'Equilibrado (15m - 1h)' },
                { id: 'swing', name: 'Swing', desc: 'Tendencias (4h - 1D)' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => updateField({ sensitivity: item.id as any })}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    formState.sensitivity === item.id
                      ? 'bg-[#00e676]/15 border-[#00e676] text-white shadow-sm'
                      : 'bg-[#090d14] border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold text-xs">{item.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Visual Overlays Toggles */}
          <div className="bg-[#090d14] p-3 rounded-xl border border-slate-800 space-y-2.5">
            <div className="font-bold text-slate-300 text-xs flex items-center gap-1.5 mb-1">
              <Eye className="w-3.5 h-3.5 text-slate-400" />
              <span>Capas Visuales en Gráfico</span>
            </div>

            {[
              {
                key: 'showSignals',
                label: 'Señales GainzAlgo V2 (Strong Buy/Sell)',
                val: formState.showSignals,
              },
              {
                key: 'showTargets',
                label: 'Niveles Dinámicos TP1, TP2, TP3 y Stop Loss',
                val: formState.showTargets,
              },
              {
                key: 'showCloud',
                label: 'Nube de Tendencia / Ribbon (EMA 9/21/50)',
                val: formState.showCloud,
              },
              {
                key: 'showOrderBlocks',
                label: 'Zonas Institucionales (Order Blocks SMC)',
                val: formState.showOrderBlocks,
              },
              {
                key: 'soundAlerts',
                label: 'Alertas Sonoras en Nuevas Señales V2',
                val: formState.soundAlerts,
              },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex items-center justify-between p-1.5 hover:bg-slate-800/40 rounded-lg cursor-pointer transition"
              >
                <span className="text-slate-300">{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(toggle.val)}
                  onChange={(e) =>
                    updateField({ [toggle.key]: e.target.checked } as any)
                  }
                  className="w-4 h-4 accent-[#00e676] rounded cursor-pointer"
                />
              </label>
            ))}
          </div>

          {/* AI Guardian V2 Alpha Engine Configuration */}
          <div className="bg-[#090d14] p-3.5 rounded-xl border border-emerald-500/30 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="font-bold text-white text-xs flex items-center gap-2">
                <div className="p-1 rounded-md bg-emerald-500/20 text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span>AI Guardian Engine V2</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono font-black">
                      ALPHA+
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-normal">
                    Auto-cierre inteligente anti-pérdida y cerrojo de ganancias
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={formState.aiGuardianEnabled ?? true}
                onChange={(e) =>
                  updateField({ aiGuardianEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
              />
            </div>

            {/* Mode Selector */}
            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1.5">
                Modo de Protección AI Guardian
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  {
                    id: 'smart_trailing',
                    name: 'Smart Trailing',
                    desc: 'Asegura ganancia si retrocede',
                  },
                  {
                    id: 'ultra_defensive',
                    name: 'Ultra-Defensivo',
                    desc: 'Mínima pérdida estricta',
                  },
                  {
                    id: 'swing',
                    name: 'Swing Trend',
                    desc: 'Mayor margen a la tendencia',
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      updateField({ aiGuardianMode: item.id as any })
                    }
                    className={`p-2 rounded-xl border text-left transition ${
                      (formState.aiGuardianMode || 'smart_trailing') === item.id
                        ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-sm'
                        : 'bg-[#0e131b] border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-[11px] leading-tight text-white">{item.name}</div>
                    <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Breakeven Threshold */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                <span>Auto-Breakeven (Riesgo Cero al ganar):</span>
                <span className="font-mono font-bold text-emerald-400">
                  +{formState.aiBreakevenThreshold ?? 0.8}%
                </span>
              </div>
              <input
                type="range"
                min="0.3"
                max="3.0"
                step="0.1"
                value={formState.aiBreakevenThreshold ?? 0.8}
                onChange={(e) =>
                  updateField({ aiBreakevenThreshold: parseFloat(e.target.value) })
                }
                className="w-full accent-emerald-500"
              />
            </div>

            {/* Max Giveback */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                <span>Retroceso Máximo de Ganancia Permitido:</span>
                <span className="font-mono font-bold text-amber-400">
                  {formState.aiMaxGivebackPercent ?? 25}%
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="50"
                step="5"
                value={formState.aiMaxGivebackPercent ?? 25}
                onChange={(e) =>
                  updateField({ aiMaxGivebackPercent: parseInt(e.target.value) })
                }
                className="w-full accent-amber-500"
              />
            </div>

            {/* Micro Loss Shield Toggle */}
            <label className="flex items-center justify-between p-1.5 hover:bg-slate-800/40 rounded-lg cursor-pointer transition">
              <div>
                <span className="text-slate-200 font-semibold text-[11px]">
                  Escudo Anti-Pérdida por Señal Contraria
                </span>
                <p className="text-[10px] text-slate-400">
                  Cierra de inmediato con pérdida mínima si el mercado gira en contra
                </p>
              </div>
              <input
                type="checkbox"
                checked={formState.aiMicroLossShield ?? true}
                onChange={(e) =>
                  updateField({ aiMicroLossShield: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0 ml-2"
              />
            </label>
          </div>

          {/* Multi-Buy & DCA Basket Configuration */}
          <div className="bg-[#090d14] p-3 rounded-xl border border-indigo-500/30 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="font-bold text-white text-xs flex items-center gap-1.5">
                <div className="p-1 rounded bg-indigo-500/20 text-indigo-400">
                  <Activity className="w-3.5 h-3.5" />
                </div>
                <span>Múltiples Compras & DCA Grid Avanzado</span>
              </div>
              <input
                type="checkbox"
                checked={formState.autoDcaEnabled ?? true}
                onChange={(e) =>
                  updateField({ autoDcaEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-indigo-500 rounded cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">
                  Máx. Órdenes Simultáneas:
                </label>
                <select
                  value={formState.maxConcurrentTradesPerAsset ?? 3}
                  onChange={(e) =>
                    updateField({ maxConcurrentTradesPerAsset: parseInt(e.target.value) })
                  }
                  className="w-full bg-[#070a0f] border border-slate-700 rounded-lg p-1.5 text-white font-mono text-xs"
                >
                  <option value={1}>1 (Única)</option>
                  <option value={3}>3 (DCA Estándar)</option>
                  <option value={5}>5 (Multi-Basket)</option>
                  <option value={10}>10 (Grid Masivo)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">
                  Distancia Grid DCA (%):
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="5.0"
                  value={formState.dcaGridStepPercent ?? 1.5}
                  onChange={(e) =>
                    updateField({ dcaGridStepPercent: parseFloat(e.target.value) || 1.5 })
                  }
                  className="w-full bg-[#070a0f] border border-slate-700 rounded-lg p-1.5 text-white font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">
                  Basket Take Profit (%):
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="20"
                  value={formState.basketTakeProfitPercent ?? 3.0}
                  onChange={(e) =>
                    updateField({ basketTakeProfitPercent: parseFloat(e.target.value) || 3.0 })
                  }
                  className="w-full bg-[#070a0f] border border-slate-700 rounded-lg p-1.5 text-white font-mono text-xs"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">
                  Basket Stop Loss (%):
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="10"
                  value={formState.basketStopLossPercent ?? 2.0}
                  onChange={(e) =>
                    updateField({ basketStopLossPercent: parseFloat(e.target.value) || 2.0 })
                  }
                  className="w-full bg-[#070a0f] border border-slate-700 rounded-lg p-1.5 text-white font-mono text-xs"
                />
              </div>
            </div>
          </div>

          {/* Auto-Trader Bot Settings */}
          <div className="bg-[#090d14] p-3 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-300 text-xs flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-[#00e676]" />
                <span>Auto-Trader GainzAlgo Bot</span>
              </div>
              <input
                type="checkbox"
                checked={formState.autoTraderEnabled}
                onChange={(e) =>
                  updateField({ autoTraderEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#00e676] rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5">
              <div>
                <div className="font-bold text-slate-300 text-xs flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Auto-Operar al Detectar Dinero / Saldo</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Al detectar fondos reales, depósitos por token o Binance, el bot se activa de inmediato y comienza a operar.
                </p>
              </div>
              <input
                type="checkbox"
                checked={formState.autoStartOnFundsDetected ?? true}
                onChange={(e) =>
                  updateField({ autoStartOnFundsDetected: e.target.checked })
                }
                className="w-4 h-4 accent-amber-400 rounded cursor-pointer shrink-0 ml-3"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                <span>Filtro Mínimo de Confianza:</span>
                <span className="font-mono font-bold text-white">{formState.minConfidence}%</span>
              </div>
              <input
                type="range"
                min="70"
                max="95"
                value={formState.minConfidence}
                onChange={(e) =>
                  updateField({ minConfidence: parseInt(e.target.value) })
                }
                className="w-full accent-[#00e676]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                <span>Riesgo Máximo por Operación:</span>
                <span className="font-mono font-bold text-white">{formState.maxRiskPerTrade}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="5"
                step="0.5"
                value={formState.maxRiskPerTrade}
                onChange={(e) =>
                  updateField({ maxRiskPerTrade: parseFloat(e.target.value) })
                }
                className="w-full accent-[#00e676]"
              />
            </div>
          </div>
        </div>

        {/* Footer with Reset and Save actions */}
        <div className="bg-[#090d14] px-5 py-3 border-t border-slate-800 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Restablecer todos los parámetros a los valores óptimos recomendados"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Valores Recomendados</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAndClose}
            className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-black bg-[#00e676] hover:bg-[#00c853] transition shadow-md shadow-[#00e676]/20 font-['JetBrains_Mono']"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>Guardar y Aplicar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
