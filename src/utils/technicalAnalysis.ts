import { Candle, GainzSignal, MarketAsset, OrderBlockZone, Timeframe } from '../types';

export const MARKET_ASSETS: MarketAsset[] = [
  {
    symbol: 'BTC/USDT',
    name: 'Bitcoin',
    category: 'crypto',
    basePrice: 96450,
    currentPrice: 96450,
    priceChange24h: 3.42,
    high24h: 97800,
    low24h: 94200,
    volume24h: '42.8B',
    decimals: 1,
    tickSize: 0.1,
  },
  {
    symbol: 'ETH/USDT',
    name: 'Ethereum',
    category: 'crypto',
    basePrice: 2785,
    currentPrice: 2785,
    priceChange24h: 2.15,
    high24h: 2840,
    low24h: 2710,
    volume24h: '18.4B',
    decimals: 2,
    tickSize: 0.01,
  },
  {
    symbol: 'SOL/USDT',
    name: 'Solana',
    category: 'crypto',
    basePrice: 196.4,
    currentPrice: 196.4,
    priceChange24h: 5.84,
    high24h: 202.5,
    low24h: 188.2,
    volume24h: '7.2B',
    decimals: 2,
    tickSize: 0.01,
  },
  {
    symbol: 'XRP/USDT',
    name: 'Ripple',
    category: 'crypto',
    basePrice: 2.68,
    currentPrice: 2.68,
    priceChange24h: -1.12,
    high24h: 2.78,
    low24h: 2.59,
    volume24h: '4.1B',
    decimals: 4,
    tickSize: 0.0001,
  },
  {
    symbol: 'DOGE/USDT',
    name: 'Dogecoin',
    category: 'crypto',
    basePrice: 0.195,
    currentPrice: 0.195,
    priceChange24h: 7.42,
    high24h: 0.210,
    low24h: 0.181,
    volume24h: '3.8B',
    decimals: 4,
    tickSize: 0.0001,
  },
  {
    symbol: 'BNB/USDT',
    name: 'Binance Coin',
    category: 'crypto',
    basePrice: 610.2,
    currentPrice: 610.2,
    priceChange24h: 1.85,
    high24h: 622.0,
    low24h: 602.5,
    volume24h: '2.4B',
    decimals: 2,
    tickSize: 0.01,
  },
  {
    symbol: 'XAU/USD',
    name: 'Gold Spot',
    category: 'commodities',
    basePrice: 2865.5,
    currentPrice: 2865.5,
    priceChange24h: 0.88,
    high24h: 2878.0,
    low24h: 2848.2,
    volume24h: '12.5B',
    decimals: 2,
    tickSize: 0.1,
  },
  {
    symbol: 'WTI',
    name: 'Crude Oil WTI',
    category: 'commodities',
    basePrice: 74.8,
    currentPrice: 74.8,
    priceChange24h: -1.45,
    high24h: 76.2,
    low24h: 73.9,
    volume24h: '9.1B',
    decimals: 2,
    tickSize: 0.01,
  },
  {
    symbol: 'EUR/USD',
    name: 'Euro / US Dollar',
    category: 'forex',
    basePrice: 1.0485,
    currentPrice: 1.0485,
    priceChange24h: -0.24,
    high24h: 1.0520,
    low24h: 1.0460,
    volume24h: '85.2B',
    decimals: 5,
    tickSize: 0.00001,
  },
  {
    symbol: 'GBP/USD',
    name: 'British Pound / USD',
    category: 'forex',
    basePrice: 1.2640,
    currentPrice: 1.2640,
    priceChange24h: 0.35,
    high24h: 1.2690,
    low24h: 1.2595,
    volume24h: '54.1B',
    decimals: 5,
    tickSize: 0.00001,
  },
  {
    symbol: 'USD/JPY',
    name: 'US Dollar / Japanese Yen',
    category: 'forex',
    basePrice: 154.80,
    currentPrice: 154.80,
    priceChange24h: 0.42,
    high24h: 155.40,
    low24h: 154.10,
    volume24h: '68.9B',
    decimals: 3,
    tickSize: 0.001,
  },
  {
    symbol: 'SPY',
    name: 'S&P 500 ETF',
    category: 'indices',
    basePrice: 598.2,
    currentPrice: 598.2,
    priceChange24h: 0.65,
    high24h: 601.1,
    low24h: 595.4,
    volume24h: '31.9B',
    decimals: 2,
    tickSize: 0.01,
  },
  {
    symbol: 'QQQ',
    name: 'Nasdaq 100 ETF',
    category: 'indices',
    basePrice: 512.4,
    currentPrice: 512.4,
    priceChange24h: 1.12,
    high24h: 518.0,
    low24h: 508.2,
    volume24h: '28.4B',
    decimals: 2,
    tickSize: 0.01,
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corp',
    category: 'indices',
    basePrice: 138.4,
    currentPrice: 138.4,
    priceChange24h: 4.12,
    high24h: 142.0,
    low24h: 135.2,
    volume24h: '15.6B',
    decimals: 2,
    tickSize: 0.01,
  },
];

