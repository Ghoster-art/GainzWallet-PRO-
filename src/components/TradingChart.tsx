import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { 
  Candle, 
  GainzAlgoSettings, 
  GainzSignal, 
  MarketAsset, 
  OrderBlockZone, 
  Position, 
  Timeframe 
} from '../types';
import { 
  calculateEMA, 
  calculateRSI,
  calculateRSIHistory,
  calculateHeikinAshi,
  calculateBollingerBands,
  calculateMACD,
  playSignalChime
} from '../utils/technicalAnalysis';
import { 
  Maximize2, 
  Minimize2, 
  Layers, 
  Activity, 
  TrendingUp, 
  TrendingDown, 
  Zap,
  Target,
  Sparkles,
  X,
  Cpu,
  RotateCcw,
  Volume2,
  VolumeX,
  Crosshair,
  Minus,
  Trash2,
  Sliders,
  BarChart3,
  Waves,
  Eye,
  EyeOff,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  PenTool,
  Check,
  Plus
} from 'lucide-react';

export type ChartType = 'candlestick' | 'heikin-ashi' | 'line' | 'area';
export type SubPanelType = 'none' | 'rsi' | 'macd';
export type DrawingTool = 'cursor' | 'horizontal_line' | 'fibonacci' | 'trendline';

interface DrawingItem {
  id: string;
  type: 'horizontal_line' | 'fibonacci' | 'trendline';
  price?: number;
  highPrice?: number;
  lowPrice?: number;
  p1?: { index: number; price: number };
  p2?: { index: number; price: number };
  color: string;
}

interface TradingChartProps {
  asset: MarketAsset;
  candles: Candle[];
  timeframe: Timeframe;
  onChangeTimeframe: (tf: Timeframe) => void;
  gainzSignal: GainzSignal | null;
  gainzSettings: GainzAlgoSettings;
  orderBlocks: OrderBlockZone[];
  activePositions: Position[];
  onExecuteSignal: (signal: GainzSignal) => void;
  onClosePosition?: (positionId: string, reason?: any) => void;
  onPartialClose?: (positionId: string, percent: number) => void;
  onMoveToBreakeven?: (positionId: string) => void;
}

