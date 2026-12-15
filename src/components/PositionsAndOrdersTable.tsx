import React, { useState } from 'react';
import { 
  Position, 
  LimitOrder, 
  ClosedTrade, 
  AccountStats, 
  OrderSide,
  GainzAlgoSettings,
  RealAccountConfig 
} from '../types';
import { 
  TrendingUp, 
  TrendingDown, 
  X, 
  ShieldCheck, 
  ShieldAlert,
  ArrowUpRight, 
  ArrowDownRight, 
  Zap, 
  Percent, 
  History, 
  BarChart3, 
  Layers,
  Repeat,
  Download,
  Wallet,
  AlertTriangle,
  Flame,
  Wifi
} from 'lucide-react';

interface PositionsAndOrdersTableProps {
  positions: Position[];
  limitOrders: LimitOrder[];
  closedTrades: ClosedTrade[];
  accountStats: AccountStats;
  gainzSettings?: GainzAlgoSettings;
  realConfig?: RealAccountConfig;
  onOpenRealModal?: () => void;
  onClosePosition: (positionId: string, reason?: any) => void;
  onPartialClose: (positionId: string, percent: number) => void;
  onMoveToBreakeven: (positionId: string) => void;
  onCancelLimitOrder: (orderId: string) => void;
  onReversePosition?: (positionId: string) => void;
  onCloseAllPositions?: () => void;
  onOpenWithdrawProfit?: (profitAmount: number) => void;
}

