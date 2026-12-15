import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  ShieldCheck,
  ShieldAlert,
  X,
  Zap,
  TrendingUp,
  Wallet,
  BarChart3,
  KeyRound,
  ArrowDownLeft
} from 'lucide-react';
import { 
  AccountMode, 
  AccountStats, 
  Candle, 
  ClosedTrade, 
  GainzAlgoSettings, 
  GainzSignal, 
  LimitOrder, 
  MarketAsset, 
  OrderBlockZone, 
  OrderSide, 
  OrderType, 
  Position, 
  RealAccountConfig, 
  Timeframe,
  ServerBotStatus
} from './types';
import { 
  MARKET_ASSETS, 
  detectOrderBlocks, 
  evaluateGainzAlgoSignal, 
  generateCandles, 
  playSignalChime,
  evaluateAIGuardianPosition,
  playGuardianProtectionChime
} from './utils/technicalAnalysis';
import { Header } from './components/Header';
import { TradingChart } from './components/TradingChart';
import { OrderExecutionPanel } from './components/OrderExecutionPanel';
import { GainzAlgoScanner } from './components/GainzAlgoScanner';
import { PositionsAndOrdersTable } from './components/PositionsAndOrdersTable';
import { RealAccountModal } from './components/RealAccountModal';
import { GainzAlgoSettingsModal } from './components/GainzAlgoSettingsModal';
import { GainzAlgoCopilotModal } from './components/GainzAlgoCopilotModal';
import { HackerAuthModal } from './components/HackerAuthModal';
import { WalletModal } from './components/WalletModal';
import { AnalyticsModal } from './components/AnalyticsModal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { apiFetch, setApiUnauthorizedHandler } from './utils/apiClient';