export const TradingChart: React.FC<TradingChartProps> = ({
  asset,
  candles,
  timeframe,
  onChangeTimeframe,
  gainzSignal,
  gainzSettings,
  orderBlocks,
  activePositions,
  onExecuteSignal,
  onClosePosition,
  onPartialClose,
  onMoveToBreakeven,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [dimensions, setDimensions] = useState({ width: 800, height: 520 });
  const [hoverData, setHoverData] = useState<{
    candle: Candle | null;
    x: number;
    y: number;
    price: number;
    subPanelValue?: string;
  } | null>(null);

  // Layout & Display Controls
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [chartType, setChartType] = useState<ChartType>('candlestick');
  const [subPanel, setSubPanel] = useState<SubPanelType>('rsi');
  const [showAiRadar, setShowAiRadar] = useState(true);
  const [radarViewMode, setRadarViewMode] = useState<'hidden' | 'compact' | 'expanded'>('compact');
  const [isDrawingToolbarOpen, setIsDrawingToolbarOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Technical Overlay Toggles
  const [showBollinger, setShowBollinger] = useState(false);
  const [showCloud, setShowCloud] = useState(gainzSettings.showCloud);
  const [showOrderBlocks, setShowOrderBlocks] = useState(gainzSettings.showOrderBlocks);
  const [showTargets, setShowTargets] = useState(gainzSettings.showTargets);
  const [showSignals, setShowSignals] = useState(gainzSettings.showSignals);
  const [showVolume, setShowVolume] = useState(true);
  const [showExtremaTags, setShowExtremaTags] = useState(true);
  const [showIndicatorsMenu, setShowIndicatorsMenu] = useState(false);

  // Interactive Pan & Zoom State
  const [candleZoomCount, setCandleZoomCount] = useState<number>(55);
  const [panOffset, setPanOffset] = useState<number>(0); // 0 = at live edge
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [dragStartOffset, setDragStartOffset] = useState(0);

  // Touch gesture state for pinch-zoom and finger panning
  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    startOffset: number;
    isPinching: boolean;
    initialDistance: number;
    initialZoom: number;
  } | null>(null);

  // Drawing Tools State
  const [activeDrawingTool, setActiveDrawingTool] = useState<DrawingTool>('cursor');
  const [drawings, setDrawings] = useState<DrawingItem[]>([]);
  const [pendingTrendStart, setPendingTrendStart] = useState<{ index: number; price: number } | null>(null);

  // Real-time price flash animation state
  const [priceFlash, setPriceFlash] = useState<'up' | 'down' | null>(null);
  const prevPriceRef = useRef<number>(asset.currentPrice);

  useEffect(() => {
    if (asset.currentPrice > prevPriceRef.current) {
      setPriceFlash('up');
      const t = setTimeout(() => setPriceFlash(null), 250);
      return () => clearTimeout(t);
    } else if (asset.currentPrice < prevPriceRef.current) {
      setPriceFlash('down');
      const t = setTimeout(() => setPriceFlash(null), 250);
      return () => clearTimeout(t);
    }
    prevPriceRef.current = asset.currentPrice;
  }, [asset.currentPrice]);

  // Real-time candle countdown timer
  const [candleTimer, setCandleTimer] = useState<number>(15);
  useEffect(() => {
    let intervalSec = 15;
    if (timeframe === '15s') intervalSec = 15;
    else if (timeframe === '30s') intervalSec = 30;
    else if (timeframe === '1m') intervalSec = 60;
    else if (timeframe === '5m') intervalSec = 300;
    else if (timeframe === '15m') intervalSec = 900;
    else if (timeframe === '1h') intervalSec = 3600;
    else if (timeframe === '4h') intervalSec = 14400;
    else if (timeframe === '1D') intervalSec = 86400;

    const updateTimer = () => {
      const nowSec = Math.floor(Date.now() / 1000);
      const rem = intervalSec - (nowSec % intervalSec);
      setCandleTimer(rem);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 500);
    return () => clearInterval(interval);
  }, [timeframe]);

  // Resize observer for responsive canvas
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions({
            width: Math.floor(width),
            height: Math.floor(Math.max(height, 480)),
          });
        }
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const timeframes: Timeframe[] = ['15s', '30s', '1m', '5m', '15m', '1h', '4h', '1D'];

  // Current active positions for this symbol
  const symbolPositions = useMemo(
    () => activePositions.filter((p) => p.symbol === asset.symbol),
    [activePositions, asset.symbol]
  );

  // Processed Candles (Candlestick vs Heikin-Ashi)
  const processedCandles = useMemo(() => {
    if (chartType === 'heikin-ashi') {
      return calculateHeikinAshi(candles);
    }
    return candles;
  }, [candles, chartType]);

  // Visible Candle Slice based on Zoom and Pan
  const visibleCandles = useMemo(() => {
    if (processedCandles.length === 0) return [];
    const total = processedCandles.length;
    const clampedOffset = Math.max(0, Math.min(total - 10, panOffset));
    const end = Math.max(10, total - clampedOffset);
    const start = Math.max(0, end - candleZoomCount);
    return processedCandles.slice(start, end);
  }, [processedCandles, candleZoomCount, panOffset]);

  // Slice indicators based on visible candles range
  const visibleIndices = useMemo(() => {
    const total = processedCandles.length;
    const clampedOffset = Math.max(0, Math.min(total - 10, panOffset));
    const end = Math.max(10, total - clampedOffset);
    const start = Math.max(0, end - candleZoomCount);
    return { start, end };
  }, [processedCandles.length, panOffset, candleZoomCount]);

  // Compute Technical Indicators across full data then slice
  const ema9Full = useMemo(() => calculateEMA(candles, 9), [candles]);
  const ema21Full = useMemo(() => calculateEMA(candles, 21), [candles]);
  const ema50Full = useMemo(() => calculateEMA(candles, 50), [candles]);
  const bollingerFull = useMemo(() => calculateBollingerBands(candles, 20, 2), [candles]);
  const rsiFull = useMemo(() => calculateRSIHistory(candles, 14), [candles]);
  const macdFull = useMemo(() => calculateMACD(candles, 12, 26, 9), [candles]);

  // Reset View to Live Edge
  const handleResetView = () => {
    setPanOffset(0);
    setCandleZoomCount(55);
  };

  // Sound alert chime
  const handleQuickExecute = (signal: GainzSignal) => {
    if (soundEnabled) {
      playSignalChime(signal.type.includes('BUY'));
    }
    onExecuteSignal(signal);
  };

  // High-performance canvas drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || visibleCandles.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = dimensions.width;
    const height = dimensions.height;
    const dpr = Math.max(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Layout margins
    const rightMargin = width < 640 ? 68 : 85; // price axis column
    const bottomMargin = 26; // time axis
    const topMargin = 28;
    const leftToolMargin = isDrawingToolbarOpen && activeDrawingTool !== 'cursor' ? (width < 640 ? 32 : 36) : 0;
    const chartWidth = width - rightMargin - leftToolMargin;

    // Sub-panel splitting
    const hasSubPanel = subPanel !== 'none';
    const subPanelHeight = hasSubPanel ? Math.floor((height - topMargin - bottomMargin) * 0.26) : 0;
    const subPanelGap = hasSubPanel ? 12 : 0;
    const mainChartHeight = height - topMargin - bottomMargin - subPanelHeight - subPanelGap;

    // 1. Clear background
    ctx.fillStyle = '#070a0f';
    ctx.fillRect(0, 0, width, height);

    // Subtle background grid styling
    ctx.fillStyle = '#090d14';
    ctx.fillRect(leftToolMargin + chartWidth, 0, rightMargin, height);

    // Separator border for right axis
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftToolMargin + chartWidth, 0);
    ctx.lineTo(leftToolMargin + chartWidth, height);
    ctx.stroke();

    // 2. Elegant Background Watermark
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.font = '900 48px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${asset.symbol}`, leftToolMargin + chartWidth / 2, topMargin + mainChartHeight * 0.42);
    ctx.font = '700 16px JetBrains Mono, monospace';
    ctx.fillText(`${timeframe.toUpperCase()} · GAINZALGO V2 PRO`, leftToolMargin + chartWidth / 2, topMargin + mainChartHeight * 0.42 + 38);
    ctx.restore();

    // 3. Price Scale Bounds Calculation for visible candles
    let minPrice = Infinity;
    let maxPrice = -Infinity;
    let highestCandleIdx = 0;
    let lowestCandleIdx = 0;

    visibleCandles.forEach((c, i) => {
      if (c.low < minPrice) {
        minPrice = c.low;
        lowestCandleIdx = i;
      }
      if (c.high > maxPrice) {
        maxPrice = c.high;
        highestCandleIdx = i;
      }
    });

    // Expand bounds with Bollinger if shown
    if (showBollinger) {
      const { start, end } = visibleIndices;
      for (let i = start; i < end; i++) {
        if (bollingerFull.upper[i] && bollingerFull.upper[i] > maxPrice) maxPrice = bollingerFull.upper[i];
        if (bollingerFull.lower[i] && bollingerFull.lower[i] < minPrice) minPrice = bollingerFull.lower[i];
      }
    }

    // Include TP / SL targets in scale if shown
    if (showTargets && gainzSignal) {
      minPrice = Math.min(minPrice, gainzSignal.sl, gainzSignal.tp1, gainzSignal.tp3);
      maxPrice = Math.max(maxPrice, gainzSignal.sl, gainzSignal.tp1, gainzSignal.tp3);
    }

    // Include active position entry / TP / SL
    symbolPositions.forEach((pos) => {
      minPrice = Math.min(minPrice, pos.entryPrice);
      maxPrice = Math.max(maxPrice, pos.entryPrice);
      if (pos.tp > 0) minPrice = Math.min(minPrice, pos.tp);
      if (pos.sl > 0) minPrice = Math.min(minPrice, pos.sl);
      if (pos.tp > 0) maxPrice = Math.max(maxPrice, pos.tp);
      if (pos.sl > 0) maxPrice = Math.max(maxPrice, pos.sl);
    });

    // Include user-drawn horizontal lines
    drawings.forEach((d) => {
      if (d.type === 'horizontal_line' && d.price) {
        minPrice = Math.min(minPrice, d.price);
        maxPrice = Math.max(maxPrice, d.price);
      }
    });

    const pricePadding = (maxPrice - minPrice) * 0.08 || 1;
    minPrice -= pricePadding;
    maxPrice += pricePadding;
    const priceRange = maxPrice - minPrice || 1;

    // Coordinate converters
    const getX = (index: number) => {
      const candleSpacing = chartWidth / visibleCandles.length;
      return leftToolMargin + index * candleSpacing + candleSpacing / 2;
    };

    const getY = (price: number) => {
      return topMargin + mainChartHeight - ((price - minPrice) / priceRange) * mainChartHeight;
    };

    // 4. Horizontal Grid Lines & Price Labels
    const gridSteps = 6;
    for (let i = 0; i <= gridSteps; i++) {
      const p = minPrice + (priceRange / gridSteps) * i;
      const y = getY(p);

      ctx.strokeStyle = 'rgba(30, 41, 59, 0.6)';
      ctx.lineWidth = 0.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(leftToolMargin, y);
      ctx.lineTo(leftToolMargin + chartWidth, y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Axis Tick
      ctx.strokeStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(leftToolMargin + chartWidth, y);
      ctx.lineTo(leftToolMargin + chartWidth + 4, y);
      ctx.stroke();

      // Right axis price label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.toFixed(asset.decimals), leftToolMargin + chartWidth + 7, y);
    }

    // 5. Bottom Time Axis (Timestamps)
    const timeStep = Math.max(1, Math.floor(visibleCandles.length / 6));
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(leftToolMargin, topMargin + mainChartHeight);
    ctx.lineTo(leftToolMargin + chartWidth, topMargin + mainChartHeight);
    ctx.stroke();

    for (let i = 0; i < visibleCandles.length; i += timeStep) {
      const c = visibleCandles[i];
      const x = getX(i);
      const d = new Date(c.time * 1000);
      const timeStr = timeframe === '1D'
        ? `${d.getDate()}/${d.getMonth() + 1}`
        : `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;

      ctx.strokeStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(x, topMargin + mainChartHeight);
      ctx.lineTo(x, topMargin + mainChartHeight + 4);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '9px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(timeStr, x, topMargin + mainChartHeight + 6);
    }

    // 6. Draw Institutional Order Blocks (Smart Money Concepts)
    if (showOrderBlocks && orderBlocks.length > 0) {
      orderBlocks.forEach((ob) => {
        const topY = getY(ob.high);
        const botY = getY(ob.low);
        const blockHeight = Math.max(5, Math.abs(botY - topY));
        const startX = leftToolMargin + chartWidth * 0.25;
        const blockWidth = chartWidth * 0.75;

        ctx.fillStyle =
          ob.type === 'BULLISH_DEMAND'
            ? 'rgba(0, 230, 118, 0.08)'
            : 'rgba(244, 63, 94, 0.08)';
        ctx.strokeStyle =
          ob.type === 'BULLISH_DEMAND'
            ? 'rgba(0, 230, 118, 0.45)'
            : 'rgba(244, 63, 94, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);

        ctx.fillRect(startX, Math.min(topY, botY), blockWidth, blockHeight);
        ctx.strokeRect(startX, Math.min(topY, botY), blockWidth, blockHeight);
        ctx.setLineDash([]);

        ctx.fillStyle = ob.type === 'BULLISH_DEMAND' ? '#00e676' : '#f43f5e';
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          ob.type === 'BULLISH_DEMAND' ? '▲ DEMAND BLOCK (SMC)' : '▼ SUPPLY BLOCK (SMC)',
          startX + 8,
          Math.min(topY, botY) + 11
        );
      });
    }

    // 7. Draw Bollinger Bands
    if (showBollinger && visibleCandles.length > 5) {
      const { start, end } = visibleIndices;
      const upperPts: { x: number; y: number }[] = [];
      const lowerPts: { x: number; y: number }[] = [];
      const midPts: { x: number; y: number }[] = [];

      for (let i = start; i < end; i++) {
        const relIdx = i - start;
        const x = getX(relIdx);
        upperPts.push({ x, y: getY(bollingerFull.upper[i]) });
        lowerPts.push({ x, y: getY(bollingerFull.lower[i]) });
        midPts.push({ x, y: getY(bollingerFull.middle[i]) });
      }

      // Shaded Bollinger Cloud
      if (upperPts.length > 1) {
        ctx.beginPath();
        upperPts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        for (let idx = lowerPts.length - 1; idx >= 0; idx--) {
          ctx.lineTo(lowerPts[idx].x, lowerPts[idx].y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
        ctx.fill();

        // Upper line
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        upperPts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();

        // Lower line
        ctx.beginPath();
        lowerPts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        // Middle SMA line
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        midPts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }
    }

    // 8. Draw GainzAlgo V2 Alpha Cloud / Trend Ribbon (EMA 9, 21, 50)
    if (showCloud && visibleCandles.length > 5) {
      const { start, end } = visibleIndices;
      const e9Pts: { x: number; y: number }[] = [];
      const e21Pts: { x: number; y: number }[] = [];
      const e50Pts: { x: number; y: number }[] = [];

      for (let i = start; i < end; i++) {
        const relIdx = i - start;
        const x = getX(relIdx);
        e9Pts.push({ x, y: getY(ema9Full[i]) });
        e21Pts.push({ x, y: getY(ema21Full[i]) });
        e50Pts.push({ x, y: getY(ema50Full[i]) });
      }

      // Shaded ribbon between EMA9 and EMA21
      if (e9Pts.length > 1) {
        ctx.beginPath();
        e9Pts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        for (let idx = e21Pts.length - 1; idx >= 0; idx--) {
          ctx.lineTo(e21Pts[idx].x, e21Pts[idx].y);
        }
        ctx.closePath();

        const lastE9 = ema9Full[end - 1] || 0;
        const lastE21 = ema21Full[end - 1] || 0;
        ctx.fillStyle = lastE9 >= lastE21 ? 'rgba(0, 230, 118, 0.08)' : 'rgba(244, 63, 94, 0.08)';
        ctx.fill();

        // Draw Lines
        const drawLine = (pts: { x: number; y: number }[], color: string, width = 1.3) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          pts.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
        };

        drawLine(e9Pts, '#00e676', 1.5);
        drawLine(e21Pts, '#38bdf8', 1.3);
        drawLine(e50Pts, '#a855f7', 1.1);
      }
    }

    // 9. Draw Volume Bars at bottom of main chart
    if (showVolume) {
      const maxVol = Math.max(...visibleCandles.map((c) => c.volume), 1);
      const volHeight = mainChartHeight * 0.18;
      const candleSpacing = chartWidth / visibleCandles.length;
      const candleWidth = Math.max(candleSpacing * 0.72, 3);

      visibleCandles.forEach((c, i) => {
        const x = getX(i);
        const isUp = c.close >= c.open;
        const vH = (c.volume / maxVol) * volHeight;
        ctx.fillStyle = isUp ? 'rgba(0, 230, 118, 0.22)' : 'rgba(244, 63, 94, 0.22)';
        ctx.fillRect(x - candleWidth / 2, topMargin + mainChartHeight - vH, candleWidth, vH);
      });
    }

    // 10. Draw Price Chart based on Selected Chart Type
    const candleSpacing = chartWidth / visibleCandles.length;
    const candleWidth = Math.max(candleSpacing * 0.72, 3);

    if (chartType === 'line' || chartType === 'area') {
      // Line / Area Chart Mode
      const pts: { x: number; y: number }[] = [];
      visibleCandles.forEach((c, i) => {
        pts.push({ x: getX(i), y: getY(c.close) });
      });

      if (chartType === 'area' && pts.length > 1) {
        // Area Gradient
        const grad = ctx.createLinearGradient(0, topMargin, 0, topMargin + mainChartHeight);
        grad.addColorStop(0, 'rgba(0, 230, 118, 0.28)');
        grad.addColorStop(0.6, 'rgba(0, 230, 118, 0.08)');
        grad.addColorStop(1, 'rgba(0, 230, 118, 0.00)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, topMargin + mainChartHeight);
        pts.forEach((p) => ctx.lineTo(p.x, p.y));
        ctx.lineTo(pts[pts.length - 1].x, topMargin + mainChartHeight);
        ctx.closePath();
        ctx.fill();
      }

      // Continuous Neon Line
      ctx.strokeStyle = '#00e676';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      // Glowing dots at points
      if (visibleCandles.length < 40) {
        pts.forEach((p) => {
          ctx.fillStyle = '#00e676';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    } else {
      // Candlestick & Heikin-Ashi Mode
      visibleCandles.forEach((c, i) => {
        const x = getX(i);
        const isBullish = c.close >= c.open;
        const bodyTop = getY(Math.max(c.open, c.close));
        const bodyBottom = getY(Math.min(c.open, c.close));
        const wickTop = getY(c.high);
        const wickBottom = getY(c.low);
        const bodyHeight = Math.max(bodyBottom - bodyTop, 1.5);

        const color = isBullish ? '#00e676' : '#f43f5e';

        // Crisp Wick
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, wickTop);
        ctx.lineTo(x, wickBottom);
        ctx.stroke();

        // Solid Body with subtle edge
        ctx.fillStyle = color;
        ctx.fillRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);

        // Subtle border for crisp definition
        ctx.strokeStyle = isBullish ? '#059669' : '#e11d48';
        ctx.lineWidth = 0.6;
        ctx.strokeRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
      });
    }

    // 11. Highest & Lowest Extrema Tags (MÁX / MÍN)
    if (showExtremaTags && visibleCandles.length > 5) {
      // Highest High Tag
      const hCandle = visibleCandles[highestCandleIdx];
      const hX = getX(highestCandleIdx);
      const hY = getY(hCandle.high);

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(hX, hY - 3);
      ctx.lineTo(hX - 4, hY - 9);
      ctx.lineTo(hX + 4, hY - 9);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.fillRect(hX - 38, hY - 24, 76, 14);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`MÁX $${hCandle.high.toFixed(asset.decimals)}`, hX, hY - 17);

      // Lowest Low Tag
      const lCandle = visibleCandles[lowestCandleIdx];
      const lX = getX(lowestCandleIdx);
      const lY = getY(lCandle.low);

      ctx.fillStyle = '#00e676';
      ctx.beginPath();
      ctx.moveTo(lX, lY + 3);
      ctx.lineTo(lX - 4, lY + 9);
      ctx.lineTo(lX + 4, lY + 9);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 230, 118, 0.9)';
      ctx.fillRect(lX - 38, lY + 10, 76, 14);
      ctx.fillStyle = '#050811';
      ctx.font = 'bold 8px JetBrains Mono, monospace';
      ctx.fillText(`MÍN $${lCandle.low.toFixed(asset.decimals)}`, lX, lY + 17);
    }

    // 12. Draw GainzAlgo V2 Dynamic Targets (TP1, TP2, TP3, SL)
    if (showTargets && gainzSignal) {
      const drawTargetLine = (
        price: number,
        label: string,
        color: string,
        lineDash = [5, 4]
      ) => {
        const y = getY(price);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.setLineDash(lineDash);
        ctx.beginPath();
        ctx.moveTo(leftToolMargin + chartWidth * 0.35, y);
        ctx.lineTo(leftToolMargin + chartWidth, y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Tag label on right axis
        ctx.fillStyle = color;
        ctx.fillRect(leftToolMargin + chartWidth + 1, y - 8, rightMargin - 2, 16);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${label}`, leftToolMargin + chartWidth + 5, y + 3);
      };

      drawTargetLine(gainzSignal.tp3, `TP3 ${gainzSignal.tp3.toFixed(asset.decimals)}`, '#10b981');
      drawTargetLine(gainzSignal.tp2, `TP2 ${gainzSignal.tp2.toFixed(asset.decimals)}`, '#00e676');
      drawTargetLine(gainzSignal.tp1, `TP1 ${gainzSignal.tp1.toFixed(asset.decimals)}`, '#34d399');
      drawTargetLine(gainzSignal.sl, `SL ${gainzSignal.sl.toFixed(asset.decimals)}`, '#f43f5e');
    }

    // 13. Draw GainzAlgo V2 Signal Flags
    if (showSignals && visibleCandles.length > 5) {
      const sigRelIdx = Math.max(visibleCandles.length - 6, 2);
      const sigCandle = visibleCandles[sigRelIdx];
      const isStrongBuy = gainzSignal?.type === 'STRONG_BUY';
      const isStrongSell = gainzSignal?.type === 'STRONG_SELL';
      const isBull = gainzSignal?.type.includes('BUY') ?? true;

      const flagX = getX(sigRelIdx);
      const flagY = isBull ? getY(sigCandle.low) + 26 : getY(sigCandle.high) - 26;

      ctx.fillStyle = isBull ? '#00e676' : '#f43f5e';
      ctx.beginPath();
      if (isBull) {
        ctx.moveTo(flagX, flagY - 15);
        ctx.lineTo(flagX - 8, flagY - 2);
        ctx.lineTo(flagX + 8, flagY - 2);
      } else {
        ctx.moveTo(flagX, flagY + 15);
        ctx.lineTo(flagX - 8, flagY + 2);
        ctx.lineTo(flagX + 8, flagY + 2);
      }
      ctx.closePath();
      ctx.fill();

      const badgeText = isStrongBuy
        ? '⚡ STRONG BUY'
        : isStrongSell
        ? '⚡ STRONG SELL'
        : isBull
        ? '▲ BUY'
        : '▼ SELL';

      ctx.fillStyle = isBull ? '#00e676' : '#f43f5e';
      const badgeWidth = isStrongBuy || isStrongSell ? 110 : 56;
      ctx.fillRect(flagX - badgeWidth / 2, isBull ? flagY : flagY - 18, badgeWidth, 18);

      ctx.fillStyle = '#050811';
      ctx.font = 'bold 9px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, flagX, isBull ? flagY + 9 : flagY - 9);
    }

    // 14. Draw Open Active Positions on Chart
    symbolPositions.forEach((pos) => {
      const entryY = getY(pos.entryPrice);
      const isLong = pos.side === 'long';
      const posColor = isLong ? '#00e676' : '#f43f5e';

      ctx.strokeStyle = posColor;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(leftToolMargin, entryY);
      ctx.lineTo(leftToolMargin + chartWidth, entryY);
      ctx.stroke();
      ctx.setLineDash([]);

      const pnlPrefix = pos.pnl >= 0 ? '+' : '';
      const posLabel = `${pos.side.toUpperCase()} ${pos.leverage}x | Ent: $${pos.entryPrice.toFixed(asset.decimals)} | PnL: ${pnlPrefix}$${pos.pnl.toFixed(2)}`;
      
      ctx.fillStyle = pos.pnl >= 0 ? '#00e676' : '#f43f5e';
      ctx.fillRect(leftToolMargin + 8, entryY - 10, 230, 20);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 9px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(posLabel, leftToolMargin + 14, entryY + 3);

      // TP line
      if (pos.tp > 0) {
        const tpY = getY(pos.tp);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(leftToolMargin, tpY);
        ctx.lineTo(leftToolMargin + chartWidth, tpY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#10b981';
        ctx.fillRect(leftToolMargin + chartWidth + 1, tpY - 7, rightMargin - 2, 15);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 8px JetBrains Mono, monospace';
        ctx.fillText(`POS TP $${pos.tp.toFixed(asset.decimals)}`, leftToolMargin + chartWidth + 4, tpY + 3);
      }

      // SL line
      if (pos.sl > 0) {
        const slY = getY(pos.sl);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(leftToolMargin, slY);
        ctx.lineTo(leftToolMargin + chartWidth, slY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(leftToolMargin + chartWidth + 1, slY - 7, rightMargin - 2, 15);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px JetBrains Mono, monospace';
        ctx.fillText(`POS SL $${pos.sl.toFixed(asset.decimals)}`, leftToolMargin + chartWidth + 4, slY + 3);
      }
    });

    // 15. User Drawings (Support/Resistance, Fibonacci, Trendlines)
    drawings.forEach((d) => {
      if (d.type === 'horizontal_line' && d.price) {
        const lineY = getY(d.price);
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 3]);
        ctx.beginPath();
        ctx.moveTo(leftToolMargin, lineY);
        ctx.lineTo(leftToolMargin + chartWidth, lineY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = d.color;
        ctx.fillRect(leftToolMargin + chartWidth + 1, lineY - 8, rightMargin - 2, 16);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 8px JetBrains Mono, monospace';
        ctx.fillText(`NIVEL $${d.price.toFixed(asset.decimals)}`, leftToolMargin + chartWidth + 4, lineY + 3);
      } else if (d.type === 'fibonacci' && d.highPrice && d.lowPrice) {
        const fibLevels = [
          { ratio: 0, label: '0.0%', color: '#94a3b8' },
          { ratio: 0.236, label: '23.6%', color: '#38bdf8' },
          { ratio: 0.382, label: '38.2%', color: '#34d399' },
          { ratio: 0.5, label: '50.0% (Equilibrio)', color: '#f59e0b' },
          { ratio: 0.618, label: '61.8% (Golden Pocket)', color: '#a855f7' },
          { ratio: 0.786, label: '78.6%', color: '#f43f5e' },
          { ratio: 1.0, label: '100.0%', color: '#94a3b8' },
        ];
        const range = d.highPrice - d.lowPrice;

        fibLevels.forEach((fib) => {
          const fPrice = d.lowPrice! + range * fib.ratio;
          const fY = getY(fPrice);
          ctx.strokeStyle = fib.color;
          ctx.lineWidth = fib.ratio === 0.5 || fib.ratio === 0.618 ? 1.4 : 0.8;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(leftToolMargin, fY);
          ctx.lineTo(leftToolMargin + chartWidth, fY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = fib.color;
          ctx.font = '8px JetBrains Mono, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`Fib ${fib.label}: $${fPrice.toFixed(asset.decimals)}`, leftToolMargin + 10, fY - 3);
        });
      }
    });

    // 16. Current Live Price Laser Line & Right Pill
    const currentPrice = visibleCandles[visibleCandles.length - 1].close;
    const curY = getY(currentPrice);
    const prevClose = visibleCandles.length > 1 ? visibleCandles[visibleCandles.length - 2].close : currentPrice;
    const isPriceUp = currentPrice >= prevClose;
    const priceColor = isPriceUp ? '#00e676' : '#f43f5e';

    ctx.strokeStyle = priceColor;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 2]);
    ctx.beginPath();
    ctx.moveTo(leftToolMargin, curY);
    ctx.lineTo(leftToolMargin + chartWidth, curY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = priceColor;
    ctx.beginPath();
    ctx.arc(leftToolMargin + chartWidth - 3, curY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = priceColor;
    ctx.fillRect(leftToolMargin + chartWidth + 1, curY - 11, rightMargin - 2, 22);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(currentPrice.toFixed(asset.decimals), leftToolMargin + chartWidth + 6, curY);

    // 17. Sub-panel Oscillators (RSI or MACD)
    if (hasSubPanel) {
      const subTop = topMargin + mainChartHeight + subPanelGap;

      // Sub-panel Separator Header
      ctx.fillStyle = '#0c111c';
      ctx.fillRect(leftToolMargin, subTop - 12, chartWidth + rightMargin, subPanelHeight + 12);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leftToolMargin, subTop - 12);
      ctx.lineTo(leftToolMargin + chartWidth + rightMargin, subTop - 12);
      ctx.stroke();

      if (subPanel === 'rsi') {
        // RSI (14) Sub-Panel
        const { start, end } = visibleIndices;
        const getRsiY = (v: number) => {
          return subTop + subPanelHeight - (v / 100) * subPanelHeight;
        };

        // Shaded Overbought/Oversold Zone (30 to 70)
        const y70 = getRsiY(70);
        const y30 = getRsiY(30);
        ctx.fillStyle = 'rgba(99, 102, 241, 0.06)';
        ctx.fillRect(leftToolMargin, y70, chartWidth, y30 - y70);

        // Lines at 70, 50, 30
        const drawHLine = (val: number, color: string, label: string) => {
          const y = getRsiY(val);
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.8;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(leftToolMargin, y);
          ctx.lineTo(leftToolMargin + chartWidth, y);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#64748b';
          ctx.font = '9px JetBrains Mono, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(label, leftToolMargin + chartWidth + 6, y + 3);
        };

        drawHLine(70, 'rgba(244, 63, 94, 0.5)', '70 (OB)');
        drawHLine(50, 'rgba(100, 116, 139, 0.4)', '50 (MID)');
        drawHLine(30, 'rgba(0, 230, 118, 0.5)', '30 (OS)');

        // Draw Continuous RSI Line
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = start; i < end; i++) {
          const relIdx = i - start;
          const x = getX(relIdx);
          const rVal = rsiFull[i] || 50;
          const y = getRsiY(rVal);
          if (relIdx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // RSI Title Badge
        const curRsi = rsiFull[end - 1] || 50;
        ctx.fillStyle = curRsi >= 70 ? '#f43f5e' : curRsi <= 30 ? '#00e676' : '#818cf8';
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`RSI (14): ${curRsi.toFixed(1)}`, leftToolMargin + 8, subTop + 2);
      } else if (subPanel === 'macd') {
        // MACD Sub-Panel
        const { start, end } = visibleIndices;
        let maxHist = 0.001;
        for (let i = start; i < end; i++) {
          const absH = Math.abs(macdFull.histogram[i] || 0);
          if (absH > maxHist) maxHist = absH;
        }

        const getMacdY = (v: number) => {
          return subTop + subPanelHeight / 2 - (v / (maxHist * 1.5)) * (subPanelHeight / 2);
        };

        // Center zero line
        const yZero = subTop + subPanelHeight / 2;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftToolMargin, yZero);
        ctx.lineTo(leftToolMargin + chartWidth, yZero);
        ctx.stroke();

        // Histogram bars
        const candleSpacing = chartWidth / visibleCandles.length;
        const bWidth = Math.max(candleSpacing * 0.6, 2);

        for (let i = start; i < end; i++) {
          const relIdx = i - start;
          const x = getX(relIdx);
          const hVal = macdFull.histogram[i] || 0;
          const yH = getMacdY(hVal);
          const barH = Math.abs(yH - yZero);

          ctx.fillStyle = hVal >= 0 ? '#00e676' : '#f43f5e';
          if (hVal >= 0) {
            ctx.fillRect(x - bWidth / 2, yH, bWidth, barH);
          } else {
            ctx.fillRect(x - bWidth / 2, yZero, bWidth, barH);
          }
        }

        // MACD Line
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = start; i < end; i++) {
          const relIdx = i - start;
          const x = getX(relIdx);
          const yM = getMacdY(macdFull.macdLine[i] || 0);
          if (relIdx === 0) ctx.moveTo(x, yM);
          else ctx.lineTo(x, yM);
        }
        ctx.stroke();

        // Signal Line
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = start; i < end; i++) {
          const relIdx = i - start;
          const x = getX(relIdx);
          const yS = getMacdY(macdFull.signalLine[i] || 0);
          if (relIdx === 0) ctx.moveTo(x, yS);
          else ctx.lineTo(x, yS);
        }
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText('MACD (12, 26, 9) | Histograma', leftToolMargin + 8, subTop + 2);
      }
    }

    // 18. Crosshair Hover Overlay
    if (hoverData) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.setLineDash([3, 3]);

      // Vertical line
      ctx.beginPath();
      ctx.moveTo(hoverData.x, topMargin);
      ctx.lineTo(hoverData.x, topMargin + mainChartHeight + (hasSubPanel ? subPanelHeight + subPanelGap : 0));
      ctx.stroke();

      // Horizontal line on main chart if within bounds
      if (hoverData.y <= topMargin + mainChartHeight) {
        ctx.beginPath();
        ctx.moveTo(leftToolMargin, hoverData.y);
        ctx.lineTo(leftToolMargin + chartWidth, hoverData.y);
        ctx.stroke();

        // Tooltip price pill on right axis
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(leftToolMargin + chartWidth + 1, hoverData.y - 9, rightMargin - 2, 18);
        ctx.fillStyle = '#000000';
        ctx.font = '9px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(hoverData.price.toFixed(asset.decimals), leftToolMargin + chartWidth + 6, hoverData.y + 3);
      }
      ctx.setLineDash([]);
    }
  }, [
    visibleCandles,
    dimensions,
    chartType,
    subPanel,
    showBollinger,
    showCloud,
    showOrderBlocks,
    showTargets,
    showSignals,
    showVolume,
    showExtremaTags,
    drawings,
    hoverData,
    gainzSignal,
    orderBlocks,
    symbolPositions,
    asset,
    timeframe,
    visibleIndices,
    ema9Full,
    ema21Full,
    ema50Full,
    bollingerFull,
    rsiFull,
    macdFull,
    activeDrawingTool,
    isDrawingToolbarOpen
  ]);

  // Mouse Wheel Zoom Handler
  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 3 : -3;
    setCandleZoomCount((prev) => Math.min(120, Math.max(18, prev + delta)));
  }, []);

  // Direct On-Canvas Zoom Buttons
  const handleZoomIn = () => {
    setCandleZoomCount((prev) => Math.max(16, prev - 6));
  };

  const handleZoomOut = () => {
    setCandleZoomCount((prev) => Math.min(120, prev + 6));
  };

  // Touch handlers for mobile gesture panning and pinch-to-zoom
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || visibleCandles.length === 0) return;
    const rect = canvas.getBoundingClientRect();

    if (e.touches.length === 1) {
      const x = e.touches[0].clientX - rect.left;
      const y = e.touches[0].clientY - rect.top;
      touchStateRef.current = {
        startX: x,
        startY: y,
        startOffset: panOffset,
        isPinching: false,
        initialDistance: 0,
        initialZoom: candleZoomCount,
      };
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      touchStateRef.current = {
        startX: 0,
        startY: 0,
        startOffset: panOffset,
        isPinching: true,
        initialDistance: dist,
        initialZoom: candleZoomCount,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!touchStateRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas || visibleCandles.length === 0) return;
    const rect = canvas.getBoundingClientRect();

    if (e.touches.length === 1 && !touchStateRef.current.isPinching) {
      const x = e.touches[0].clientX - rect.left;
      const chartWidth = dimensions.width - (dimensions.width < 640 ? 68 : 85);
      const candleSpacing = chartWidth / visibleCandles.length;
      const diffCandles = Math.round((x - touchStateRef.current.startX) / candleSpacing);
      const newOffset = Math.max(0, touchStateRef.current.startOffset + diffCandles);
      setPanOffset(newOffset);
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (touchStateRef.current.initialDistance > 0 && dist > 0) {
        const factor = touchStateRef.current.initialDistance / dist;
        const newZoom = Math.min(120, Math.max(16, Math.round(touchStateRef.current.initialZoom * factor)));
        setCandleZoomCount(newZoom);
      }
    }
  };

  const handleTouchEnd = () => {
    touchStateRef.current = null;
  };

  // Mouse Down for Panning and Drawing Tools
  const handleMouseDown = (e: React.MouseEvent<HTMLElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || visibleCandles.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const leftToolMargin = isDrawingToolbarOpen && activeDrawingTool !== 'cursor' ? (dimensions.width < 640 ? 32 : 36) : 0;
    const rightMargin = dimensions.width < 640 ? 68 : 85;
    const chartWidth = dimensions.width - rightMargin - leftToolMargin;
    const topMargin = 28;
    const hasSubPanel = subPanel !== 'none';
    const subPanelHeight = hasSubPanel ? Math.floor((dimensions.height - topMargin - 26) * 0.26) : 0;
    const subPanelGap = hasSubPanel ? 12 : 0;
    const mainChartHeight = dimensions.height - topMargin - 26 - subPanelHeight - subPanelGap;

    if (activeDrawingTool === 'cursor') {
      // Start Pan Dragging
      setIsDragging(true);
      setDragStartX(x);
      setDragStartOffset(panOffset);
    } else if (activeDrawingTool === 'horizontal_line') {
      // Place Horizontal Support/Resistance Line
      if (y >= topMargin && y <= topMargin + mainChartHeight) {
        let minPrice = Math.min(...visibleCandles.map((c) => c.low));
        let maxPrice = Math.max(...visibleCandles.map((c) => c.high));
        const pad = (maxPrice - minPrice) * 0.08 || 1;
        minPrice -= pad;
        maxPrice += pad;
        const clickedPrice = maxPrice - ((y - topMargin) / mainChartHeight) * (maxPrice - minPrice);

        setDrawings((prev) => [
          ...prev,
          {
            id: `hl-${Date.now()}`,
            type: 'horizontal_line',
            price: +clickedPrice.toFixed(asset.decimals),
            color: '#38bdf8',
          },
        ]);
        setActiveDrawingTool('cursor');
      }
    } else if (activeDrawingTool === 'fibonacci') {
      // Place Fibonacci Retracement across visible extrema
      let minP = Math.min(...visibleCandles.map((c) => c.low));
      let maxP = Math.max(...visibleCandles.map((c) => c.high));
      setDrawings((prev) => [
        ...prev,
        {
          id: `fib-${Date.now()}`,
          type: 'fibonacci',
          highPrice: maxP,
          lowPrice: minP,
          color: '#a855f7',
        },
      ]);
      setActiveDrawingTool('cursor');
    }
  };

  // Mouse Move Handler for Panning & Crosshair Inspection
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || visibleCandles.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const leftToolMargin = isDrawingToolbarOpen && activeDrawingTool !== 'cursor' ? (dimensions.width < 640 ? 32 : 36) : 0;
    const rightMargin = dimensions.width < 640 ? 68 : 85;
    const chartWidth = dimensions.width - rightMargin - leftToolMargin;
    const topMargin = 28;
    const hasSubPanel = subPanel !== 'none';
    const subPanelHeight = hasSubPanel ? Math.floor((dimensions.height - topMargin - 26) * 0.26) : 0;
    const subPanelGap = hasSubPanel ? 12 : 0;
    const mainChartHeight = dimensions.height - topMargin - 26 - subPanelHeight - subPanelGap;

    if (isDragging) {
      const candleSpacing = chartWidth / visibleCandles.length;
      const diffCandles = Math.round((x - dragStartX) / candleSpacing);
      const newOffset = Math.max(0, dragStartOffset + diffCandles);
      setPanOffset(newOffset);
    }

    if (x >= leftToolMargin && x <= leftToolMargin + chartWidth && y >= topMargin && y <= dimensions.height - 26) {
      const candleSpacing = chartWidth / visibleCandles.length;
      const index = Math.min(Math.max(0, Math.floor((x - leftToolMargin) / candleSpacing)), visibleCandles.length - 1);
      const candle = visibleCandles[index];

      let minPrice = Math.min(...visibleCandles.map((c) => c.low));
      let maxPrice = Math.max(...visibleCandles.map((c) => c.high));
      const pad = (maxPrice - minPrice) * 0.08 || 1;
      minPrice -= pad;
      maxPrice += pad;
      const price = maxPrice - ((y - topMargin) / mainChartHeight) * (maxPrice - minPrice);

      setHoverData({
        candle,
        x,
        y,
        price,
      });
    } else {
      setHoverData(null);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const currentPrice = visibleCandles[visibleCandles.length - 1]?.close || asset.currentPrice;
  const isUp = asset.priceChange24h >= 0;

  return (
    <div
      ref={containerRef}
      className={`relative bg-[#070a0f] border border-[#1e293b] rounded-2xl overflow-hidden shadow-2xl flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'h-[500px] sm:h-[560px] lg:h-[620px]'
      }`}
    >
      {/* Chart Top Header & Controls */}
      <div className="bg-[#090d14] px-3 sm:px-4 py-2 border-b border-[#1e293b] flex flex-col gap-2 select-none">
        {/* Row 1: Symbol & Price Ticker, Drawing & Radar Toggles, Audio, Fullscreen */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Asset Info & Live Ticker */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-extrabold text-sm sm:text-base text-white font-mono tracking-tight">
                {asset.symbol}
              </span>
              <span className="text-xs text-slate-400 hidden md:inline">{asset.name}</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#1e293b] text-emerald-400 uppercase">
                {asset.category}
              </span>
            </div>

            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span
                className={`font-mono text-base sm:text-lg font-black transition-all duration-150 ${
                  priceFlash === 'up'
                    ? 'text-[#00e676] scale-105 drop-shadow-[0_0_8px_rgba(0,230,118,0.6)]'
                    : priceFlash === 'down'
                    ? 'text-[#f43f5e] scale-105 drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]'
                    : 'text-white'
                }`}
              >
                ${currentPrice.toLocaleString('en-US', { minimumFractionDigits: asset.decimals, maximumFractionDigits: asset.decimals })}
              </span>
              <span
                className={`font-mono text-xs font-bold flex items-center gap-0.5 ${
                  isUp ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                {isUp ? '+' : ''}
                {asset.priceChange24h.toFixed(2)}%
              </span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            {/* Drawing Tools Toggle */}
            <button
              onClick={() => setIsDrawingToolbarOpen(!isDrawingToolbarOpen)}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl font-mono text-xs font-bold transition ${
                isDrawingToolbarOpen
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="Herramientas de dibujo (Líneas, Soporte, Fibonacci)"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dibujo</span>
              {drawings.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              )}
            </button>

            {/* Toggle AI Radar button */}
            <button
              onClick={() => {
                if (radarViewMode === 'hidden') setRadarViewMode('compact');
                else if (radarViewMode === 'compact') setRadarViewMode('expanded');
                else setRadarViewMode('hidden');
              }}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl font-mono text-xs font-bold transition ${
                radarViewMode !== 'hidden'
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                  : 'bg-slate-800/50 text-slate-400 hover:text-white'
              }`}
              title="Modo Radar IA: Expandido / Compacto / Oculto"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Radar</span>
              <span className={`w-1.5 h-1.5 rounded-full ${radarViewMode === 'expanded' ? 'bg-emerald-400' : radarViewMode === 'compact' ? 'bg-amber-400' : 'bg-slate-600'}`}></span>
            </button>

            {/* Quick Indicators Dropdown Menu */}
            <div className="relative">
              <button
                onClick={() => setShowIndicatorsMenu(!showIndicatorsMenu)}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl font-mono text-xs font-bold bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-800 transition"
                title="Capas e Indicadores Técnicos"
              >
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Capas</span>
                <ChevronDown className="w-3 h-3 text-slate-500" />
              </button>

              {showIndicatorsMenu && (
                <div className="absolute right-0 top-10 z-50 w-56 bg-[#0d131f] border border-slate-800 rounded-xl p-2 shadow-2xl space-y-1 text-xs font-mono select-none">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                    Indicadores Superpuestos
                  </div>
                  <button
                    onClick={() => setShowCloud(!showCloud)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 text-left"
                  >
                    <span className="text-slate-200">Nube EMA (9, 21, 50)</span>
                    {showCloud && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                  <button
                    onClick={() => setShowBollinger(!showBollinger)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 text-left"
                  >
                    <span className="text-slate-200">Bandas Bollinger (20, 2)</span>
                    {showBollinger && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                  <button
                    onClick={() => setShowOrderBlocks(!showOrderBlocks)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 text-left"
                  >
                    <span className="text-slate-200">SMC Order Blocks</span>
                    {showOrderBlocks && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                  <button
                    onClick={() => setShowTargets(!showTargets)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 text-left"
                  >
                    <span className="text-slate-200">Objetivos TP / SL</span>
                    {showTargets && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                  <button
                    onClick={() => setShowSignals(!showSignals)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 text-left"
                  >
                    <span className="text-slate-200">Señales GainzAlgo</span>
                    {showSignals && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                  <button
                    onClick={() => setShowVolume(!showVolume)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 text-left"
                  >
                    <span className="text-slate-200">Barras de Volumen</span>
                    {showVolume && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                  <button
                    onClick={() => setShowExtremaTags(!showExtremaTags)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 text-left"
                  >
                    <span className="text-slate-200">Etiquetas MÁX / MÍN</span>
                    {showExtremaTags && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                </div>
              )}
            </div>

            {/* Sound Alert Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-1.5 rounded-lg font-mono text-xs transition ${
                soundEnabled ? 'text-emerald-400 bg-slate-800/60' : 'text-slate-500 bg-slate-800/40'
              }`}
              title={soundEnabled ? 'Alertas sonoras activadas' : 'Alertas sonoras silenciadas'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Quick Execute Signal Button */}
            {gainzSignal && (
              <button
                id="execute-gainz-signal-btn"
                onClick={() => handleQuickExecute(gainzSignal)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-black text-xs shadow-lg transition-all ${
                  gainzSignal.type.includes('BUY')
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black hover:brightness-110 shadow-emerald-500/20'
                    : 'bg-gradient-to-r from-rose-500 to-red-500 text-white hover:brightness-110 shadow-rose-500/20'
                }`}
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">
                  {gainzSignal.type.replace('_', ' ')}
                </span>
                <span>({gainzSignal.confidence}%)</span>
              </button>
            )}

            <button
              id="fullscreen-toggle-btn"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800"
              title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Row 2: Timeframes & Chart Type / Oscillators scrollable strip */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {/* Timeframe Switcher */}
          <div className="flex items-center bg-[#070a0f] p-0.5 sm:p-1 rounded-xl border border-slate-800 shrink-0">
            {timeframes.map((tf) => (
              <button
                key={tf}
                id={`tf-${tf}-btn`}
                onClick={() => onChangeTimeframe(tf)}
                className={`px-2 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold font-mono rounded-lg transition-all ${
                  timeframe === tf
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Chart Style Switcher (Velas, Heikin-Ashi, Línea, Área) */}
            <div className="flex items-center bg-[#070a0f] p-0.5 sm:p-1 rounded-xl border border-slate-800 text-[11px] font-mono">
              <button
                onClick={() => setChartType('candlestick')}
                className={`px-2 py-0.5 sm:py-1 rounded-lg font-bold transition ${
                  chartType === 'candlestick' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Velas Japonesas Estándar"
              >
                Velas
              </button>
              <button
                onClick={() => setChartType('heikin-ashi')}
                className={`px-2 py-0.5 sm:py-1 rounded-lg font-bold transition ${
                  chartType === 'heikin-ashi' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Velas Suavizadas Heikin-Ashi (Filtro de Tendencia)"
              >
                Heikin
              </button>
              <button
                onClick={() => setChartType('area')}
                className={`px-2 py-0.5 sm:py-1 rounded-lg font-bold transition ${
                  chartType === 'area' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Gráfico de Área Neón"
              >
                Área
              </button>
              <button
                onClick={() => setChartType('line')}
                className={`px-2 py-0.5 sm:py-1 rounded-lg font-bold transition ${
                  chartType === 'line' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Gráfico de Línea"
              >
                Línea
              </button>
            </div>

            {/* Sub-Panel Oscillator Switcher (RSI | MACD | Ninguno) */}
            <div className="hidden sm:flex items-center bg-[#070a0f] p-0.5 sm:p-1 rounded-xl border border-slate-800 text-[11px] font-mono">
              <button
                onClick={() => setSubPanel('rsi')}
                className={`px-2 py-0.5 sm:py-1 rounded-lg font-bold transition ${
                  subPanel === 'rsi' ? 'bg-indigo-600/80 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                RSI
              </button>
              <button
                onClick={() => setSubPanel('macd')}
                className={`px-2 py-0.5 sm:py-1 rounded-lg font-bold transition ${
                  subPanel === 'macd' ? 'bg-indigo-600/80 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                MACD
              </button>
              <button
                onClick={() => setSubPanel('none')}
                className={`px-2 py-0.5 sm:py-1 rounded-lg font-bold transition ${
                  subPanel === 'none' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Ocultar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Drawing Tools Bar (Collapsible on Left Edge) */}
      {isDrawingToolbarOpen && (
        <div className="absolute left-2 top-24 z-30 flex flex-col gap-1 bg-[#090d14]/95 backdrop-blur-md border border-slate-800 rounded-xl p-1.5 shadow-2xl animate-fadeIn">
          <div className="flex items-center justify-between pb-1 border-b border-slate-800/80 px-1">
            <span className="text-[9px] font-bold text-slate-400 font-mono">DIBUJO</span>
            <button
              onClick={() => setIsDrawingToolbarOpen(false)}
              className="text-slate-500 hover:text-white p-0.5 rounded"
              title="Ocultar barra de dibujo"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          <button
            onClick={() => setActiveDrawingTool('cursor')}
            className={`p-2 rounded-lg transition ${
              activeDrawingTool === 'cursor'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Cursor / Arrastrar gráfico (Pan & Zoom)"
          >
            <Crosshair className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveDrawingTool('horizontal_line')}
            className={`p-2 rounded-lg transition ${
              activeDrawingTool === 'horizontal_line'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Línea Horizontal (Soporte / Resistencia) - Haz clic en el gráfico"
          >
            <Minus className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveDrawingTool('fibonacci')}
            className={`p-2 rounded-lg transition ${
              activeDrawingTool === 'fibonacci'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Retroceso de Fibonacci Institucional"
          >
            <Sparkles className="w-4 h-4" />
          </button>

          {drawings.length > 0 && (
            <button
              onClick={() => setDrawings([])}
              className="p-2 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition border-t border-slate-800 mt-1"
              title="Borrar todos los dibujos y líneas"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Floating GainzAlgo V2 Radar (Adaptive View) */}
      {gainzSignal && radarViewMode === 'expanded' && (
        <div className="absolute top-24 left-3 right-3 sm:right-auto sm:left-4 z-20 bg-[#090d14]/95 backdrop-blur-md border border-indigo-500/30 rounded-2xl p-3 shadow-2xl text-xs space-y-2 max-w-sm transition animate-fadeIn select-none">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#00e676] animate-ping"></span>
              <span className="font-extrabold text-white font-mono flex items-center gap-1">
                GainzAlgo V2 Radar
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span
                className={`font-mono font-black px-2 py-0.5 rounded text-[10px] ${
                  gainzSignal.type.includes('BUY')
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                }`}
              >
                {gainzSignal.type.replace('_', ' ')}
              </span>
              <button
                onClick={() => setRadarViewMode('compact')}
                className="p-1 text-slate-400 hover:text-white"
                title="Minimizar Radar"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                onClick={() => setRadarViewMode('hidden')}
                className="p-1 text-slate-400 hover:text-rose-400"
                title="Cerrar Radar"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="space-y-1 font-mono text-[11px]">
            <div className="flex items-center justify-between text-slate-400">
              <span>Confluencia Algorítmica:</span>
              <strong className="text-white font-bold">{gainzSignal.confidence}%</strong>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  gainzSignal.type.includes('BUY') ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
                style={{ width: `${gainzSignal.confidence}%` }}
              ></div>
            </div>

            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-slate-400 pt-1">
              <div>R:R: <span className="text-[#38bdf8] font-bold">{gainzSignal.riskRewardRatio}</span></div>
              <div>Delta: <span className="text-emerald-400 font-bold">{gainzSignal.indicators.volumeDelta.replace('_', ' ')}</span></div>
              <div>TP1: <span className="text-emerald-400">${gainzSignal.tp1.toFixed(asset.decimals)}</span></div>
              <div>SL: <span className="text-rose-400">${gainzSignal.sl.toFixed(asset.decimals)}</span></div>
            </div>

            <div className="text-[10px] text-slate-400 italic pt-1 border-t border-slate-800/60 leading-tight">
              {gainzSignal.rationale}
            </div>
          </div>
        </div>
      )}

      {gainzSignal && radarViewMode === 'compact' && (
        <div className="absolute top-24 left-3 sm:left-4 z-20 flex items-center gap-2 bg-[#090d14]/90 backdrop-blur-md border border-slate-800 rounded-xl px-2.5 py-1 shadow-xl text-xs select-none">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00e676] animate-pulse"></span>
          <span className="font-mono text-slate-300 font-bold text-[11px]">
            Radar: <span className={gainzSignal.type.includes('BUY') ? 'text-emerald-400' : 'text-rose-400'}>{gainzSignal.type.replace('_', ' ')} ({gainzSignal.confidence}%)</span>
          </span>
          <button
            onClick={() => setRadarViewMode('expanded')}
            className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 ml-1 px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20"
          >
            Ver
          </button>
          <button
            onClick={() => setRadarViewMode('hidden')}
            className="text-slate-500 hover:text-white p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Floating In-Chart Active Position Cards (Quick Actions) */}
      {symbolPositions.length > 0 && (
        <div className="absolute top-16 right-24 z-20 flex flex-col gap-2 max-w-sm pointer-events-auto">
          {symbolPositions.map((pos) => {
            const isProfit = pos.pnl >= 0;
            return (
              <div
                key={pos.id}
                className="bg-[#090d14]/95 backdrop-blur-md border border-slate-800 rounded-xl p-2.5 shadow-2xl text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-1.5 py-0.2 rounded font-mono font-black text-[10px] ${
                        pos.side === 'long'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                      }`}
                    >
                      {pos.side.toUpperCase()} {pos.leverage}x
                    </span>
                    <span className="font-mono text-slate-400 text-[11px]">
                      ${pos.entryPrice.toFixed(asset.decimals)}
                    </span>
                  </div>

                  <span
                    className={`font-mono font-black text-xs ${
                      isProfit ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isProfit ? '+' : ''}${pos.pnl.toFixed(2)} ({isProfit ? '+' : ''}{pos.pnlPercent.toFixed(1)}%)
                  </span>
                </div>

                {/* Quick Interactive Actions */}
                <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800">
                  {onMoveToBreakeven && (
                    <button
                      onClick={() => onMoveToBreakeven(pos.id)}
                      className="px-2 py-0.5 rounded bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 font-mono text-[10px] font-bold transition"
                      title="Mover Stop Loss al precio de entrada"
                    >
                      BE (0 Riesgo)
                    </button>
                  )}

                  {onPartialClose && (
                    <button
                      onClick={() => onPartialClose(pos.id, 50)}
                      className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-mono text-[10px] font-bold transition"
                      title="Cerrar el 50% de la posición asegurando beneficios"
                    >
                      50% TP
                    </button>
                  )}

                  {onClosePosition && (
                    <button
                      onClick={() => onClosePosition(pos.id)}
                      className="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-mono text-[10px] font-bold transition flex items-center gap-0.5 ml-auto"
                      title="Cerrar posición a mercado"
                    >
                      <X className="w-3 h-3" />
                      <span>Cerrar</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Candlestick Canvas with Wheel Zoom, Drag Pan, and Mobile Pinch-to-Zoom */}
      <div 
        className="relative flex-1 w-full h-full cursor-crosshair select-none overflow-hidden"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          setIsDragging(false);
          setHoverData(null);
        }}
      >
        <canvas
          ref={canvasRef}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="w-full h-full block touch-none"
        />

        {/* Floating On-Canvas Navigation & Zoom Pill (Bottom Right) */}
        <div className="absolute bottom-3 right-2 sm:right-24 z-30 flex items-center gap-1.5 bg-[#090d14]/90 backdrop-blur-md border border-slate-800 rounded-xl p-1 shadow-2xl">
          {panOffset > 0 && (
            <button
              onClick={handleResetView}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[10px] font-bold shadow-md transition animate-pulse"
              title="Volver a las velas actuales en directo"
            >
              <RotateCcw className="w-3 h-3" />
              <span>En vivo ⇥</span>
            </button>
          )}

          <button
            onClick={handleZoomIn}
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white transition"
            title="Acercar (Zoom In)"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleZoomOut}
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white transition"
            title="Alejar (Zoom Out)"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Footer Indicators & Live Feed Bar */}
      <div className="bg-[#090d14] border-t border-[#1e293b] px-4 py-1.5 text-[11px] font-mono text-slate-400 flex items-center justify-between select-none">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1 text-slate-300">
            <Activity className="w-3 h-3 text-[#00e676]" />
            Gainz Cloud: <span className="text-[#00e676]">EMA 9</span> / <span className="text-[#38bdf8]">21</span> / <span className="text-[#a855f7]">50</span>
          </span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:flex items-center gap-1">
            RSI(14): <strong className="text-white">{calculateRSI(candles)}</strong>
          </span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="hidden md:flex items-center gap-1">
            SMC Blocks: <strong className="text-emerald-400">{orderBlocks.length} Zonas</strong>
          </span>
          <span className="hidden lg:inline text-slate-600">|</span>
          <div className="flex items-center gap-1 text-slate-500 text-[10px]">
            <span>Zoom: {candleZoomCount} velas</span>
            {panOffset > 0 && <span className="text-amber-400 font-bold">({panOffset} en el pasado)</span>}
          </div>
        </div>

        <div className="flex items-center gap-3 text-[10px]">
          {hoverData?.candle ? (
            <div className="flex items-center gap-2 text-slate-300">
              <span>O: <strong className="text-white">{hoverData.candle.open}</strong></span>
              <span>H: <strong className="text-white">{hoverData.candle.high}</strong></span>
              <span>L: <strong className="text-white">{hoverData.candle.low}</strong></span>
              <span>C: <strong className="text-white">{hoverData.candle.close}</strong></span>
              <span>Vol: <strong className="text-white">{hoverData.candle.volume}</strong></span>
            </div>
          ) : (
            <span className="text-slate-500">Rueda del ratón para Zoom · Arrastra para Desplazar · Herramientas de Dibujo a la izquierda</span>
          )}
        </div>
      </div>
    </div>
  );
};
