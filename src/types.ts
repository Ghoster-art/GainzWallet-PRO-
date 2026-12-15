export type AccountMode = 'real';

export type OrderType = 'market' | 'limit' | 'stop_market';

export type OrderSide = 'long' | 'short';

export type Timeframe = '15s' | '30s' | '1m' | '5m' | '15m' | '1h' | '4h' | '1D';

export type GainzSignalType = 'STRONG_BUY' | 'BUY' | 'SELL' | 'STRONG_SELL' | 'NEUTRAL';

export type AlgorithmSensitivity = 'scalping' | 'day' | 'swing';

export interface Candle {
  time: number; // Unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface GainzSignal {
  id: string;
  symbol: string;
  timeframe: Timeframe;
  type: GainzSignalType;
  price: number;
  timestamp: number;
  tp1: number;
  tp2: number;
  tp3: number;
  sl: number;
  confidence: number; // 0 to 100
  riskRewardRatio: string; // e.g. "1:3.2"
  rationale: string;
  indicators: {
    rsi: number;
    trendCloud: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    volumeDelta: 'HIGH_BUYING' | 'HIGH_SELLING' | 'BALANCED';
    squeezeStatus: 'EXPANSION' | 'SQUEEZE' | 'REVERSAL';
    orderBlockLevel?: number;
  };
}

export interface OrderBlockZone {
  id: string;
  type: 'BULLISH_DEMAND' | 'BEARISH_SUPPLY';
  high: number;
  low: number;
  timeframe: Timeframe;
  isMitigated: boolean;
}

export interface Position {
  id: string;
  symbol: string;
  side: OrderSide;
  entryPrice: number;
  currentPrice: number;
  amount: number; // in USDT or units
  contracts: number;
  leverage: number;
  margin: number;
  pnl: number;
  pnlPercent: number;
  tp: number;
  sl: number;
  liquidationPrice: number;
  openTime: number;
  gainzAlgoSignal?: GainzSignalType;
  trailingStopActive?: boolean;
  peakPnlPercent?: number;
  peakPrice?: number;
  breakevenLocked?: boolean;
  aiGuardianProtected?: boolean;
  trailingStopPrice?: number;
}

export interface LimitOrder {
  id: string;
  symbol: string;
  side: OrderSide;
  type: OrderType;
  price: number;
  amount: number;
  leverage: number;
  margin: number;
  tp: number;
  sl: number;
  createdTime: number;
}

export interface ClosedTrade {
  id: string;
  symbol: string;
  side: OrderSide;
  entryPrice: number;
  exitPrice: number;
  amount: number;
  leverage: number;
  pnl: number;
  pnlPercent: number;
  openTime: number;
  closeTime: number;
  exitReason: 
    | 'TP1' 
    | 'TP2' 
    | 'TP3' 
    | 'SL' 
    | 'MARKET_CLOSE' 
    | 'MANUAL_REVERSE'
    | 'MANUAL_PANIC_CLOSE'
    | 'LIQUIDATION' 
    | 'TRAILING_STOP'
    | 'AI_GUARDIAN_PROFIT_LOCK'
    | 'AI_GUARDIAN_LOSS_SHIELD'
    | 'AI_GUARDIAN_REVERSAL_EXIT'
    | 'AI_GUARDIAN_MOMENTUM_REVERSAL';
  gainzAlgoSignal?: GainzSignalType;
  guardianNote?: string;
}

export interface MarketAsset {
  symbol: string;
  name: string;
  category: 'crypto' | 'forex' | 'indices' | 'commodities';
  basePrice: number;
  currentPrice: number;
  priceChange24h: number; // percentage
  high24h: number;
  low24h: number;
  volume24h: string;
  decimals: number;
  tickSize: number;
}

export type GuardianMode = 'ultra_defensive' | 'smart_trailing' | 'swing';

export interface GainzAlgoSettings {
  sensitivity: AlgorithmSensitivity;
  showSignals: boolean;
  showCloud: boolean;
  showOrderBlocks: boolean;
  showTargets: boolean;
  showVolumeDelta: boolean;
  soundAlerts: boolean;
  autoTraderEnabled: boolean;
  autoStartOnFundsDetected?: boolean; // When balance/funds are detected, automatically begin operating/trading
  minConfidence: number; // e.g. 85
  maxRiskPerTrade: number; // percentage e.g. 2%
  defaultLeverage: number;
  // Multi-Buy & DCA Basket Parameters
  maxConcurrentTradesPerAsset: number; // e.g. 3
  autoDcaEnabled: boolean;
  dcaGridStepPercent: number; // e.g. 1.5%
  basketTakeProfitPercent: number; // e.g. 3.0%
  basketStopLossPercent: number; // e.g. 2.0%
  // Advanced AI Guardian
  aiGuardianEnabled: boolean;
  aiGuardianMode: GuardianMode;
  aiMicroLossShield: boolean;
  aiBreakevenThreshold: number; // % profit to trigger Breakeven lock, e.g. 0.8%
  aiMaxGivebackPercent: number; // % profit giveback allowed before auto-closing, e.g. 25%
}

export interface RealAccountConfig {
  exchange: 'binance' | 'binance_us' | 'mexc' | 'gateio' | 'bybit' | 'kucoin' | 'mt5';
  apiKey: string;
  apiSecret: string;
  maskedApiKey?: string;
  hasApiKey?: boolean;
  hasApiSecret?: boolean;
  apiBaseUrl?: string;
  passphrase?: string;
  isTestnet: boolean;
  isConnected: boolean;
  balanceUsdt: number;
  totalDeposited?: number;
  dailyMaxLossPercent: number;
  requireConfirmation: boolean;
  lastSyncTime?: string;
}

export interface AccountStats {
  initialBalance: number;
  currentBalance: number;
  equity: number;
  usedMargin: number;
  freeMargin: number;
  totalPnl: number;
  winRate: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  profitFactor: number;
  maxDrawdown: number;
}

export interface WalletTransaction {
  id: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  network: string;
  destinationAddress: string;
  txHash: string;
  status: 'COMPLETED' | 'PENDING';
  timestamp: number;
  fee: number;
  explorerUrl?: string;
  source?: 'binance_direct' | 'binance_pay' | 'blockchain_transfer' | 'webhook_token' | 'other_exchange' | 'bank_transfer' | 'token_transfer';
  tokenSymbol?: string;
  note?: string;
}

export interface WalletTokenInfo {
  depositToken: string;
  webhookUrl: string;
  binancePayId: string;
  gainzTokenBalance: number;
  assignedAddresses: {
    trc20: string;
    bep20: string;
    erc20: string;
    sol: string;
    btc: string;
  };
}

export interface SystemTokenItem {
  tokenId: string;
  creatorWallet?: string;
  targetWallet?: string;
  amount: number;
  status: 'ACTIVE' | 'REDEEMED' | 'TRANSFERRED_TO_WALLET';
  createdAt: number;
  redeemedAt?: number;
  redeemedTxHash?: string;
  network?: string;
  note?: string;
  explorerUrl?: string;
}

export interface ReceivingWallets {
  bep20: string;
  erc20: string;
  trc20: string;
  sol: string;
}

export interface ServerBotStatus {
  isRunning: boolean;
  lastTickTime: number;
  totalTradesExecuted: number;
  totalBotPnl: number;
  activePositionsCount: number;
  lastLog: string;
  serverUptimeSeconds: number;
  activePairs: string[];
}

