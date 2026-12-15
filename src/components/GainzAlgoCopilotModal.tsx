import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  Zap, 
  ShieldCheck, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle, 
  RefreshCw, 
  Layers, 
  BarChart 
} from 'lucide-react';
import { GainzSignal, MarketAsset, Timeframe } from '../types';
import { apiFetch } from '../utils/apiClient';

interface GainzAlgoCopilotModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: MarketAsset;
  timeframe: Timeframe;
  gainzSignal: GainzSignal | null;
  onExecuteSignal: (signal: GainzSignal) => void;
}

export const GainzAlgoCopilotModal: React.FC<GainzAlgoCopilotModalProps> = ({
  isOpen,
  onClose,
  asset,
  timeframe,
  gainzSignal,
  onExecuteSignal,
}) => {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<{
    executiveSummary: string;
    marketStructure: string;
    riskManagementPlan: string;
    confluenceScore: number;
    actionRecommendation: string;
    keySupport: number;
    keyResistance: number;
  } | null>(null);

  const fetchAnalysis = async () => {
    if (!gainzSignal) return;
    setLoading(true);

    try {
      const res = await apiFetch('/api/market-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: asset.symbol,
          timeframe,
          currentPrice: asset.currentPrice,
          signalType: gainzSignal.type,
          confidence: gainzSignal.confidence,
          tp1: gainzSignal.tp1,
          tp2: gainzSignal.tp2,
          tp3: gainzSignal.tp3,
          sl: gainzSignal.sl,
          rsi: gainzSignal.indicators.rsi,
          indicators: {
            trend: gainzSignal.indicators.trendCloud,
            squeezeStatus: gainzSignal.indicators.squeezeStatus,
          },
        }),
      });

      const data = await res.json();
      setAnalysis(data);
    } catch (err) {
      // Fallback already implemented in server
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && !analysis && gainzSignal) {
      fetchAnalysis();
    }
  }, [isOpen, gainzSignal]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm select-none">
      <div className="bg-[#0f141c] border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl animate-fadeIn">
        {/* Header */}
        <div className="bg-[#090d14] px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white font-['JetBrains_Mono']">
                GAINZALGO AI COPILOT
              </h3>
              <p className="text-xs text-slate-400">
                Análisis cuantitativo institucional y plan de acción para {asset.symbol} ({timeframe})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="py-12 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-violet-400 animate-spin mx-auto" />
              <p className="text-xs font-mono text-slate-300">
                Analizando confluencias de GainzAlgo V2 Alpha, Order Blocks y Liquidez...
              </p>
            </div>
          ) : analysis ? (
            <>
              {/* Confluence Rating Banner */}
              <div className="bg-gradient-to-r from-violet-950/40 via-indigo-950/40 to-slate-900 border border-violet-500/30 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase font-bold text-violet-300">
                    Confluencia Algorítmica V2
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {analysis.actionRecommendation}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black font-mono text-[#00e676]">
                    {analysis.confluenceScore}/10
                  </span>
                  <div className="text-[10px] text-slate-400">Puntaje Institucional</div>
                </div>
              </div>

              {/* Executive Summary */}
              <div className="bg-[#090d14] p-3.5 rounded-xl border border-slate-800 space-y-1">
                <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#00e676]" />
                  <span>Resumen del Setup GainzAlgo</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {analysis.executiveSummary}
                </p>
              </div>

              {/* Market Structure */}
              <div className="bg-[#090d14] p-3.5 rounded-xl border border-slate-800 space-y-1">
                <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>Estructura de Mercado (SMC)</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {analysis.marketStructure}
                </p>
              </div>

              {/* Risk Management Plan */}
              <div className="bg-[#090d14] p-3.5 rounded-xl border border-slate-800 space-y-1">
                <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>Plan de Gestión de Riesgo Sugerido</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {analysis.riskManagementPlan}
                </p>
              </div>

              {/* Key Support and Resistance */}
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="bg-[#090d14] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] uppercase block">Soporte Clave (SL)</span>
                  <strong className="text-rose-400 text-sm">${analysis.keySupport.toFixed(asset.decimals)}</strong>
                </div>
                <div className="bg-[#090d14] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] uppercase block">Resistencia Objetivo (TP)</span>
                  <strong className="text-emerald-400 text-sm">${analysis.keyResistance.toFixed(asset.decimals)}</strong>
                </div>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-slate-500 text-xs">
              No hay análisis disponible.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#090d14] px-5 py-3 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={fetchAnalysis}
            disabled={loading}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 font-bold transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar Análisis</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition"
            >
              Cerrar
            </button>

            {gainzSignal && (
              <button
                onClick={() => {
                  onExecuteSignal(gainzSignal);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#00e676] hover:bg-[#00c853] transition shadow-md shadow-[#00e676]/20 flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Ejecutar Señal V2</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
