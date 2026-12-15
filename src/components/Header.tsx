import React from 'react';
import { 
  Zap, 
  ShieldCheck, 
  Wallet, 
  RefreshCw, 
  KeyRound, 
  Bot, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Sliders, 
  TrendingUp,
  AlertTriangle,
  ChevronDown,
  BarChart3,
  ArrowDownLeft,
  ArrowUpRight,
  LogOut,
  Lock,
  Radio,
  Wifi
} from 'lucide-react';
import { AccountMode, AccountStats, GainzAlgoSettings, RealAccountConfig, ServerBotStatus } from '../types';

interface HeaderProps {
  accountMode: AccountMode;
  onToggleAccountMode: (mode: AccountMode) => void;
  accountStats: AccountStats;
  gainzSettings: GainzAlgoSettings;
  onUpdateGainzSettings: (settings: Partial<GainzAlgoSettings>) => void;
  realConfig: RealAccountConfig;
  onOpenRealModal: () => void;
  onOpenWalletModal: () => void;
  onOpenWalletWithTab?: (tab: 'deposit' | 'withdraw' | 'tokens' | 'history') => void;
  onOpenAnalyticsModal: () => void;
  onOpenSettingsModal: () => void;
  onOpenCopilotModal: () => void;
  serverBotStatus?: ServerBotStatus | null;
  authUser?: { username: string; clearanceLevel: string; node: string } | null;
  liveWsConnected?: boolean;
  onLogout?: () => void;
  onOpenPasswordModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  accountMode,
  onToggleAccountMode,
  accountStats,
  gainzSettings,
  onUpdateGainzSettings,
  realConfig,
  onOpenRealModal,
  onOpenWalletModal,
  onOpenWalletWithTab,
  onOpenAnalyticsModal,
  onOpenSettingsModal,
  onOpenCopilotModal,
  serverBotStatus,
  authUser,
  liveWsConnected = false,
  onLogout,
  onOpenPasswordModal,
}) => {
  const hasRealMoney = realConfig.balanceUsdt > 0;
  const brokerLabel =
    realConfig.exchange === 'mexc'
      ? 'MEXC'
      : realConfig.exchange === 'gateio'
      ? 'Gate.io'
      : realConfig.exchange === 'binance_us'
      ? 'Binance.US'
      : 'Binance';

  return (
    <header className="bg-[#0f141c] border-b border-[#1e293b] px-4 py-2.5 select-none sticky top-0 z-40 shadow-xl">
      <div className="max-w-[1920px] mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand & GainzAlgo V2 Alpha Tag */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-[#00c853] via-[#00e676] to-[#69f0ae] shadow-lg shadow-[#00e676]/20">
              <Zap className="w-5 h-5 text-black fill-black" />
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00e676] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00e676]"></span>
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-wider text-white font-['JetBrains_Mono']">
                  GAINZ<span className="text-[#00e676]">ALGO</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-[#1e293b] text-[#38bdf8] border border-[#38bdf8]/30">
                  V2 REAL
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                Ejecución Real en Tiempo Real & Bóveda Segura
              </p>
            </div>
          </div>

          {/* Official Real Account Badge & TradingView-style Broker Button */}
          <div className="ml-2 flex items-center bg-[#090d14] p-1 rounded-xl border border-slate-800 shadow-inner gap-1.5">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-md shadow-amber-500/20">
              <KeyRound className="w-3.5 h-3.5" />
              <span>CUENTA REAL</span>
              {hasRealMoney && (
                <span className="w-2 h-2 rounded-full bg-emerald-700 animate-ping" />
              )}
              <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-black/25 text-black">
                ${realConfig.balanceUsdt.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })} USDT
              </span>
            </div>

            {/* TradingView-style Broker Connect Trigger */}
            <button
              onClick={onOpenRealModal}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition shadow-sm ${
                realConfig.isConnected
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/40'
              }`}
              title="Operar con su Broker (Binance, MEXC, Gate.io)"
            >
              <Wifi className={`w-3.5 h-3.5 ${realConfig.isConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
              <span className="hidden sm:inline">
                {realConfig.isConnected ? `${brokerLabel} Conectado` : 'Conectar Broker'}
              </span>
            </button>
          </div>
        </div>

        {/* Compact Balance & PnL Header Pill */}
        <div className="flex items-center gap-3 bg-[#090d14] px-3.5 py-1.5 rounded-xl border border-slate-800 text-xs font-mono shadow-inner">
          <div>
            <div className="text-[9px] text-slate-400 uppercase font-semibold">Balance Real (USDT)</div>
            <div className="font-extrabold text-white text-sm">
              ${realConfig.balanceUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
              <span className="text-emerald-400 text-[10px]">USDT</span>
            </div>
          </div>
          <div className="h-6 w-px bg-slate-800"></div>
          <div>
            <div className="text-[9px] text-slate-400 uppercase font-semibold">PnL Neto</div>
            <div className={`font-bold text-xs ${accountStats.totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {accountStats.totalPnl >= 0 ? '+' : ''}${accountStats.totalPnl.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Action Buttons & System Tools */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Wallet Deposit / Withdraw & Token */}
          <button
            id="wallet-modal-btn"
            onClick={onOpenWalletModal}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition shadow-md ${
              accountMode === 'real' && accountStats.currentBalance === 0
                ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-black shadow-amber-500/30 ring-2 ring-amber-400/50'
                : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black shadow-emerald-500/20'
            }`}
            title="Recibir dinero de otra wallet, enviar o retirar fondos"
          >
            {accountMode === 'real' && accountStats.currentBalance === 0 ? (
              <>
                <ArrowDownLeft className="w-3.5 h-3.5 fill-black stroke-[2.5]" />
                <span className="hidden sm:inline">Depositar / Wallet</span>
              </>
            ) : (
              <>
                <Wallet className="w-3.5 h-3.5 fill-black" />
                <span className="hidden sm:inline">Billetera</span>
              </>
            )}
          </button>

          {/* AI Copilot */}
          <button
            id="ai-copilot-btn"
            onClick={onOpenCopilotModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold transition shadow-md shadow-indigo-600/20"
          >
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span className="hidden sm:inline">IA Copilot</span>
          </button>

          {/* Analytics Button */}
          <button
            id="analytics-modal-btn"
            onClick={onOpenAnalyticsModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131b26] hover:bg-[#1a2332] border border-slate-800 text-slate-300 text-xs font-bold transition"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span className="hidden sm:inline">Analytics</span>
          </button>

          {/* AI Guardian Status & Mode Switcher */}
          <button
            id="guardian-header-btn"
            onClick={() => {
              const modes: Array<'smart_trailing' | 'ultra_defensive' | 'swing'> = [
                'smart_trailing',
                'ultra_defensive',
                'swing',
              ];
              const curIdx = modes.indexOf(gainzSettings.aiGuardianMode || 'smart_trailing');
              const nextMode = modes[(curIdx + 1) % modes.length];
              onUpdateGainzSettings({
                aiGuardianMode: nextMode,
                aiGuardianEnabled: true,
              });
            }}
            className="hidden 2xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition bg-emerald-500/10 border-emerald-500/40 text-emerald-300 shadow-sm shadow-emerald-500/10 hover:border-emerald-400"
            title="AI Guardian V2: Haz clic para alternar modo"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>AI Guardian:</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-mono uppercase font-black">
              {gainzSettings.aiGuardianMode === 'ultra_defensive'
                ? 'Ultra-Defensivo'
                : gainzSettings.aiGuardianMode === 'swing'
                ? 'Swing Trend'
                : 'Smart Trailing'}
            </span>
          </button>

          {/* Real-Time WebSocket Stream Status */}
          <div
            className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-mono ${
              liveWsConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
            title={
              liveWsConnected
                ? 'Canal WebSocket cifrado activo en tiempo real'
                : 'Reconectando canal en tiempo real...'
            }
          >
            <Radio className={`w-3.5 h-3.5 ${liveWsConnected ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
            <span>{liveWsConnected ? 'WSS EN VIVO' : 'SYNC...'}</span>
          </div>

          {/* Auto Trader Bot Switch */}
          <button
            id="autotrader-toggle-btn"
            onClick={() => onUpdateGainzSettings({ autoTraderEnabled: !gainzSettings.autoTraderEnabled })}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
              gainzSettings.autoTraderEnabled
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400 shadow-md shadow-emerald-500/20'
                : 'bg-[#131b26] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title={
              gainzSettings.autoTraderEnabled
                ? 'Bot Activo en Servidor 24/7'
                : 'Activar Bot Auto 24/7'
            }
          >
            <Bot className={`w-3.5 h-3.5 ${gainzSettings.autoTraderEnabled ? 'text-emerald-400 animate-pulse' : ''}`} />
            <span>Bot: {gainzSettings.autoTraderEnabled ? 'ON' : 'OFF'}</span>
            {gainzSettings.autoTraderEnabled && serverBotStatus && serverBotStatus.totalTradesExecuted > 0 && (
              <span className="ml-0.5 text-[10px] px-1 py-0.2 rounded bg-emerald-500/30 text-emerald-200 font-mono">
                {serverBotStatus.totalTradesExecuted}
              </span>
            )}
          </button>

          {/* Audio Chime Alerts Toggle */}
          <button
            id="sound-toggle-btn"
            onClick={() => onUpdateGainzSettings({ soundAlerts: !gainzSettings.soundAlerts })}
            className={`p-2 rounded-xl border text-xs transition ${
              gainzSettings.soundAlerts
                ? 'bg-[#131b26] border-slate-700 text-emerald-400'
                : 'bg-[#131b26] border-slate-800 text-slate-500'
            }`}
            title={gainzSettings.soundAlerts ? 'Sonido Activado' : 'Sonido Silenciado'}
          >
            {gainzSettings.soundAlerts ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          {/* GainzAlgo Settings */}
          <button
            id="gainzalgo-settings-btn"
            onClick={onOpenSettingsModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#131b26] hover:bg-[#1a2332] border border-slate-800 text-slate-300 text-xs font-medium transition"
            title="Parámetros GainzAlgo V2"
          >
            <Sliders className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden xl:inline">Parámetros</span>
          </button>

          {/* Authenticated User & Vault Security / Logout */}
          {authUser && (
            <div className="flex items-center gap-1 bg-[#090d14] p-1 rounded-xl border border-slate-800">
              {onOpenPasswordModal && (
                <button
                  type="button"
                  onClick={onOpenPasswordModal}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold text-slate-300 hover:text-[#00e676] hover:bg-slate-800/80 transition"
                  title="Cambiar contraseña maestra de la bóveda"
                >
                  <Lock className="w-3 h-3 text-[#00e676]" />
                  <span className="hidden md:inline">{authUser.username}</span>
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  id="logout-session-btn"
                  onClick={onLogout}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-[11px] font-mono font-bold transition"
                  title="Cerrar sesión segura en este navegador"
                >
                  <LogOut className="w-3 h-3" />
                  <span className="hidden sm:inline">Cerrar Sesión</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