export const App: React.FC = () => {
  // Server-backed persistent session authentication state
  const [authLoading, setAuthLoading] = useState(true);
  const [authState, setAuthState] = useState<{
    initialized: boolean;
    hasEnvOverride: boolean;
    authenticated: boolean;
    user: { username: string; clearanceLevel: string; node: string } | null;
  }>({
    initialized: false,
    hasEnvOverride: false,
    authenticated: false,
    user: null,
  });
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [liveWsConnected, setLiveWsConnected] = useState(false);

  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<'trading' | 'wallet' | 'scanner' | 'analytics'>('trading');
  const [accountMode, setAccountMode] = useState<AccountMode>('real');

  // Real Account Config (Starts at 0.00 until deposit/sync; apiSecret never stored in browser)
  const [realConfig, setRealConfig] = useState<RealAccountConfig>(() => {
    return {
      exchange: 'binance',
      apiKey: '',
      apiSecret: '',
      maskedApiKey: '',
      hasApiKey: false,
      hasApiSecret: false,
      isTestnet: false,
      isConnected: false,
      balanceUsdt: 0,
      totalDeposited: 0,
      dailyMaxLossPercent: 5,
      requireConfirmation: false,
      lastSyncTime: 'Esperando conexión',
    };
  });

  // Track if settings modal is open and timestamp of user edits to prevent background sync overwrite
  const settingsModalOpenRef = useRef<boolean>(false);
  const lastUserSavedSettingsTimeRef = useRef<number>(0);

  // Autonomous 24/7 background server bot status & Cloud Sync state
  const [serverBotStatus, setServerBotStatus] = useState<ServerBotStatus | null>(null);

  const applyServerSnapshot = useCallback((data: any) => {
    if (!data) return;
    setAccountMode('real');
    localStorage.setItem('gainz_account_mode', 'real');

    if (typeof data.balanceUsdt === 'number') {
      setRealConfig((prev) => ({
        ...prev,
        exchange: data.exchange || prev.exchange,
        apiBaseUrl: typeof data.apiBaseUrl === 'string' ? data.apiBaseUrl : prev.apiBaseUrl,
        maskedApiKey: typeof data.maskedApiKey === 'string' ? data.maskedApiKey : prev.maskedApiKey,
        hasApiKey: typeof data.hasApiKey === 'boolean' ? data.hasApiKey : prev.hasApiKey,
        hasApiSecret: typeof data.hasApiSecret === 'boolean' ? data.hasApiSecret : prev.hasApiSecret,
        apiKey: '',
        apiSecret: '',
        balanceUsdt: data.balanceUsdt,
        totalDeposited: typeof data.totalDeposited === 'number' ? data.totalDeposited : prev.totalDeposited,
        isConnected: typeof data.isConnected === 'boolean' ? data.isConnected : prev.isConnected,
        lastSyncTime: data.lastSyncTime || new Date().toLocaleTimeString(),
      }));
    }

    if (Array.isArray(data.positions)) {
      setPositions(data.positions);
    }

    if (Array.isArray(data.closedTrades)) {
      setClosedTrades(data.closedTrades);
    }

    if (data.gainzSettings && typeof data.gainzSettings.autoTraderEnabled === 'boolean') {
      const isModalOpen = settingsModalOpenRef.current;
      const recentlyEdited = Date.now() - lastUserSavedSettingsTimeRef.current < 15000;
      if (!isModalOpen && !recentlyEdited) {
        setGainzSettings((prev) => ({
          ...prev,
          ...data.gainzSettings,
          autoTraderEnabled: data.gainzSettings.autoTraderEnabled,
        }));
      }
    }

    if (data.botStatus) {
      setServerBotStatus(data.botStatus);
    }
  }, []);

  // Synchronize System State (Balance, Positions, History, Mode, 24/7 Bot) from Backend Server
  const syncFullSystemState = useCallback(async () => {
    try {
      const res = await apiFetch('/api/system-full-state');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        applyServerSnapshot(data);
      }
    } catch (err) {
      console.warn('System cloud sync notice:', err);
    }
  }, [applyServerSnapshot]);

  // Verify HttpOnly session cookie with backend on boot
  useEffect(() => {
    try {
      localStorage.removeItem('gainz_auth_session');
    } catch {}

    setApiUnauthorizedHandler(() => {
      setAuthState((prev) => ({ ...prev, authenticated: false, user: null }));
      setLiveWsConnected(false);
    });

    let active = true;
    apiFetch('/api/auth/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setAuthState({
          initialized: Boolean(data?.initialized),
          hasEnvOverride: Boolean(data?.hasEnvOverride),
          authenticated: Boolean(data?.authenticated),
          user: data?.user || null,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
      setApiUnauthorizedHandler(null);
    };
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    setLiveWsConnected(false);
    setAuthState((prev) => ({
      ...prev,
      authenticated: false,
      user: null,
    }));
  }, []);

  // GainzAlgo V2 Settings with AI Guardian Engine
  const [gainzSettings, setGainzSettings] = useState<GainzAlgoSettings>(() => {
    const defaultSettings: GainzAlgoSettings = {
      sensitivity: 'day',
      showSignals: true,
      showCloud: true,
      showOrderBlocks: true,
      showTargets: true,
      showVolumeDelta: true,
      soundAlerts: false,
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
    const saved = localStorage.getItem('gainz_algo_settings');
    if (saved) {
      try {
        return { ...defaultSettings, ...JSON.parse(saved) };
      } catch {}
    }
    return defaultSettings;
  });

  // AI Guardian Active Toast Alert
  const [guardianAlert, setGuardianAlert] = useState<{
    reason: ClosedTrade['exitReason'];
    pnl: number;
    pnlPercent: number;
    symbol: string;
    side: OrderSide;
    note: string;
    timestamp: number;
  } | null>(null);

  // Market Assets & Selection
  const [assets, setAssets] = useState<MarketAsset[]>(MARKET_ASSETS);
  const [selectedAsset, setSelectedAsset] = useState<MarketAsset>(() => {
    const savedSymbol = localStorage.getItem('gainz_selected_symbol');
    if (savedSymbol) {
      const found = MARKET_ASSETS.find((a) => a.symbol === savedSymbol);
      if (found) return found;
    }
    return MARKET_ASSETS[0];
  });
  const [timeframe, setTimeframe] = useState<Timeframe>(() => {
    return (localStorage.getItem('gainz_timeframe') as Timeframe) || '15m';
  });

  // Chart Candlesticks
  const [candles, setCandles] = useState<Candle[]>(() => {
    const savedSymbol = localStorage.getItem('gainz_selected_symbol') || MARKET_ASSETS[0].symbol;
    const found = MARKET_ASSETS.find((a) => a.symbol === savedSymbol) || MARKET_ASSETS[0];
    const savedTf = (localStorage.getItem('gainz_timeframe') as Timeframe) || '15m';
    return generateCandles(found.basePrice, 75, savedTf);
  });

  // Active Positions
  const [positions, setPositions] = useState<Position[]>(() => {
    const saved = localStorage.getItem('gainz_positions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  // Limit Orders
  const [limitOrders, setLimitOrders] = useState<LimitOrder[]>(() => {
    const saved = localStorage.getItem('gainz_limit_orders');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  // Closed Trades History (Strictly real executed trades only)
  const [closedTrades, setClosedTrades] = useState<ClosedTrade[]>(() => {
    const saved = localStorage.getItem('gainz_closed_trades');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const seen = new Set<string>();
          return parsed
            .filter((t) => t && t.id !== 'initial-trade-1')
            .map((t, idx) => {
              let id = t.id || `closed-${idx}-${Date.now()}`;
              if (seen.has(id)) {
                id = `${id}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
              }
              seen.add(id);
              return { ...t, id };
            });
        }
      } catch {}
    }
    return [];
  });

  // Modals state
  const [realModalOpen, setRealModalOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [walletInitialTab, setWalletInitialTab] = useState<'withdraw' | 'deposit' | 'tokens' | 'history'>('deposit');
  const [walletInitialAmount, setWalletInitialAmount] = useState<string>('');
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [copilotModalOpen, setCopilotModalOpen] = useState(false);

  const handleOpenWalletWithTab = useCallback(
    (tab: 'deposit' | 'withdraw' | 'tokens' | 'history' = 'deposit', initialAmt?: string) => {
      setWalletInitialTab(tab);
      if (initialAmt) setWalletInitialAmount(initialAmt);
      setWalletModalOpen(true);
    },
    []
  );

  useEffect(() => {
    localStorage.setItem('gainz_account_mode', accountMode);
  }, [accountMode]);

  useEffect(() => {
    const safeDisplayCopy = {
      exchange: realConfig.exchange,
      isConnected: realConfig.isConnected,
      balanceUsdt: realConfig.balanceUsdt,
      maskedApiKey: realConfig.maskedApiKey || '',
      hasApiKey: Boolean(realConfig.hasApiKey),
      hasApiSecret: Boolean(realConfig.hasApiSecret),
      lastSyncTime: realConfig.lastSyncTime || '',
    };
    localStorage.setItem('gainz_real_config', JSON.stringify(safeDisplayCopy));
  }, [realConfig]);

  useEffect(() => {
    settingsModalOpenRef.current = settingsModalOpen;
  }, [settingsModalOpen]);

  // Dedicated handler to save GainzAlgo parameters locally and permanently on the backend server
  const handleSaveGainzSettings = useCallback((updated: Partial<GainzAlgoSettings>) => {
    lastUserSavedSettingsTimeRef.current = Date.now();
    setGainzSettings((prev) => {
      const merged: GainzAlgoSettings = { ...prev, ...updated };
      localStorage.setItem('gainz_algo_settings', JSON.stringify(merged));
      apiFetch('/api/save-gainz-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: merged }),
      }).catch(console.warn);
      return merged;
    });
  }, []);

  useEffect(() => {
    localStorage.setItem('gainz_algo_settings', JSON.stringify(gainzSettings));
  }, [gainzSettings]);

  useEffect(() => {
    localStorage.setItem('gainz_positions', JSON.stringify(positions));
  }, [positions]);

  useEffect(() => {
    localStorage.setItem('gainz_closed_trades', JSON.stringify(closedTrades));
  }, [closedTrades]);

  useEffect(() => {
    localStorage.setItem('gainz_limit_orders', JSON.stringify(limitOrders));
  }, [limitOrders]);

  useEffect(() => {
    localStorage.setItem('gainz_selected_symbol', selectedAsset.symbol);
  }, [selectedAsset.symbol]);

  useEffect(() => {
    localStorage.setItem('gainz_timeframe', timeframe);
  }, [timeframe]);

  // Synchronized refs to avoid stale closures in high-frequency timers
  const selectedAssetRef = useRef(selectedAsset);
  selectedAssetRef.current = selectedAsset;

  const positionsRef = useRef(positions);
  positionsRef.current = positions;

  const gainzSettingsRef = useRef(gainzSettings);
  gainzSettingsRef.current = gainzSettings;

  const gainzSignalRef = useRef<GainzSignal | null>(null);

  const timeframeRef = useRef(timeframe);
  timeframeRef.current = timeframe;

  const assetsRef = useRef(assets);
  assetsRef.current = assets;

  const accountModeRef = useRef(accountMode);
  accountModeRef.current = accountMode;

  const realConfigRef = useRef(realConfig);
  realConfigRef.current = realConfig;

  // Generate / regenerate candles when asset or timeframe changes (Binance live klines with fallback)
  useEffect(() => {
    let isCancelled = false;

    const loadCandles = async () => {
      try {
        const tf = timeframe;
        const sym = selectedAsset.symbol;
        const res = await fetch(`/api/market-klines?symbol=${encodeURIComponent(sym)}&timeframe=${tf}&limit=75`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.candles) && data.candles.length > 0 && !isCancelled) {
            setCandles(data.candles);
            return;
          }
        }
      } catch (e) {
        // fallback
      }

      if (!isCancelled) {
        const newCandles = generateCandles(selectedAsset.currentPrice, 75, timeframe);
        setCandles(newCandles);
      }
    };

    loadCandles();
    return () => {
      isCancelled = true;
    };
  }, [selectedAsset.symbol, timeframe]);

  // Compute GainzSignal for selected asset
  const gainzSignal = useMemo(() => {
    return evaluateGainzAlgoSignal(candles, selectedAsset.symbol, timeframe, gainzSettings.sensitivity);
  }, [candles, selectedAsset.symbol, timeframe, gainzSettings.sensitivity]);

  gainzSignalRef.current = gainzSignal;

  // Institutional Order Blocks
  const orderBlocks = useMemo(() => {
    return detectOrderBlocks(candles, timeframe);
  }, [candles, timeframe]);

  // Compute scanner signals for all watchlist assets
  const [scannerSignals, setScannerSignals] = useState<Record<string, GainzSignal>>({});

  useEffect(() => {
    const sigMap: Record<string, GainzSignal> = {};
    assets.forEach((ast) => {
      const sample = generateCandles(ast.currentPrice, 40, timeframe);
      sigMap[ast.symbol] = evaluateGainzAlgoSignal(sample, ast.symbol, timeframe, gainzSettings.sensitivity);
    });
    setScannerSignals(sigMap);
  }, [timeframe, gainzSettings.sensitivity, assets]);

  // Account Financials (Strictly Real Money Balance)
  const currentBalance = realConfig.balanceUsdt;

  // Automatic Money/Funds Detection Alert
  const [fundsAutoStartAlert, setFundsAutoStartAlert] = useState<{
    amount: number;
    message: string;
  } | null>(null);

  // Monitor deposit increments without overriding user choice when toggling off
  const prevBalanceRef = useRef<number>(currentBalance);
  const isInitialMountRef = useRef<boolean>(true);





  const usedMargin = useMemo(() => {
    return positions.reduce((acc, p) => acc + p.margin, 0);
  }, [positions]);

  const totalFloatingPnl = useMemo(() => {
    return positions.reduce((acc, p) => acc + p.pnl, 0);
  }, [positions]);

  const equity = currentBalance + totalFloatingPnl;
  const freeMargin = Math.max(0, equity - usedMargin);

  const freeMarginRef = useRef(freeMargin);
  freeMarginRef.current = freeMargin;

  // Statistics calculation (Strictly real trade metrics, no fabricated defaults)
  const accountStats: AccountStats = useMemo(() => {
    const winning = closedTrades.filter((t) => t.pnl > 0);
    const losing = closedTrades.filter((t) => t.pnl < 0);
    const totalWins = winning.reduce((acc, t) => acc + t.pnl, 0);
    const totalLosses = Math.abs(losing.reduce((acc, t) => acc + t.pnl, 0));
    const winRate = closedTrades.length > 0 ? (winning.length / closedTrades.length) * 100 : 0;
    const profitFactor = totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? totalWins : 0;
    const netPnl = closedTrades.reduce((acc, t) => acc + t.pnl, 0) + totalFloatingPnl;

    let maxDrawdown = 0;
    if (closedTrades.length > 0) {
      let running = realConfig.totalDeposited || currentBalance || 0;
      let peak = Math.max(running, 0.01);
      for (let i = closedTrades.length - 1; i >= 0; i--) {
        running += closedTrades[i].pnl;
        if (running > peak) peak = running;
        const dd = peak > 0 ? ((peak - running) / peak) * 100 : 0;
        if (dd > maxDrawdown) maxDrawdown = dd;
      }
    }

    return {
      initialBalance: realConfig.totalDeposited || 0,
      currentBalance,
      equity,
      usedMargin,
      freeMargin,
      totalPnl: netPnl,
      winRate,
      totalTrades: closedTrades.length,
      winningTrades: winning.length,
      losingTrades: losing.length,
      profitFactor,
      maxDrawdown: +maxDrawdown.toFixed(2),
    };
  }, [currentBalance, equity, usedMargin, freeMargin, closedTrades, totalFloatingPnl, realConfig.totalDeposited]);

  // Open Position Handler (Supports single or multi-order DCA baskets)
  const handleOpenPosition = useCallback(
    (orderData: {
      symbol: string;
      side: OrderSide;
      orderType: OrderType;
      limitPrice?: number;
      amount: number;
      leverage: number;
      tp: number;
      sl: number;
      gainzSignalType?: string;
      multiCount?: number;
    }) => {
      const curAsset = selectedAssetRef.current;
      const settings = gainzSettingsRef.current;
      const count = orderData.multiCount || (settings.autoDcaEnabled ? Math.min(settings.maxConcurrentTradesPerAsset || 3, 5) : 1);
      const stepPercent = settings.dcaGridStepPercent || 1.5;
      const baseExecutionPrice =
        orderData.orderType === 'limit' && orderData.limitPrice
          ? orderData.limitPrice
          : curAsset.currentPrice;

      const newPositionsToOpen: Position[] = [];

      for (let i = 0; i < count; i++) {
        const staggerMultiplier = orderData.side === 'long' ? (1 - (i * 0.002 * stepPercent)) : (1 + (i * 0.002 * stepPercent));
        const curPrice = baseExecutionPrice * staggerMultiplier;

        const splitAmount = orderData.amount / count;
        const margin = splitAmount / orderData.leverage;

        if (margin > freeMarginRef.current && i === 0) {
          if (accountModeRef.current === 'real' && freeMarginRef.current <= 0) {
            setWalletModalOpen(true);
          }
          return;
        }

        const mm = 0.005;
        const liqPrice =
          orderData.side === 'long'
            ? curPrice * (1 - 1 / orderData.leverage + mm)
            : curPrice * (1 + 1 / orderData.leverage - mm);

        const newPosition: Position = {
          id: `pos-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          symbol: orderData.symbol,
          side: orderData.side,
          entryPrice: +curPrice.toFixed(curAsset.decimals),
          currentPrice: +curPrice.toFixed(curAsset.decimals),
          amount: splitAmount,
          contracts: +(splitAmount / curPrice).toFixed(4),
          leverage: orderData.leverage,
          margin: +margin.toFixed(2),
          pnl: 0,
          pnlPercent: 0,
          tp: orderData.tp,
          sl: orderData.sl,
          liquidationPrice: +liqPrice.toFixed(curAsset.decimals),
          openTime: Date.now() + (i * 50),
          gainzAlgoSignal: orderData.gainzSignalType as any,
          peakPnlPercent: 0,
          peakPrice: +curPrice.toFixed(curAsset.decimals),
          breakevenLocked: false,
          aiGuardianProtected: true,
        };

        newPositionsToOpen.push(newPosition);
      }

      setPositions((prev) => [...newPositionsToOpen, ...prev]);

      // Immediately sync opened positions with cloud backend
      newPositionsToOpen.forEach((pos) => {
        apiFetch('/api/positions/open', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ position: pos }),
        }).catch((err) => console.warn('Cloud position open sync:', err));
      });

      // Route real order via server encrypted broker vault
      if (accountModeRef.current === 'real' && realConfigRef.current.isConnected) {
        apiFetch('/api/binance-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            isTestnet: realConfigRef.current.isTestnet,
            symbol: orderData.symbol,
            side: orderData.side === 'long' ? 'BUY' : 'SELL',
            type: orderData.orderType.toUpperCase(),
            quantity: +(orderData.amount / (baseExecutionPrice * orderData.leverage)).toFixed(4),
            price: baseExecutionPrice,
          }),
        }).catch((err) => console.warn('Broker real order API sync:', err));
      }

      if (gainzSettingsRef.current.soundAlerts) {
        playSignalChime(orderData.side === 'long');
      }
    },
    []
  );

  // Close Position Handler with AI Guardian Integration
  const handleClosePosition = useCallback(
    (
      positionId: string, 
      reason: ClosedTrade['exitReason'] = 'MARKET_CLOSE',
      guardianNote?: string
    ) => {
      setPositions((prev) => {
        const target = prev.find((p) => p.id === positionId);
        if (!target) return prev;

        const closed: ClosedTrade = {
          id: `closed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          symbol: target.symbol,
          side: target.side,
          entryPrice: target.entryPrice,
          exitPrice: target.currentPrice,
          amount: target.amount,
          leverage: target.leverage,
          pnl: +target.pnl.toFixed(2),
          pnlPercent: +target.pnlPercent.toFixed(2),
          openTime: target.openTime,
          closeTime: Date.now(),
          exitReason: reason,
          gainzAlgoSignal: target.gainzAlgoSignal,
          guardianNote: guardianNote,
        };

        setClosedTrades((hist) => [closed, ...hist]);

        // Immediately inform backend server so multi-device and 24/7 cloud state are kept 100% in sync
        apiFetch('/api/positions/close', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            positionId,
            exitPrice: target.currentPrice,
            reason,
            guardianNote,
          }),
        }).catch((err) => console.warn('Cloud position close sync:', err));

        // Audio & Visual alert for AI Guardian decisions
        if (reason.startsWith('AI_GUARDIAN')) {
          playGuardianProtectionChime(target.pnl >= 0);
          setGuardianAlert({
            reason,
            pnl: +target.pnl.toFixed(2),
            pnlPercent: +target.pnlPercent.toFixed(2),
            symbol: target.symbol,
            side: target.side,
            note: guardianNote || (target.pnl >= 0 ? 'Ganancia asegurada con éxito' : 'Pérdida mínima cortada preventivamente'),
            timestamp: Date.now(),
          });
        }

        setRealConfig((cfg) => ({
          ...cfg,
          balanceUsdt: +(cfg.balanceUsdt + target.pnl).toFixed(2),
        }));

        return prev.filter((p) => p.id !== positionId);
      });
    },
    []
  );

  const handlePartialClose = useCallback(
    (positionId: string, percent: number) => {
      setPositions((prev) =>
        prev.map((p) => {
          if (p.id !== positionId) return p;
          const ratio = percent / 100;
          const partialPnl = +(p.pnl * ratio).toFixed(2);

          setRealConfig((cfg) => ({
            ...cfg,
            balanceUsdt: +(cfg.balanceUsdt + partialPnl).toFixed(2),
          }));

          return {
            ...p,
            amount: +(p.amount * (1 - ratio)).toFixed(2),
            margin: +(p.margin * (1 - ratio)).toFixed(2),
            contracts: +(p.contracts * (1 - ratio)).toFixed(4),
            pnl: +(p.pnl * (1 - ratio)).toFixed(2),
          };
        })
      );
    },
    []
  );

  const handleMoveToBreakeven = useCallback((positionId: string) => {
    setPositions((prev) =>
      prev.map((p) => {
        if (p.id !== positionId) return p;
        return { ...p, sl: p.entryPrice, breakevenLocked: true };
      })
    );
  }, []);

  const handleOpenWithdrawProfit = useCallback((profitAmount: number) => {
    setWalletInitialTab('withdraw');
    setWalletInitialAmount(Math.max(1, profitAmount).toFixed(2));
    setWalletModalOpen(true);
  }, []);

  const handleReversePosition = useCallback((positionId: string) => {
    setPositions((prev) => {
      const target = prev.find((p) => p.id === positionId);
      if (!target) return prev;

      const curAsset = assetsRef.current.find((a) => a.symbol === target.symbol) || selectedAssetRef.current;
      const curPrice = curAsset.currentPrice;
      const reversedSide: OrderSide = target.side === 'long' ? 'short' : 'long';

      // 1. Close current position
      const closed: ClosedTrade = {
        id: `closed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        symbol: target.symbol,
        side: target.side,
        entryPrice: target.entryPrice,
        exitPrice: curPrice,
        amount: target.amount,
        leverage: target.leverage,
        pnl: +target.pnl.toFixed(2),
        pnlPercent: +target.pnlPercent.toFixed(2),
        openTime: target.openTime,
        closeTime: Date.now(),
        exitReason: 'MANUAL_REVERSE',
        gainzAlgoSignal: target.gainzAlgoSignal,
        guardianNote: `Posición invertida a ${reversedSide.toUpperCase()} a precio $${curPrice}`,
      };
      setClosedTrades((hist) => [closed, ...hist]);

      setRealConfig((cfg) => ({
        ...cfg,
        balanceUsdt: +(cfg.balanceUsdt + target.pnl).toFixed(2),
      }));

      // 2. Open new reversed position
      const tpPct = 0.035;
      const slPct = 0.015;
      const tpPrice = reversedSide === 'long'
        ? +(curPrice * (1 + tpPct)).toFixed(curAsset.decimals)
        : +(curPrice * (1 - tpPct)).toFixed(curAsset.decimals);
      const slPrice = reversedSide === 'long'
        ? +(curPrice * (1 - slPct)).toFixed(curAsset.decimals)
        : +(curPrice * (1 + slPct)).toFixed(curAsset.decimals);
      const liqPrice = reversedSide === 'long'
        ? curPrice * (1 - 0.9 / target.leverage)
        : curPrice * (1 + 0.9 / target.leverage);

      const reversedPosition: Position = {
        id: `pos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        symbol: target.symbol,
        side: reversedSide,
        entryPrice: +curPrice.toFixed(curAsset.decimals),
        currentPrice: +curPrice.toFixed(curAsset.decimals),
        amount: target.amount,
        contracts: +(target.amount / (curPrice * target.leverage)).toFixed(4),
        leverage: target.leverage,
        margin: +(target.amount / target.leverage).toFixed(2),
        pnl: 0,
        pnlPercent: 0,
        tp: tpPrice,
        sl: slPrice,
        liquidationPrice: +liqPrice.toFixed(curAsset.decimals),
        openTime: Date.now(),
        gainzAlgoSignal: reversedSide === 'long' ? 'BUY' : 'SELL',
        peakPnlPercent: 0,
        peakPrice: +curPrice.toFixed(curAsset.decimals),
        breakevenLocked: false,
        aiGuardianProtected: true,
      };

      // Route reverse order through connected broker vault
      if (accountModeRef.current === 'real' && realConfigRef.current.isConnected) {
        apiFetch('/api/binance-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            isTestnet: realConfigRef.current.isTestnet,
            symbol: target.symbol,
            side: reversedSide === 'long' ? 'BUY' : 'SELL',
            type: 'MARKET',
            quantity: +(target.amount / (curPrice * target.leverage)).toFixed(4),
            price: curPrice,
          }),
        }).catch((err) => console.warn('Broker real reverse order error:', err));
      }

      if (gainzSettingsRef.current.soundAlerts) {
        playSignalChime(reversedSide === 'long');
      }

      return [reversedPosition, ...prev.filter((p) => p.id !== positionId)];
    });
  }, []);

  const handleCloseAllPositions = useCallback(() => {
    setPositions((prev) => {
      if (prev.length === 0) return prev;
      const now = Date.now();
      let totalPnl = 0;
      const closedList: ClosedTrade[] = [];

      for (const target of prev) {
        totalPnl += target.pnl;
        closedList.push({
          id: `closed-${now}-${Math.random().toString(36).slice(2, 6)}`,
          symbol: target.symbol,
          side: target.side,
          entryPrice: target.entryPrice,
          exitPrice: target.currentPrice,
          amount: target.amount,
          leverage: target.leverage,
          pnl: +target.pnl.toFixed(2),
          pnlPercent: +target.pnlPercent.toFixed(2),
          openTime: target.openTime,
          closeTime: now,
          exitReason: 'MANUAL_PANIC_CLOSE',
          gainzAlgoSignal: target.gainzAlgoSignal,
          guardianNote: 'Cierre total ejecutado manualmente',
        });
      }

      setClosedTrades((hist) => [...closedList, ...hist]);

      // Inform server to close all positions in cloud memory & persistence
      apiFetch('/api/positions/close-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }).catch((err) => console.warn('Cloud close all sync:', err));

      setRealConfig((cfg) => ({
        ...cfg,
        balanceUsdt: +(cfg.balanceUsdt + totalPnl).toFixed(2),
      }));

      return [];
    });
  }, []);

  const handleExecuteGainzSignal = useCallback(
    (signal: GainzSignal) => {
      const allAssets = assetsRef.current;
      const match = allAssets.find((a) => a.symbol === signal.symbol) || selectedAssetRef.current;
      setSelectedAsset(match);

      const isBullish = signal.type.includes('BUY');
      const settings = gainzSettingsRef.current;
      const leverage = settings.defaultLeverage || 10;
      const currentFreeMargin = freeMarginRef.current;
      const riskAmount = (currentFreeMargin * (settings.maxRiskPerTrade || 2)) / 100;
      const margin = Math.max(20, Math.min(currentFreeMargin * 0.25, riskAmount * leverage));

      handleOpenPosition({
        symbol: signal.symbol,
        side: isBullish ? 'long' : 'short',
        orderType: 'market',
        amount: margin * leverage,
        leverage,
        tp: signal.tp2,
        sl: signal.sl,
        gainzSignalType: signal.type,
      });
    },
    [handleOpenPosition]
  );

  // Apply verified real market prices to watchlist, active chart candle, and open positions PnL/Guardian
  const applyLiveMarketPrices = useCallback(
    (prices: Record<string, number>) => {
      if (!prices) return;

      const lookupPrice = (sym: string): number | null => {
        const clean = sym.replace('/', '').toUpperCase();
        const val = prices[sym] ?? prices[clean] ?? prices[`${clean}USDT`];
        return typeof val === 'number' && val > 0 ? val : null;
      };

      setAssets((prevAssets) =>
        prevAssets.map((ast) => {
          const p = lookupPrice(ast.symbol);
          return p !== null ? { ...ast, currentPrice: p } : ast;
        })
      );

      const curAsset = selectedAssetRef.current;
      const activePrice = curAsset ? lookupPrice(curAsset.symbol) : null;

      if (curAsset && activePrice !== null) {
        const formattedPrice = +activePrice.toFixed(curAsset.decimals);
        setSelectedAsset((curr) => ({
          ...curr,
          currentPrice: formattedPrice,
        }));

        // Update active real-time candle bar with genuine market price
        setCandles((prev) => {
          if (prev.length === 0) return prev;
          let intervalSec = 900;
          const tf = timeframeRef.current;
          if (tf === '15s') intervalSec = 15;
          else if (tf === '30s') intervalSec = 30;
          else if (tf === '1m') intervalSec = 60;
          else if (tf === '5m') intervalSec = 300;
          else if (tf === '15m') intervalSec = 900;
          else if (tf === '1h') intervalSec = 3600;
          else if (tf === '4h') intervalSec = 14400;
          else if (tf === '1D') intervalSec = 86400;

          const nowSec = Math.floor(Date.now() / 1000);
          const last = { ...prev[prev.length - 1] };

          if (nowSec - last.time >= intervalSec) {
            const newCandle: Candle = {
              time: last.time + intervalSec,
              open: last.close,
              high: Math.max(last.close, formattedPrice),
              low: Math.min(last.close, formattedPrice),
              close: formattedPrice,
              volume: last.volume,
            };
            return [...prev.slice(1), newCandle];
          } else {
            last.close = formattedPrice;
            if (formattedPrice > last.high) last.high = formattedPrice;
            if (formattedPrice < last.low) last.low = formattedPrice;
            return [...prev.slice(0, -1), last];
          }
        });
      }

      // Live PnL + AI Guardian checks on genuine market ticks
      const currentPositions = positionsRef.current;
      if (currentPositions.length > 0) {
        setPositions((prev) =>
          prev.map((pos) => {
            const p = lookupPrice(pos.symbol);
            if (p === null) return pos;
            const matchingAsset = assetsRef.current.find((a) => a.symbol === pos.symbol) || curAsset;
            const dec = matchingAsset?.decimals ?? 2;
            const newPrice = +p.toFixed(dec);
            const isLong = pos.side === 'long';
            const priceChange = isLong ? newPrice - pos.entryPrice : pos.entryPrice - newPrice;
            const pnlPercent = (priceChange / pos.entryPrice) * pos.leverage * 100;
            const pnl = (pos.amount / pos.leverage) * (pnlPercent / 100);

            const guardianDecision = evaluateAIGuardianPosition(
              pos,
              newPrice,
              gainzSignalRef.current,
              gainzSettingsRef.current
            );

            if (guardianDecision.shouldClose && guardianDecision.exitReason) {
              setTimeout(() => {
                handleClosePosition(pos.id, guardianDecision.exitReason!, guardianDecision.guardianNote);
              }, 10);
            } else {
              if (pos.tp > 0 && ((isLong && newPrice >= pos.tp) || (!isLong && newPrice <= pos.tp))) {
                setTimeout(() => handleClosePosition(pos.id, 'TP2'), 10);
              }
              if (pos.sl > 0 && ((isLong && newPrice <= pos.sl) || (!isLong && newPrice >= pos.sl))) {
                setTimeout(() => handleClosePosition(pos.id, 'SL'), 10);
              }
            }

            let updatedSl = pos.sl;
            let beLocked = pos.breakevenLocked;
            if (guardianDecision.updateBreakeven && !pos.breakevenLocked) {
              beLocked = true;
              updatedSl = isLong
                ? +(pos.entryPrice * 1.0005).toFixed(dec)
                : +(pos.entryPrice * 0.9995).toFixed(dec);
              playGuardianProtectionChime(true);
            }

            return {
              ...pos,
              currentPrice: newPrice,
              sl: updatedSl,
              breakevenLocked: beLocked,
              peakPnlPercent: guardianDecision.newPeakPnl,
              peakPrice: guardianDecision.newPeakPrice,
              pnl: +pnl.toFixed(2),
              pnlPercent: +pnlPercent.toFixed(2),
            };
          })
        );
      }

      // Autonomous auto-trader signal evaluation when active
      const settings = gainzSettingsRef.current;
      const signal = gainzSignalRef.current;
      if (curAsset && settings.autoTraderEnabled && signal && signal.confidence >= settings.minConfidence) {
        const maxAllowed = settings.maxConcurrentTradesPerAsset ?? 3;
        const assetPositions = currentPositions.filter((p) => p.symbol === curAsset.symbol);
        if (assetPositions.length < maxAllowed) {
          handleExecuteGainzSignal(signal);
        }
      }
    },
    [handleClosePosition, handleExecuteGainzSignal]
  );

  // Authenticated Live WebSocket (/ws) + Real-Time Sync Lifecycle
  useEffect(() => {
    if (!authState.authenticated) {
      setLiveWsConnected(false);
      return;
    }

    syncFullSystemState();

    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let isDisposed = false;

    const connectWs = () => {
      if (isDisposed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      try {
        ws = new WebSocket(url);
        ws.onopen = () => {
          if (!isDisposed) setLiveWsConnected(true);
        };
        ws.onmessage = (evt) => {
          if (isDisposed) return;
          try {
            const msg = JSON.parse(evt.data);
            if (msg.type === 'init' && msg.payload) {
              if (msg.payload.state) applyServerSnapshot(msg.payload.state);
              if (msg.payload.prices) applyLiveMarketPrices(msg.payload.prices);
            } else if (msg.type === 'market:tick' && msg.payload?.prices) {
              applyLiveMarketPrices(msg.payload.prices);
            } else if (msg.type === 'state:sync' && msg.payload) {
              applyServerSnapshot(msg.payload);
            } else if (msg.type === 'positions:tick' && msg.payload) {
              if (Array.isArray(msg.payload.positions)) {
                setPositions(msg.payload.positions);
              }
              if (msg.payload.botStatus) {
                setServerBotStatus(msg.payload.botStatus);
              }
            }
          } catch {}
        };
        ws.onclose = () => {
          if (isDisposed) return;
          setLiveWsConnected(false);
          reconnectTimer = setTimeout(connectWs, 2500);
        };
        ws.onerror = () => {
          try { ws?.close(); } catch {}
        };
      } catch {
        setLiveWsConnected(false);
      }
    };

    connectWs();

    // Background fallback sync + genuine market prices every 2.5s
    const pricePollTimer = setInterval(async () => {
      try {
        const res = await fetch('/api/market-prices');
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.prices) {
            applyLiveMarketPrices(data.prices);
          }
        }
      } catch {}
    }, 2500);

    const fallbackStateTimer = setInterval(() => {
      syncFullSystemState();
    }, 12000);

    return () => {
      isDisposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(pricePollTimer);
      clearInterval(fallbackStateTimer);
      try { ws?.close(); } catch {}
    };
  }, [authState.authenticated, syncFullSystemState, applyServerSnapshot, applyLiveMarketPrices]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070a0f] text-slate-200 flex items-center justify-center font-mono">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl border-2 border-[#00e676] border-t-transparent animate-spin mx-auto" />
          <div className="text-xs tracking-widest text-[#00e676] uppercase font-bold">
            Verificando sesión segura en el servidor...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070a0f] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Password-Protected Vault Authentication Modal */}
      <HackerAuthModal
        isOpen={!authState.authenticated}
        isInitialized={authState.initialized}
        hasEnvOverride={authState.hasEnvOverride}
        onSuccess={(userData) => {
          setAuthState((prev) => ({
            ...prev,
            initialized: true,
            authenticated: true,
            user: userData,
          }));
        }}
      />

      {/* Top Professional Header */}
      <Header
        accountMode={accountMode}
        onToggleAccountMode={(mode) => {
          setAccountMode(mode);
          localStorage.setItem('gainz_account_mode', mode);
          apiFetch('/api/save-account-mode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accountMode: mode }),
          }).catch(console.warn);
        }}
        accountStats={accountStats}
        gainzSettings={gainzSettings}
        onUpdateGainzSettings={handleSaveGainzSettings}
        realConfig={realConfig}
        serverBotStatus={serverBotStatus}
        authUser={authState.user}
        liveWsConnected={liveWsConnected}
        onLogout={handleLogout}
        onOpenPasswordModal={() => setPasswordModalOpen(true)}
        onOpenRealModal={() => setRealModalOpen(true)}
        onOpenWalletModal={() => setWalletModalOpen(true)}
        onOpenWalletWithTab={handleOpenWalletWithTab}
        onOpenAnalyticsModal={() => setAnalyticsModalOpen(true)}
        onOpenSettingsModal={() => setSettingsModalOpen(true)}
        onOpenCopilotModal={() => setCopilotModalOpen(true)}
      />

      {/* Main Container with Desktop Vertical Sidebar & Mobile Bottom Nav */}
      <div className="flex-1 flex flex-col md:flex-row w-full max-w-[1920px] mx-auto pb-20 md:pb-0">
        {/* Desktop Vertical Sidebar Slider Nav (3D Glassmorphism) */}
        <aside className="hidden md:flex flex-col w-64 bg-[#0a0e17]/95 border-r border-slate-800/80 p-4 backdrop-blur-xl shrink-0 sticky top-0 h-[calc(100vh-65px)] select-none justify-between">
          <div className="space-y-6">
            <div className="px-2 pt-2">
              <div className="text-[10px] tracking-widest text-emerald-400 font-mono font-bold uppercase flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                PRO EXCHANGE & WALLET
              </div>
              <h2 className="text-sm font-black text-white font-['JetBrains_Mono'] mt-1">
                GAINZALGO V2 SYSTEM
              </h2>
            </div>

            <nav className="space-y-1.5">
              <button
                onClick={() => setActiveWorkspaceTab('trading')}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold font-mono transition shadow-lg ${
                  activeWorkspaceTab === 'trading'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black shadow-emerald-500/25 font-extrabold translate-x-1'
                    : 'text-slate-400 hover:text-white bg-slate-900/60 hover:bg-slate-800/80'
                }`}
              >
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>Terminal de Trading</span>
              </button>

              <button
                onClick={() => setActiveWorkspaceTab('wallet')}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold font-mono transition shadow-lg ${
                  activeWorkspaceTab === 'wallet'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-amber-500/25 font-extrabold translate-x-1'
                    : 'text-slate-400 hover:text-white bg-slate-900/60 hover:bg-slate-800/80'
                }`}
              >
                <Wallet className="w-4 h-4 shrink-0" />
                <span>Billetera Real & Tokens</span>
              </button>

              <button
                onClick={() => setActiveWorkspaceTab('scanner')}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold font-mono transition shadow-lg ${
                  activeWorkspaceTab === 'scanner'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-black shadow-cyan-500/25 font-extrabold translate-x-1'
                    : 'text-slate-400 hover:text-white bg-slate-900/60 hover:bg-slate-800/80'
                }`}
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span>Scanner GainzAlgo IA</span>
              </button>

              <button
                onClick={() => setActiveWorkspaceTab('analytics')}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold font-mono transition shadow-lg ${
                  activeWorkspaceTab === 'analytics'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-purple-500/25 font-extrabold translate-x-1'
                    : 'text-slate-400 hover:text-white bg-slate-900/60 hover:bg-slate-800/80'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0 text-purple-200" />
                <span>Analíticas & Historial</span>
              </button>
            </nav>
          </div>

          {/* Sidebar Quick Card */}
          <div className="bg-[#0f141c] border border-slate-800/80 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-400">Modo Cuenta:</span>
              <span className={`font-bold uppercase ${accountMode === 'real' ? 'text-amber-400' : 'text-emerald-400'}`}>
                {accountMode}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-400">Balance USDT:</span>
              <span className="font-bold text-white font-mono">
                ${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-800 flex gap-2">
              <button
                onClick={() => {
                  setWalletInitialTab('deposit');
                  setActiveWorkspaceTab('wallet');
                }}
                className="flex-1 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-[#00e676] text-[10px] font-bold font-mono border border-emerald-500/30 transition"
              >
                Depositar
              </button>
              <button
                onClick={() => {
                  setWalletInitialTab('withdraw');
                  setActiveWorkspaceTab('wallet');
                }}
                className="flex-1 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 text-[10px] font-bold font-mono border border-amber-500/30 transition"
              >
                Retirar
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-3 sm:p-5 space-y-4 max-w-full overflow-x-hidden">
          {activeWorkspaceTab === 'trading' && (
            <div className="space-y-4 animate-fadeIn">
              {(!realConfig.isConnected || currentBalance <= 0) && (
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#0f141c] to-emerald-500/10 border border-amber-500/40 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 shrink-0">
                      <KeyRound className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-black text-white font-['JetBrains_Mono'] uppercase tracking-wide">
                          {!realConfig.isConnected
                            ? 'CONEXIÓN API REAL REQUERIDA PARA OPERAR'
                            : 'CUENTA REAL ACTIVA — SALDO DISPONIBLE: $0.00 USDT'}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono font-bold">
                          100% DINERO REAL
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                        {!realConfig.isConnected
                          ? 'El sistema opera exclusivamente con capital legítimo ($0.00 USDT iniciales). Vincula tu API oficial de Binance (HMAC SHA-256) o verifica un depósito on-chain mediante TXID real en BSC, TRON o Ethereum para habilitar operaciones.'
                          : 'Tu cuenta real está conectada con saldo en $0.00 USDT. Sincroniza fondos desde tu cuenta Binance conectada o verifica un depósito blockchain con TXID real para iniciar operaciones.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {!realConfig.isConnected && (
                      <button
                        type="button"
                        onClick={() => setRealModalOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-extrabold text-xs font-mono shadow-lg shadow-amber-500/20 flex items-center gap-2 transition"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>Conectar API Binance</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenWalletWithTab('deposit')}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-extrabold text-xs font-mono shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition"
                    >
                      <ArrowDownLeft className="w-4 h-4" />
                      <span>Depositar / Verificar TXID Real</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Main Candlestick Chart Area (8 Cols) */}
              <div className="lg:col-span-8 flex flex-col gap-4">
                <TradingChart
                  asset={selectedAsset}
                  candles={candles}
                  timeframe={timeframe}
                  onChangeTimeframe={(tf) => setTimeframe(tf)}
                  gainzSignal={gainzSignal}
                  gainzSettings={gainzSettings}
                  orderBlocks={orderBlocks}
                  activePositions={positions}
                  onExecuteSignal={handleExecuteGainzSignal}
                  onClosePosition={handleClosePosition}
                  onPartialClose={handlePartialClose}
                  onMoveToBreakeven={handleMoveToBreakeven}
                />

                <PositionsAndOrdersTable
                  positions={positions}
                  limitOrders={limitOrders}
                  closedTrades={closedTrades}
                  accountStats={accountStats}
                  gainzSettings={gainzSettings}
                  realConfig={realConfig}
                  onOpenRealModal={() => setRealModalOpen(true)}
                  onClosePosition={handleClosePosition}
                  onPartialClose={handlePartialClose}
                  onMoveToBreakeven={handleMoveToBreakeven}
                  onReversePosition={handleReversePosition}
                  onCloseAllPositions={handleCloseAllPositions}
                  onOpenWithdrawProfit={handleOpenWithdrawProfit}
                  onCancelLimitOrder={(id) =>
                    setLimitOrders((prev) => prev.filter((o) => o.id !== id))
                  }
                />
              </div>

              {/* Right Column: Order Ticket & Scanner (4 Cols) */}
              <div className="lg:col-span-4 flex flex-col gap-4">
                <OrderExecutionPanel
                  asset={selectedAsset}
                  currentPrice={selectedAsset.currentPrice}
                  freeMargin={freeMargin}
                  currentBalance={currentBalance}
                  accountMode={accountMode}
                  gainzSignal={gainzSignal}
                  gainzSettings={gainzSettings}
                  onOpenPosition={handleOpenPosition}
                  onOpenWalletModal={() => handleOpenWalletWithTab('deposit')}
                />

                <div className="h-[460px]">
                  <GainzAlgoScanner
                    assets={assets}
                    selectedAsset={selectedAsset}
                    onSelectAsset={(ast) => setSelectedAsset(ast)}
                    scannerSignals={scannerSignals}
                    gainzSettings={gainzSettings}
                    onUpdateSettings={handleSaveGainzSettings}
                    onExecuteSignal={handleExecuteGainzSignal}
                  />
                </div>
              </div>
              </div>
            </div>
          )}

          {activeWorkspaceTab === 'scanner' && (
            <div className="max-w-4xl mx-auto py-4 animate-fadeIn">
              <div className="h-[650px] bg-[#0f141c] border border-slate-800 rounded-3xl p-4 shadow-2xl">
                <GainzAlgoScanner
                  assets={assets}
                  selectedAsset={selectedAsset}
                  onSelectAsset={(ast) => {
                    setSelectedAsset(ast);
                    setActiveWorkspaceTab('trading');
                  }}
                  scannerSignals={scannerSignals}
                  gainzSettings={gainzSettings}
                  onUpdateSettings={handleSaveGainzSettings}
                  onExecuteSignal={(sig) => {
                    handleExecuteGainzSignal(sig);
                    setActiveWorkspaceTab('trading');
                  }}
                />
              </div>
            </div>
          )}

          {activeWorkspaceTab === 'wallet' && (
            <div className="animate-fadeIn">
              <WalletModal
                isOpen={true}
                onClose={() => setActiveWorkspaceTab('trading')}
                accountMode={accountMode}
                currentBalance={currentBalance}
                onUpdateBalance={(newBal) => {
                  if (accountMode === 'real') {
                    setRealConfig((prev) => ({ ...prev, balanceUsdt: newBal }));
                  }
                }}
                initialTab={walletInitialTab}
                initialAmount={walletInitialAmount}
                realConfig={realConfig}
                isEmbedded={true}
              />
            </div>
          )}

          {activeWorkspaceTab === 'analytics' && (
            <div className="animate-fadeIn">
              <AnalyticsModal
                isOpen={true}
                onClose={() => setActiveWorkspaceTab('trading')}
                accountStats={accountStats}
                closedTrades={closedTrades}
                activePositions={positions}
                isEmbedded={true}
              />
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (fixed bottom-0) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#090d14]/95 backdrop-blur-xl border-t border-slate-800 p-2 grid grid-cols-4 gap-1 shadow-2xl select-none">
        <button
          onClick={() => setActiveWorkspaceTab('trading')}
          className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl text-[10px] font-bold font-mono transition ${
            activeWorkspaceTab === 'trading'
              ? 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-5 h-5 mb-1" />
          <span>Terminal</span>
        </button>

        <button
          onClick={() => setActiveWorkspaceTab('wallet')}
          className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl text-[10px] font-bold font-mono transition ${
            activeWorkspaceTab === 'wallet'
              ? 'text-amber-400 bg-amber-500/15 border border-amber-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Wallet className="w-5 h-5 mb-1" />
          <span>Billetera</span>
        </button>

        <button
          onClick={() => setActiveWorkspaceTab('scanner')}
          className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl text-[10px] font-bold font-mono transition ${
            activeWorkspaceTab === 'scanner'
              ? 'text-cyan-400 bg-cyan-500/15 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Zap className="w-5 h-5 mb-1" />
          <span>Scanner</span>
        </button>

        <button
          onClick={() => setActiveWorkspaceTab('analytics')}
          className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl text-[10px] font-bold font-mono transition ${
            activeWorkspaceTab === 'analytics'
              ? 'text-purple-400 bg-purple-500/15 border border-purple-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <BarChart3 className="w-5 h-5 mb-1" />
          <span>Analíticas</span>
        </button>
      </div>

      {/* Modals */}
      <RealAccountModal
        isOpen={realModalOpen}
        onClose={() => setRealModalOpen(false)}
        config={realConfig}
        onSaveConfig={(updated) =>
          setRealConfig((prev) => ({ ...prev, ...updated }))
        }
        onSwitchToReal={() => setAccountMode('real')}
        onOpenWallet={() => {
          setWalletInitialTab('deposit');
          setWalletInitialAmount('');
          setWalletModalOpen(true);
        }}
      />

      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        accountMode={accountMode}
        currentBalance={currentBalance}
        initialTab={walletInitialTab}
        initialAmount={walletInitialAmount}
        realConfig={realConfig}
        onOpenRealModal={() => setRealModalOpen(true)}
        onUpdateBalance={(newBal) => {
          // Deposit or token redemption is credited from server-verified operations
          setRealConfig((cfg) => ({ ...cfg, balanceUsdt: newBal }));
          setAccountMode('real');
          localStorage.setItem('gainz_account_mode', 'real');
          apiFetch('/api/save-account-mode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accountMode: 'real' }),
          }).catch(console.warn);

          if (gainzSettings.autoStartOnFundsDetected !== false && newBal > 0) {
            setGainzSettings((s) => ({ ...s, autoTraderEnabled: true }));
            apiFetch('/api/bot/toggle', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ autoTraderEnabled: true }),
            }).catch(console.warn);
            setFundsAutoStartAlert({
              amount: newBal,
              message: `⚡ ¡Fondos detectados ($${newBal.toLocaleString()} USDT)! Cuenta Real activada y Bot GainzAlgo V2 operando automáticamente 24/7 en el servidor.`,
            });
            playGuardianProtectionChime(true);
            setTimeout(() => setFundsAutoStartAlert(null), 8000);
          }
        }}
      />

      <ChangePasswordModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        username={authState.user?.username || 'Trader'}
      />

      <GainzAlgoSettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        settings={gainzSettings}
        onSaveSettings={handleSaveGainzSettings}
      />

      <GainzAlgoCopilotModal
        isOpen={copilotModalOpen}
        onClose={() => setCopilotModalOpen(false)}
        asset={selectedAsset}
        timeframe={timeframe}
        gainzSignal={gainzSignal}
        onExecuteSignal={handleExecuteGainzSignal}
      />

      <AnalyticsModal
        isOpen={analyticsModalOpen}
        onClose={() => setAnalyticsModalOpen(false)}
        accountStats={accountStats}
        closedTrades={closedTrades}
        activePositions={positions}
      />

      {/* AI Guardian Live Floating Alert Toast */}
      {guardianAlert && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#0f141c]/95 border border-slate-700/80 backdrop-blur-md rounded-2xl p-4 shadow-2xl animate-bounce-short">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl ${
                  guardianAlert.pnl >= 0
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}
              >
                {guardianAlert.pnl >= 0 ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-amber-400" />
                )}
              </div>
              <div>
                <div className="text-[11px] font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5 font-['JetBrains_Mono']">
                  <span>AI GUARDIAN V2</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-black ${
                      guardianAlert.pnl >= 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {guardianAlert.reason === 'AI_GUARDIAN_PROFIT_LOCK'
                      ? 'GANANCIA ASEGURADA'
                      : guardianAlert.reason === 'AI_GUARDIAN_LOSS_SHIELD'
                      ? 'ESCUDO ANTI-PÉRDIDA'
                      : 'GIRO DETECTADO'}
                  </span>
                </div>
                <div className="text-xs font-mono font-bold mt-0.5">
                  {guardianAlert.symbol} ({guardianAlert.side.toUpperCase()}):{' '}
                  <span
                    className={
                      guardianAlert.pnl >= 0 ? 'text-emerald-400' : 'text-amber-400'
                    }
                  >
                    {guardianAlert.pnl >= 0 ? '+' : ''}${guardianAlert.pnl.toFixed(2)}{' '}
                    ({guardianAlert.pnl >= 0 ? '+' : ''}
                    {guardianAlert.pnlPercent.toFixed(2)}%)
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setGuardianAlert(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="text-[11px] text-slate-300 mt-2.5 bg-[#090d14] p-2.5 rounded-xl border border-slate-800/80 font-mono">
            {guardianAlert.note}
          </div>
        </div>
      )}

      {/* Funds Auto-Start Trading Notification Toast */}
      {fundsAutoStartAlert && (
        <div className="fixed top-20 right-6 z-50 max-w-md w-full bg-gradient-to-r from-[#0c1e15] to-[#0a1526] border border-emerald-500/50 backdrop-blur-md rounded-2xl p-4 shadow-2xl shadow-emerald-950/50 animate-bounce-short">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                <Zap className="w-5 h-5 text-emerald-400 fill-current animate-pulse" />
              </div>
              <div>
                <div className="text-[11px] font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5 font-mono">
                  <span>AUTO-TRADER GAINZALGO ACTIVADO</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    OPERANDO
                  </span>
                </div>
                <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                  {fundsAutoStartAlert.message}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleSaveGainzSettings({ autoTraderEnabled: false });
                      setFundsAutoStartAlert(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[10px] font-mono font-bold transition flex items-center gap-1"
                  >
                    <span>Pausar / Desactivar Bot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFundsAutoStartAlert(null)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-[10px] font-mono transition"
                  >
                    Entendido
                  </button>
                </div>
              </div>
            </div>
            <button
              onClick={() => setFundsAutoStartAlert(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/60 shrink-0 ml-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