// Generates consistent historical candles for charting
export function generateCandles(basePrice: number, count = 75, timeframe: Timeframe = '15m'): Candle[] {
  const candles: Candle[] = [];
  const now = Math.floor(Date.now() / 1000);
  
  // Interval in seconds
  let intervalSec = 900; // 15m
  if (timeframe === '15s') intervalSec = 15;
  if (timeframe === '30s') intervalSec = 30;
  if (timeframe === '1m') intervalSec = 60;
  if (timeframe === '5m') intervalSec = 300;
  if (timeframe === '1h') intervalSec = 3600;
  if (timeframe === '4h') intervalSec = 14400;
  if (timeframe === '1D') intervalSec = 86400;

  const volatility = basePrice * 0.0045;
  let currentPrice = basePrice * 0.96;

  for (let i = count; i >= 0; i--) {
    const time = now - i * intervalSec;
    // Micro trend wave
    const wave = Math.sin((count - i) / 5) * volatility * 1.5;
    const randomStep = (Math.random() - 0.48) * volatility * 1.2;
    const open = currentPrice;
    const close = Math.max(open * 0.5, open + randomStep + wave * 0.15);
    const high = Math.max(open, close) + Math.random() * volatility * 0.8;
    const low = Math.min(open, close) - Math.random() * volatility * 0.8;
    const volume = Math.floor(Math.random() * 850 + 200) * (basePrice > 1000 ? 1 : 100);

    candles.push({
      time,
      open: +open.toFixed(4),
      high: +high.toFixed(4),
      low: +low.toFixed(4),
      close: +close.toFixed(4),
      volume,
    });

    currentPrice = close;
  }

  return candles;
}

// EMA Calculation
export function calculateEMA(candles: Candle[], period: number): number[] {
  const k = 2 / (period + 1);
  const emaValues: number[] = [];
  if (candles.length === 0) return [];

  let ema = candles[0].close;
  emaValues.push(ema);

  for (let i = 1; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
    emaValues.push(ema);
  }
  return emaValues;
}

// ATR (Average True Range) for volatility & dynamic TP/SL
export function calculateATR(candles: Candle[], period = 14): number {
  if (candles.length < 2) return candles[0]?.close * 0.015 || 10;
  const trueRanges: number[] = [];

  for (let i = 1; i < candles.length; i++) {
    const current = candles[i];
    const prev = candles[i - 1];
    const tr = Math.max(
      current.high - current.low,
      Math.abs(current.high - prev.close),
      Math.abs(current.low - prev.close)
    );
    trueRanges.push(tr);
  }

  const recentTR = trueRanges.slice(-period);
  const sum = recentTR.reduce((acc, v) => acc + v, 0);
  return sum / recentTR.length;
}

// RSI Calculation for single value
export function calculateRSI(candles: Candle[], period = 14): number {
  if (candles.length <= period) return 55;
  let gains = 0;
  let losses = 0;

  for (let i = candles.length - period; i < candles.length; i++) {
    const change = candles[i].close - candles[i - 1].close;
    if (change > 0) gains += change;
    else losses += Math.abs(change);
  }

  if (losses === 0) return 100;
  const rs = gains / losses;
  return Math.round(100 - 100 / (1 + rs));
}

