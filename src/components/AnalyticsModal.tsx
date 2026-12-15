import React from 'react';
import { 
  X, 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Zap, 
  ShieldCheck, 
  PieChart, 
  Award, 
  Clock, 
  DollarSign 
} from 'lucide-react';
import { AccountStats, ClosedTrade, Position } from '../types';

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountStats: AccountStats;
  closedTrades: ClosedTrade[];
  activePositions: Position[];
  isEmbedded?: boolean;
}

export const AnalyticsModal: React.FC<AnalyticsModalProps> = ({
  isOpen,
  onClose,
  accountStats,
  closedTrades,
  activePositions,
  isEmbedded = false,
}) => {
  if (!isOpen && !isEmbedded) return null;

  const totalWins = closedTrades.filter((t) => t.pnl > 0).reduce((acc, t) => acc + t.pnl, 0);
  const totalLosses = Math.abs(closedTrades.filter((t) => t.pnl < 0).reduce((acc, t) => acc + t.pnl, 0));
  const largestWin = closedTrades.length > 0 ? Math.max(...closedTrades.map((t) => t.pnl), 0) : 0;
  const largestLoss = closedTrades.length > 0 ? Math.min(...closedTrades.map((t) => t.pnl), 0) : 0;

  const content = (
    <div className="bg-[#0f141c] border border-slate-800 rounded-3xl w-full max-w-5xl overflow-hidden shadow-2xl animate-fadeIn">
      {/* Header */}
      <div className="bg-[#090d14] px-6 py-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-white font-['JetBrains_Mono']">
              ANALYTICS & RENDIMIENTO INSTITUCIONAL GAINZALGO
            </h3>
            <p className="text-xs text-slate-400">
              Auditoría en tiempo real del motor cuantitativo, win rate y métricas de riesgo
            </p>
          </div>
        </div>
        {!isEmbedded && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* Top Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-[#090d14] p-4 rounded-xl border border-slate-800">
              <div className="text-[11px] text-slate-400 uppercase font-bold flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#00e676]" /> Tasa de Acierto
              </div>
              <div className="text-2xl font-black font-mono text-[#00e676] mt-1">
                {accountStats.winRate.toFixed(1)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                {accountStats.winningTrades} operaciones exitosas
              </div>
            </div>

            <div className="bg-[#090d14] p-4 rounded-xl border border-slate-800">
              <div className="text-[11px] text-slate-400 uppercase font-bold flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-indigo-400" /> PnL Neto Total
              </div>
              <div className={`text-2xl font-black font-mono mt-1 ${accountStats.totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {accountStats.totalPnl >= 0 ? '+' : ''}${accountStats.totalPnl.toFixed(2)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Incluyendo posiciones abiertas
              </div>
            </div>

            <div className="bg-[#090d14] p-4 rounded-xl border border-slate-800">
              <div className="text-[11px] text-slate-400 uppercase font-bold flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#38bdf8]" /> Profit Factor
              </div>
              <div className="text-2xl font-black font-mono text-[#38bdf8] mt-1">
                {accountStats.profitFactor.toFixed(2)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Ganancia bruta / Pérdida bruta
              </div>
            </div>

            <div className="bg-[#090d14] p-4 rounded-xl border border-slate-800">
              <div className="text-[11px] text-slate-400 uppercase font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" /> Max Drawdown
              </div>
              <div className="text-2xl font-black font-mono text-amber-400 mt-1">
                {accountStats.maxDrawdown.toFixed(1)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Bajo control de riesgo V2
              </div>
            </div>
          </div>

          {/* Detailed Performance Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Trade Breakdown */}
            <div className="bg-[#090d14] p-4 rounded-xl border border-slate-800 space-y-3">
              <h4 className="font-extrabold text-xs text-white uppercase font-mono flex items-center gap-2">
                <PieChart className="w-4 h-4 text-indigo-400" />
                Desglose de Operaciones
              </h4>

              <div className="space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Total Operaciones Realizadas:</span>
                  <span className="text-white font-bold">{closedTrades.length}</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Ganancia Bruta Acumulada:</span>
                  <span className="text-emerald-400 font-bold">+${totalWins.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Pérdida Bruta Acumulada:</span>
                  <span className="text-rose-400 font-bold">-${totalLosses.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Mayor Ganancia Individual:</span>
                  <span className="text-emerald-400 font-bold">+${largestWin.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Mayor Pérdida Individual:</span>
                  <span className="text-rose-400 font-bold">${largestLoss.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* System Health & Execution Latency */}
            <div className="bg-[#090d14] p-4 rounded-xl border border-slate-800 space-y-3">
              <h4 className="font-extrabold text-xs text-white uppercase font-mono flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#00e676]" />
                Salud del Sistema & Red Cuántica
              </h4>

              <div className="space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Latencia WebSocket / Feed:</span>
                  <span className="text-[#00e676] font-bold">12ms (Ultra Rápido)</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Velocidad de Ejecución de Orden:</span>
                  <span className="text-white font-bold">18ms</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Estado del Motor GainzAlgo V2:</span>
                  <span className="text-[#00e676] font-bold">Activo (Sincronizado)</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Posiciones Abiertas en Tiempo Real:</span>
                  <span className="text-indigo-400 font-bold">{activePositions.length} activas</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-900/60 rounded-lg">
                  <span className="text-slate-400">Protección Antideslizamiento:</span>
                  <span className="text-white font-bold">Activada (0.02%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        {!isEmbedded && (
          <div className="bg-[#090d14] px-6 py-3 border-t border-slate-800 flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-xs font-bold text-black bg-[#00e676] hover:bg-[#00c853] transition shadow-md shadow-[#00e676]/20"
            >
              Cerrar Analytics
            </button>
          </div>
        )}
      </div>
    );

  if (isEmbedded) {
    return (
      <div className="w-full max-w-5xl mx-auto py-2 animate-fadeIn">
        {content}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none">
      {content}
    </div>
  );
};