export const PositionsAndOrdersTable: React.FC<PositionsAndOrdersTableProps> = ({
  positions,
  limitOrders,
  closedTrades,
  accountStats,
  gainzSettings,
  realConfig,
  onOpenRealModal,
  onClosePosition,
  onPartialClose,
  onMoveToBreakeven,
  onCancelLimitOrder,
  onReversePosition,
  onCloseAllPositions,
  onOpenWithdrawProfit,
}) => {
  const [activeTab, setActiveTab] = useState<'positions' | 'orders' | 'history' | 'stats'>('positions');

  const totalFloatingPnl = positions.reduce((acc, p) => acc + (p.pnl || 0), 0);
  const isOverallProfit = totalFloatingPnl > 0;
  const brokerTitle =
    realConfig?.exchange === 'mexc'
      ? 'MEXC Global'
      : realConfig?.exchange === 'gateio'
      ? 'Gate.io'
      : realConfig?.exchange === 'binance_us'
      ? 'Binance.US'
      : 'Binance';

  const handleExportTradesCSV = () => {
    if (closedTrades.length === 0) return;
    const headers = [
      'ID',
      'Symbol',
      'Side',
      'EntryPrice',
      'ExitPrice',
      'Amount_USDT',
      'Leverage',
      'PnL_USDT',
      'PnL_Percent',
      'ExitReason',
      'OpenTime',
      'CloseTime',
      'Signal',
      'GuardianNote'
    ];
    const rows = closedTrades.map(t => [
      t.id,
      `"${t.symbol}"`,
      t.side.toUpperCase(),
      t.entryPrice,
      t.exitPrice,
      t.amount,
      `${t.leverage}x`,
      t.pnl,
      `${t.pnlPercent}%`,
      `"${t.exitReason}"`,
      new Date(t.openTime).toISOString(),
      new Date(t.closeTime).toISOString(),
      `"${t.gainzAlgoSignal || 'N/A'}"`,
      `"${(t.guardianNote || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `gainzalgo_operaciones_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-[#0f141c] border border-[#1e293b] rounded-2xl p-4 shadow-xl select-none">
      {/* TradingView-style Broker & Spot Account Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#090d14] border border-slate-800/90 rounded-xl px-3.5 py-2.5 mb-3 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onOpenRealModal}
            className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 transition"
            title="Cambiar o conectar Broker"
          >
            <span className={`w-2 h-2 rounded-full ${realConfig?.isConnected ? 'bg-[#00e676] animate-pulse' : 'bg-amber-400'}`} />
            <span className="font-extrabold text-white">{brokerTitle}</span>
            <Wifi className={`w-3 h-3 ${realConfig?.isConnected ? 'text-[#00e676]' : 'text-slate-400'}`} />
          </button>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 text-[11px]">Spot Account</span>
            <span className="font-extrabold text-white">
              {(realConfig?.balanceUsdt ?? accountStats.currentBalance).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              <span className="text-slate-400 text-[10px]">USD</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 text-[11px]">Valoración</span>
            <span className="font-bold text-slate-200">
              {accountStats.equity.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 text-[11px]">Beneficio</span>
            <span className={`font-bold ${accountStats.totalPnl >= 0 ? 'text-[#00e676]' : 'text-rose-400'}`}>
              {accountStats.totalPnl >= 0 ? '+' : ''}
              {accountStats.totalPnl.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="text-[10px] text-slate-400 flex items-center gap-2">
          <span>Margen Libre:</span>
          <strong className="text-slate-200">
            ${accountStats.freeMargin.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </strong>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <button
            id="tab-positions-btn"
            onClick={() => setActiveTab('positions')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'positions'
                ? 'bg-slate-800 text-white border border-slate-700'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Posiciones Activas</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-900 text-[#00e676]">
              {positions.length}
            </span>
          </button>

          <button
            id="tab-orders-btn"
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'orders'
                ? 'bg-slate-800 text-white border border-slate-700'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>Órdenes Pendientes</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-900 text-slate-300">
              {limitOrders.length}
            </span>
          </button>

          <button
            id="tab-history-btn"
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'history'
                ? 'bg-slate-800 text-white border border-slate-700'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Historial ({closedTrades.length})</span>
          </button>

          <button
            id="tab-stats-btn"
            onClick={() => setActiveTab('stats')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'stats'
                ? 'bg-slate-800 text-white border border-slate-700'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Métricas & Win Rate</span>
          </button>
        </div>

        {/* Quick Summary Pill & Quick Actions */}
        <div className="text-xs font-mono text-slate-400 flex flex-wrap items-center gap-2">
          {positions.length > 0 && (
            <div className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 ${
              isOverallProfit 
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' 
                : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
            }`}>
              <span>PnL Flotante:</span>
              <span>{isOverallProfit ? '+' : ''}${totalFloatingPnl.toFixed(2)}</span>
            </div>
          )}

          {isOverallProfit && onOpenWithdrawProfit && (
            <button
              onClick={() => onOpenWithdrawProfit(totalFloatingPnl)}
              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition"
              title="Retirar el monto de la ganancia flotante a tu wallet externa"
            >
              <Wallet className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Retirar Ganancia</span>
            </button>
          )}

          {positions.length > 1 && onCloseAllPositions && (
            <button
              onClick={onCloseAllPositions}
              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-bold flex items-center gap-1.5 transition"
              title="Cerrar todas las posiciones abiertas inmediatamente a mercado"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Cerrar Todo ({positions.length})</span>
            </button>
          )}

          <div className="hidden md:flex items-center gap-2 text-slate-400">
            <span>
              Win Rate: <strong className="text-[#00e676]">{accountStats.winRate.toFixed(1)}%</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Tab 1: Active Positions */}
      {activeTab === 'positions' && (
        <div className="overflow-x-auto">
          {positions.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              No hay posiciones abiertas actualmente. Utiliza el panel de órdenes o ejecuta una señal de GainzAlgo V2 Alpha.
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800/80 text-[11px] uppercase">
                  <th className="pb-2">Activo / Lado</th>
                  <th className="pb-2">Monto (Apalancamiento)</th>
                  <th className="pb-2">Precio Entrada</th>
                  <th className="pb-2">Precio Actual</th>
                  <th className="pb-2">Precio Liq.</th>
                  <th className="pb-2">TP / SL</th>
                  <th className="pb-2">PnL Flotante</th>
                  <th className="pb-2 text-right">Gestión Rápida</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {positions.map((pos, idx) => {
                  const isProfit = pos.pnl >= 0;
                  const isLong = pos.side === 'long';
                  return (
                    <tr key={`${pos.id}-${idx}`} className="hover:bg-slate-800/30 transition">
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${
                              isLong ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                            }`}
                          >
                            {pos.side}
                          </span>
                          <span className="font-bold text-white">{pos.symbol}</span>
                          {pos.breakevenLocked ? (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 font-mono font-bold">
                              <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" /> BE ASEGURADO
                            </span>
                          ) : (
                            <span className="text-[9px] px-1 py-0.2 rounded bg-indigo-500/20 text-indigo-300 flex items-center gap-0.5 font-mono">
                              <ShieldCheck className="w-2.5 h-2.5 text-indigo-400" /> AI GUARDIAN
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 text-slate-300">
                        ${pos.amount.toLocaleString()} <span className="text-slate-500">({pos.leverage}x)</span>
                      </td>
                      <td className="py-2.5 text-slate-300">${pos.entryPrice}</td>
                      <td className="py-2.5 font-bold text-white">${pos.currentPrice}</td>
                      <td className="py-2.5 text-amber-400">${pos.liquidationPrice.toFixed(2)}</td>
                      <td className="py-2.5 text-[11px]">
                        <div className="text-emerald-400">TP: {pos.tp}</div>
                        <div className="text-rose-400">SL: {pos.sl}</div>
                      </td>
                      <td className="py-2.5">
                        <div className={`font-bold flex items-center gap-1 ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isProfit ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                          {isProfit ? '+' : ''}${pos.pnl.toFixed(2)}
                          <span className="text-[10px] opacity-80">({isProfit ? '+' : ''}{pos.pnlPercent.toFixed(2)}%)</span>
                        </div>
                        {pos.peakPnlPercent !== undefined && pos.peakPnlPercent > 0 && (
                          <div className="text-[9px] text-slate-400 font-mono">
                            Pico max: +{pos.peakPnlPercent.toFixed(1)}%
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Invertir / Reverse Position button */}
                          {onReversePosition && (
                            <button
                              onClick={() => onReversePosition(pos.id)}
                              className="px-2 py-1 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 rounded text-[10px] font-bold transition flex items-center gap-1"
                              title={`Invertir posición inmediatamente a ${pos.side === 'long' ? 'SHORT' : 'LONG'}`}
                            >
                              <Repeat className="w-2.5 h-2.5" />
                              <span>Invertir</span>
                            </button>
                          )}

                          {/* Breakeven button */}
                          <button
                            onClick={() => onMoveToBreakeven(pos.id)}
                            className={`px-2 py-1 rounded text-[10px] font-bold transition flex items-center gap-1 ${
                              pos.breakevenLocked
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white'
                            }`}
                            title="Mover SL al precio de entrada (Riesgo Cero)"
                          >
                            <ShieldCheck className="w-2.5 h-2.5" />
                            {pos.breakevenLocked ? 'BE ACTIVO' : 'BE'}
                          </button>

                          {/* Partial 50% TP */}
                          <button
                            onClick={() => onPartialClose(pos.id, 50)}
                            className="px-2 py-1 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 rounded text-[10px] font-bold transition"
                            title="Cerrar 50% de la posición"
                          >
                            50% TP
                          </button>

                          {/* Market Close */}
                          <button
                            onClick={() => onClosePosition(pos.id, 'MARKET_CLOSE')}
                            className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white rounded text-[10px] font-bold transition flex items-center gap-1"
                          >
                            <X className="w-3 h-3" />
                            <span>Cerrar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 2: Pending Limit Orders */}
      {activeTab === 'orders' && (
        <div className="overflow-x-auto">
          {limitOrders.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              No hay órdenes límite pendientes.
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 text-[11px] uppercase">
                  <th className="pb-2">Activo</th>
                  <th className="pb-2">Tipo</th>
                  <th className="pb-2">Precio Disparador</th>
                  <th className="pb-2">Monto</th>
                  <th className="pb-2">Apalancamiento</th>
                  <th className="pb-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {limitOrders.map((ord, idx) => (
                  <tr key={`${ord.id}-${idx}`} className="hover:bg-slate-800/30">
                    <td className="py-2.5 font-bold text-white">{ord.symbol}</td>
                    <td className="py-2.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${ord.side === 'long' ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'}`}>
                        {ord.side.toUpperCase()} {ord.type}
                      </span>
                    </td>
                    <td className="py-2.5 font-bold text-slate-200">${ord.price}</td>
                    <td className="py-2.5 text-slate-300">${ord.amount}</td>
                    <td className="py-2.5 text-slate-400">{ord.leverage}x</td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => onCancelLimitOrder(ord.id)}
                        className="px-2 py-1 text-slate-400 hover:text-rose-400 text-xs font-bold"
                      >
                        Cancelar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 3: Closed Trade History */}
      {activeTab === 'history' && (
        <div className="overflow-x-auto space-y-2">
          <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-800/80">
            <span className="text-slate-400 font-mono">Registro de operaciones cerradas en la sesión</span>
            {closedTrades.length > 0 && (
              <button
                type="button"
                onClick={handleExportTradesCSV}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold font-mono flex items-center gap-1.5 transition"
                title="Descargar historial de operaciones en formato CSV"
              >
                <Download className="w-3.5 h-3.5 text-[#00e676]" />
                <span>Exportar CSV</span>
              </button>
            )}
          </div>

          {closedTrades.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              No hay operaciones cerradas registradas en esta sesión.
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 text-[11px] uppercase">
                  <th className="pb-2">Activo / Lado</th>
                  <th className="pb-2">Entrada</th>
                  <th className="pb-2">Salida</th>
                  <th className="pb-2">Motivo Salida</th>
                  <th className="pb-2">Monto</th>
                  <th className="pb-2 text-right">PnL Realizado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {closedTrades.map((t, idx) => {
                  const isProfit = t.pnl >= 0;
                  return (
                    <tr key={`${t.id}-${idx}`} className="hover:bg-slate-800/30">
                      <td className="py-2.5">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold mr-1.5 ${t.side === 'long' ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'}`}>
                          {t.side.toUpperCase()}
                        </span>
                        <strong className="text-white">{t.symbol}</strong>
                      </td>
                      <td className="py-2.5 text-slate-400">${t.entryPrice}</td>
                      <td className="py-2.5 text-white">${t.exitPrice}</td>
                      <td className="py-2.5">
                        {t.exitReason === 'AI_GUARDIAN_PROFIT_LOCK' ? (
                          <div>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold inline-flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3 text-emerald-400" /> GANANCIA ASEGURADA (AI)
                            </span>
                            {t.guardianNote && (
                              <div className="text-[9px] text-slate-400 mt-0.5 max-w-[200px] truncate">{t.guardianNote}</div>
                            )}
                          </div>
                        ) : t.exitReason === 'AI_GUARDIAN_LOSS_SHIELD' ? (
                          <div>
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold inline-flex items-center gap-1">
                              <ShieldAlert className="w-3 h-3 text-amber-400" /> ESCUDO ANTI-PÉRDIDA (AI)
                            </span>
                            {t.guardianNote && (
                              <div className="text-[9px] text-slate-400 mt-0.5 max-w-[200px] truncate">{t.guardianNote}</div>
                            )}
                          </div>
                        ) : t.exitReason === 'AI_GUARDIAN_MOMENTUM_REVERSAL' ? (
                          <div>
                            <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-bold inline-flex items-center gap-1">
                              <Zap className="w-3 h-3 text-purple-400" /> GIRO DETECTADO (AI)
                            </span>
                            {t.guardianNote && (
                              <div className="text-[9px] text-slate-400 mt-0.5 max-w-[200px] truncate">{t.guardianNote}</div>
                            )}
                          </div>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                            {t.exitReason}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-slate-400">${t.amount}</td>
                      <td className={`py-2.5 text-right font-bold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isProfit ? '+' : ''}${t.pnl.toFixed(2)} ({isProfit ? '+' : ''}{t.pnlPercent.toFixed(2)}%)
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 4: Performance Analytics */}
      {activeTab === 'stats' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-2">
          <div className="bg-[#090d14] p-3 rounded-xl border border-slate-800">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Tasa de Acierto (Win Rate)</div>
            <div className="text-xl font-bold font-mono text-[#00e676] mt-1">
              {accountStats.winRate.toFixed(1)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {accountStats.winningTrades} ganadas / {accountStats.losingTrades} perdidas
            </div>
          </div>

          <div className="bg-[#090d14] p-3 rounded-xl border border-slate-800">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">PnL Neto Total</div>
            <div className={`text-xl font-bold font-mono mt-1 ${accountStats.totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {accountStats.totalPnl >= 0 ? '+' : ''}${accountStats.totalPnl.toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Ganancia o pérdida acumulada
            </div>
          </div>

          <div className="bg-[#090d14] p-3 rounded-xl border border-slate-800">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Factor de Beneficio</div>
            <div className="text-xl font-bold font-mono text-indigo-400 mt-1">
              {accountStats.profitFactor.toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Ratio ganancia / pérdida bruta</div>
          </div>

          <div className="bg-[#090d14] p-3 rounded-xl border border-slate-800">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Drawdown Máximo</div>
            <div className="text-xl font-bold font-mono text-amber-400 mt-1">
              {accountStats.maxDrawdown.toFixed(1)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Dentro de límites de riesgo V2</div>
          </div>
        </div>
      )}
    </div>
  );
};