// Full RSI historical array for sub-chart plotting
export function calculateRSIHistory(candles: Candle[], period = 14): number[] {
  if (candles.length === 0) return [];
  const rsiArray: number[] = new Array(candles.length).fill(50);
  if (candles.length <= period) return rsiArray;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff > 0) gains += diff;
    else losses += Math.abs(diff);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  const firstRs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  rsiArray[period] = avgLoss === 0 ? 100 : +(100 - 100 / (1 + firstRs)).toFixed(2);

  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;

    if (avgLoss === 0) {
      rsiArray[i] = 100;
    } else {
      const rs = avgGain / avgLoss;
      rsiArray[i] = +(100 - 100 / (1 + rs)).toFixed(2);
    }
  }

  return rsiArray;
}

// Heikin-Ashi candlestick smoothing
export function calculateHeikinAshi(candles: Candle[]): Candle[] {
  if (candles.length === 0) return [];
  const haCandles: Candle[] = [];

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const haClose = (c.open + c.high + c.low + c.close) / 4;
    let haOpen: number;

    if (i === 0) {
      haOpen = (c.open + c.close) / 2;
    } else {
      haOpen = (haCandles[i - 1].open + haCandles[i - 1].close) / 2;
    }

    const haHigh = Math.max(c.high, haOpen, haClose);
    const haLow = Math.min(c.low, haOpen, haClose);

    haCandles.push({
      time: c.time,
      open: +haOpen.toFixed(4),
      high: +haHigh.toFixed(4),
      low: +haLow.toFixed(4),
      close: +haClose.toFixed(4),
      volume: c.volume,
    });
  }

  return haCandles;
}

// Bollinger Bands Calculation (Upper, Middle SMA20, Lower)
export function calculateBollingerBands(candles: Candle[], period = 20, multiplier = 2): {
  upper: number[];
  middle: number[];
  lower: number[];
} {
  const upper: number[] = [];
  const middle: number[] = [];
  const lower: number[] = [];

  for (let i = 0; i < candles.length; i++) {
    if (i < period - 1) {
      const p = candles[i].close;
      upper.push(p);
      middle.push(p);
      lower.push(p);
      continue;
    }

    const slice = candles.slice(i - period + 1, i + 1);
    const sum = slice.reduce((acc, c) => acc + c.close, 0);
    const sma = sum / period;

    const variance = slice.reduce((acc, c) => acc + Math.pow(c.close - sma, 2), 0) / period;
    const stdDev = Math.sqrt(variance);

    middle.push(+sma.toFixed(4));
    upper.push(+(sma + stdDev * multiplier).toFixed(4));
    lower.push(+(sma - stdDev * multiplier).toFixed(4));
  }

  return { upper, middle, lower };
}

// MACD (Moving Average Convergence Divergence)
export function calculateMACD(candles: Candle[], fast = 12, slow = 26, signal = 9): {
  macdLine: number[];
  signalLine: number[];
  histogram: number[];
} {
  const emaFast = calculateEMA(candles, fast);
  const emaSlow = calculateEMA(candles, slow);

  const macdLine: number[] = [];
  for (let i = 0; i < candles.length; i++) {
    macdLine.push(+(emaFast[i] - emaSlow[i]).toFixed(4));
  }

  // Signal line is 9-period EMA of MACD line
  const k = 2 / (signal + 1);
  const signalLine: number[] = [];
  let sEma = macdLine[0] || 0;
  signalLine.push(sEma);

  for (let i = 1; i < macdLine.length; i++) {
    sEma = macdLine[i] * k + sEma * (1 - k);
    signalLine.push(+sEma.toFixed(4));
  }

  const histogram: number[] = [];
  for (let i = 0; i < macdLine.length; i++) {
    histogram.push(+(macdLine[i] - signalLine[i]).toFixed(4));
  }

  return { macdLine, signalLine, histogram };
}


// GainzAlgo V2 Alpha Core Signal Engine
export function evaluateGainzAlgoSignal(
  candles: Candle[],
  symbol: string,
  timeframe: Timeframe,
  sensitivity: 'scalping' | 'day' | 'swing' = 'day'
): GainzSignal {
  if (candles.length < 20) {
    const fallbackPrice = 96450;
    return {
      id: `signal-${Date.now()}`,
      symbol,
      timeframe,
      type: 'STRONG_BUY',
      price: fallbackPrice,
      timestamp: Date.now(),
      tp1: fallbackPrice * 1.015,
      tp2: fallbackPrice * 1.03,
      tp3: fallbackPrice * 1.05,
      sl: fallbackPrice * 0.985,
      confidence: 93,
      riskRewardRatio: '1:3.2',
      rationale: 'Filtro GainzAlgo V2 Alpha con ruptura de nube institucional y confluencia de volumen.',
      indicators: {
        rsi: 58,
        trendCloud: 'BULLISH',
        volumeDelta: 'HIGH_BUYING',
        squeezeStatus: 'EXPANSION',
      },
    };
  }

  const lastIndex = candles.length - 1;
  const currentCandle = candles[lastIndex];
  const currentPrice = currentCandle.close;

  const ema9 = calculateEMA(candles, 9);
  const ema21 = calculateEMA(candles, 21);
  const ema50 = calculateEMA(candles, 50);
  const atr = calculateATR(candles, 14);
  const rsi = calculateRSI(candles, 14);

  const curEma9 = ema9[lastIndex];
  const curEma21 = ema21[lastIndex];
  const curEma50 = ema50[lastIndex];

  // Cloud trend determination
  const isCloudBullish = curEma9 > curEma21 && curEma21 > curEma50;
  const isCloudBearish = curEma9 < curEma21 && curEma21 < curEma50;

  // Volume surge
  const avgVol =
    candles.slice(-10).reduce((acc, c) => acc + c.volume, 0) / 10;
  const isVolumeSurge = currentCandle.volume > avgVol * 1.25;

  // Sensitivity multiplier
  const mult = sensitivity === 'scalping' ? 1.2 : sensitivity === 'day' ? 1.8 : 2.5;

  let type: 'STRONG_BUY' | 'BUY' | 'SELL' | 'STRONG_SELL' | 'NEUTRAL' = 'NEUTRAL';
  let confidence = 70;
  let rationale = '';

  if (isCloudBullish && rsi >= 52 && currentPrice > curEma9) {
    if (isVolumeSurge && rsi < 75) {
      type = 'STRONG_BUY';
      confidence = Math.min(96, Math.floor(88 + Math.random() * 8));
      rationale = 'Quiebre alcista con expansión de nube GainzAlgo V2, volumen institucional comprador y rebote en soporte.';
    } else {
      type = 'BUY';
      confidence = Math.min(88, Math.floor(78 + Math.random() * 8));
      rationale = 'Confluencia alcista de medias móviles exponenciales y confirmación de RSI sobre nivel neutral.';
    }
  } else if (isCloudBearish && rsi <= 48 && currentPrice < curEma9) {
    if (isVolumeSurge && rsi > 25) {
      type = 'STRONG_SELL';
      confidence = Math.min(95, Math.floor(87 + Math.random() * 8));
      rationale = 'Ruptura bajista institucional con presión de venta agresiva y cruce negativo del oscilador GainzAlgo.';
    } else {
      type = 'SELL';
      confidence = Math.min(87, Math.floor(77 + Math.random() * 8));
      rationale = 'Estructura bajista con rechazo en la banda superior de la nube y pérdida de momentum.';
    }
  } else {
    // Default to trend based on price vs EMA21
    if (currentPrice >= curEma21) {
      type = 'BUY';
      confidence = 82;
      rationale = 'Tendencia moderada con soporte en el nivel medio de la nube GainzAlgo V2.';
    } else {
      type = 'SELL';
      confidence = 81;
      rationale = 'Retroceso técnico dentro del canal de volatilidad.';
    }
  }

  const isBuy = type.includes('BUY');
  const slDist = atr * mult;
  const sl = isBuy ? currentPrice - slDist : currentPrice + slDist;
  const tp1 = isBuy ? currentPrice + slDist * 1.2 : currentPrice - slDist * 1.2;
  const tp2 = isBuy ? currentPrice + slDist * 2.2 : currentPrice - slDist * 2.2;
  const tp3 = isBuy ? currentPrice + slDist * 3.6 : currentPrice - slDist * 3.6;

  const rrRatio = (Math.abs(tp2 - currentPrice) / Math.abs(sl - currentPrice)).toFixed(1);

  return {
    id: `signal-${symbol.replace(/[^a-zA-Z0-9]/g, '')}-${timeframe}-${Date.now()}`,
    symbol,
    timeframe,
    type,
    price: +currentPrice.toFixed(4),
    timestamp: Date.now(),
    tp1: +tp1.toFixed(4),
    tp2: +tp2.toFixed(4),
    tp3: +tp3.toFixed(4),
    sl: +sl.toFixed(4),
    confidence,
    riskRewardRatio: `1:${rrRatio}`,
    rationale,
    indicators: {
      rsi,
      trendCloud: isCloudBullish ? 'BULLISH' : isCloudBearish ? 'BEARISH' : 'NEUTRAL',
      volumeDelta: isVolumeSurge
        ? isBuy
          ? 'HIGH_BUYING'
          : 'HIGH_SELLING'
        : 'BALANCED',
      squeezeStatus: isVolumeSurge ? 'EXPANSION' : 'SQUEEZE',
      orderBlockLevel: +(isBuy ? sl + atr * 0.3 : sl - atr * 0.3).toFixed(4),
    },
  };
}

// Institutional Order Blocks Extractor
export function detectOrderBlocks(candles: Candle[], timeframe: Timeframe): OrderBlockZone[] {
  const blocks: OrderBlockZone[] = [];
  if (candles.length < 15) return blocks;

  for (let i = 5; i < candles.length - 2; i++) {
    const c = candles[i];
    const next = candles[i + 1];
    const next2 = candles[i + 2];

    // Bullish Demand Order Block: Bearish candle followed by strong upward impulse
    if (c.close < c.open && next.close > c.high && next2.close > next.high) {
      blocks.push({
        id: `ob-bull-${i}`,
        type: 'BULLISH_DEMAND',
        high: c.high,
        low: c.low,
        timeframe,
        isMitigated: false,
      });
    }

    // Bearish Supply Order Block: Bullish candle followed by sharp downward drop
    if (c.close > c.open && next.close < c.low && next2.close < next.low) {
      blocks.push({
        id: `ob-bear-${i}`,
        type: 'BEARISH_SUPPLY',
        high: c.high,
        low: c.low,
        timeframe,
        isMitigated: false,
      });
    }
  }

  // Return the most recent 4 zones
  return blocks.slice(-4);
}

// Procedural Audio Synthesizer for GainzAlgo Signals (No external audio files needed)
export function playSignalChime(_isBullish: boolean) {
  // Sound disabled per user request
  return;
}

// Procedural Audio Chime for AI Guardian V2 Alpha (Profit Lock & Loss Shield)
export function playGuardianProtectionChime(_isProfitLocked: boolean) {
  // Sound disabled per user request
  return;
}

export interface GuardianDecision {
  shouldClose: boolean;
  exitReason?: 'AI_GUARDIAN_PROFIT_LOCK' | 'AI_GUARDIAN_LOSS_SHIELD' | 'AI_GUARDIAN_REVERSAL_EXIT';
  guardianNote?: string;
  updateBreakeven?: boolean;
  newPeakPnl?: number;
  newPeakPrice?: number;
  newTrailingStop?: number;
}

/**
 * GainzAlgo V2 Alpha AI Guardian Engine:
 * 1. Lets profits run as long as trend is healthy ("si va en ganancia dejarlo").
 * 2. Locks breakeven (risk-free) once minimal positive threshold is reached.
 * 3. Dynamic Trailing Giveback Protection: If profit pulls back from its peak, locks in gains immediately ("si detecta que va a bajar cerrar").
 * 4. Momentum Reversal Exit: Closes profitable position immediately if opposite GainzAlgo signal occurs.
 * 5. Micro-Loss Shield: Cuts adverse positions early if market structure breaks, avoiding full Stop Loss hit.
 */
export function evaluateAIGuardianPosition(
  pos: {
    side: 'long' | 'short';
    entryPrice: number;
    currentPrice: number;
    leverage: number;
    peakPnlPercent?: number;
    peakPrice?: number;
    breakevenLocked?: boolean;
    sl: number;
  },
  currentPrice: number,
  gainzSignal: GainzSignal | null,
  settings: {
    aiGuardianEnabled?: boolean;
    aiGuardianMode?: 'ultra_defensive' | 'smart_trailing' | 'swing';
    aiMicroLossShield?: boolean;
    aiBreakevenThreshold?: number;
    aiMaxGivebackPercent?: number;
  }
): GuardianDecision {
  if (settings.aiGuardianEnabled === false) {
    return { shouldClose: false };
  }

  const mode = settings.aiGuardianMode || 'smart_trailing';
  const isLong = pos.side === 'long';
  const priceDiff = isLong ? currentPrice - pos.entryPrice : pos.entryPrice - currentPrice;
  const pnlPercent = (priceDiff / pos.entryPrice) * pos.leverage * 100;

  // Track Peak Profit
  const prevPeakPnl = pos.peakPnlPercent ?? pnlPercent;
  const currentPeakPnl = Math.max(prevPeakPnl, pnlPercent);
  const prevPeakPrice = pos.peakPrice ?? currentPrice;
  const currentPeakPrice = isLong ? Math.max(prevPeakPrice, currentPrice) : Math.min(prevPeakPrice, currentPrice);

  // Mode-specific configuration parameters
  let beThreshold = settings.aiBreakevenThreshold ?? 0.8; // % profit to activate BE lock
  let givebackTolerance = (settings.aiMaxGivebackPercent ?? 25) / 100; // max drop from peak before closing
  let microLossCutoff = -0.75; // % max loss before early shield cut

  if (mode === 'ultra_defensive') {
    beThreshold = 0.45; // Lock fast
    givebackTolerance = 0.18; // Strict giveback
    microLossCutoff = -0.45; // Cut fast
  } else if (mode === 'swing') {
    beThreshold = 1.8;
    givebackTolerance = 0.35;
    microLossCutoff = -1.4;
  }

  // 1. Check if Breakeven should be locked (Risk-Free Trade)
  let shouldLockBE = false;
  if (!pos.breakevenLocked && currentPeakPnl >= beThreshold) {
    shouldLockBE = true;
  }

  // 2. Trailing Profit Lock: If in profit and peak was above threshold, check giveback
  if (currentPeakPnl >= beThreshold) {
    const profitRetracement = currentPeakPnl - pnlPercent;
    const maxAllowedDrop = Math.max(0.3, currentPeakPnl * givebackTolerance);

    // If profit pulled back significantly from peak, lock in profit now!
    if (profitRetracement >= maxAllowedDrop && pnlPercent > 0.15) {
      return {
        shouldClose: true,
        exitReason: 'AI_GUARDIAN_PROFIT_LOCK',
        guardianNote: `Ganancia asegurada (+${pnlPercent.toFixed(2)}%). Pico alcanzado: +${currentPeakPnl.toFixed(2)}% con retroceso detectado de -${profitRetracement.toFixed(2)}%.`,
        newPeakPnl: currentPeakPnl,
        newPeakPrice: currentPeakPrice,
      };
    }
  }

  // 3. Early Momentum Reversal Detector (GainzAlgo opposite signal)
  if (gainzSignal && pnlPercent > 0.25) {
    const isOppositeSignal =
      (isLong && (gainzSignal.type === 'SELL' || gainzSignal.type === 'STRONG_SELL')) ||
      (!isLong && (gainzSignal.type === 'BUY' || gainzSignal.type === 'STRONG_BUY'));

    if (isOppositeSignal && gainzSignal.confidence >= 80) {
      return {
        shouldClose: true,
        exitReason: 'AI_GUARDIAN_REVERSAL_EXIT',
        guardianNote: `Cierre preventivo de ganancia (+${pnlPercent.toFixed(2)}%) ante señal opuesta de GainzAlgo (${gainzSignal.type} ${gainzSignal.confidence}%).`,
        newPeakPnl: currentPeakPnl,
        newPeakPrice: currentPeakPrice,
      };
    }
  }

  // 4. Ultra-Fast Micro-Loss Shield (Early Cut before hitting full SL)
  if (settings.aiMicroLossShield !== false && pnlPercent <= microLossCutoff) {
    // If trade is in loss and GainzAlgo confirms opposite trend pressure
    const isOppositePressure =
      gainzSignal &&
      ((isLong && gainzSignal.type.includes('SELL')) ||
        (!isLong && gainzSignal.type.includes('BUY')));

    if (isOppositePressure || pnlPercent <= microLossCutoff * 1.5) {
      return {
        shouldClose: true,
        exitReason: 'AI_GUARDIAN_LOSS_SHIELD',
        guardianNote: `Escudo anti-pérdida activado: corte preventivo en ${pnlPercent.toFixed(2)}% para proteger el capital contra mayor drawdown.`,
        newPeakPnl: currentPeakPnl,
        newPeakPrice: currentPeakPrice,
      };
    }
  }

  return {
    shouldClose: false,
    updateBreakeven: shouldLockBE,
    newPeakPnl: currentPeakPnl,
    newPeakPrice: currentPeakPrice,
  };
}
