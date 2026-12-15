import React, { useState } from 'react';
import { 
  MarketAsset, 
  GainzSignal, 
  GainzAlgoSettings, 
  Timeframe 
} from '../types';
import { 
  Radio, 
  Zap, 
  Sliders, 
  TrendingUp, 
  TrendingDown, 
  Search, 
  Filter, 
  ChevronRight, 
  ArrowUpRight, 
  ArrowDownRight, 
  Volume2 
} from 'lucide-react';

interface GainzAlgoScannerProps {
  assets: MarketAsset[];
  selectedAsset: MarketAsset;
  onSelectAsset: (asset: MarketAsset) => void;
  scannerSignals: Record<string, GainzSignal>;
  gainzSettings: GainzAlgoSettings;
  onUpdateSettings: (settings: Partial<GainzAlgoSettings>) => void;
  onExecuteSignal: (signal: GainzSignal) => void;
}

export const GainzAlgoScanner: React.FC<GainzAlgoScannerProps> = ({
  assets,
  selectedAsset,
  onSelectAsset,
  scannerSignals,
  gainzSettings,
  onUpdateSettings,
  onExecuteSignal,
}) => {
  const [filterCategory, setFilterCategory] = useState<'all' | 'crypto' | 'forex' | 'indices'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyStrongSignals, setOnlyStrongSignals] = useState(false);

  const filteredAssets = assets.filter((asset) => {
    const matchesCategory =
      filterCategory === 'all' ||
      (filterCategory === 'crypto' && asset.category === 'crypto') ||
      (filterCategory === 'forex' && (asset.category === 'forex' || asset.category === 'commodities')) ||
      (filterCategory === 'indices' && asset.category === 'indices');

    const matchesSearch =
      asset.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.name.toLowerCase().includes(searchQuery.toLowerCase());

    const signal = scannerSignals[asset.symbol];
    const matchesStrong = onlyStrongSignals ? signal?.type.includes('STRONG') : true;

    return matchesCategory && matchesSearch && matchesStrong;
  });

  return (
    <div className="bg-[#0f141c] border border-[#1e293b] rounded-2xl p-4 shadow-xl select-none flex flex-col h-full">
      {/* Header & GainzAlgo V2 Scanner Title */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#00e676] animate-pulse"></div>
          <h3 className="font-extrabold text-sm text-white font-['JetBrains_Mono']">
            ESCANER GAINZALGO V2
          </h3>
        </div>

        {/* Sensitivity Pills */}
        <div className="flex items-center bg-[#090d14] p-0.5 rounded-lg border border-slate-800">
          {(['scalping', 'day', 'swing'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => onUpdateSettings({ sensitivity: mode })}
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition ${
                gainzSettings.sensitivity === mode
                  ? 'bg-slate-700 text-[#00e676]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-2 mb-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            placeholder="Buscar activo (BTC, ETH, ORO, EUR)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#090d14] border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-700"
          />
        </div>

        <div className="flex items-center justify-between gap-1 text-[10px]">
          <div className="flex items-center gap-1">
            {(['all', 'crypto', 'forex', 'indices'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-2 py-1 rounded-md font-bold uppercase transition ${
                  filterCategory === cat
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {cat === 'all' ? 'Todos' : cat}
              </button>
            ))}
          </div>

          <button
            onClick={() => setOnlyStrongSignals(!onlyStrongSignals)}
            className={`px-2 py-0.5 rounded font-bold transition flex items-center gap-1 ${
              onlyStrongSignals
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Zap className="w-2.5 h-2.5" /> Solo Strong
          </button>
        </div>
      </div>

      {/* Watchlist & Live Signal List */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {filteredAssets.map((asset) => {
          const signal = scannerSignals[asset.symbol];
          const isSelected = selectedAsset.symbol === asset.symbol;
          const isUp = asset.priceChange24h >= 0;
          const isBull = signal?.type.includes('BUY') ?? true;

          return (
            <div
              key={asset.symbol}
              onClick={() => onSelectAsset(asset)}
              className={`p-2.5 rounded-xl border transition cursor-pointer ${
                isSelected
                  ? 'bg-slate-800/80 border-[#00e676]/60 shadow-md shadow-[#00e676]/5'
                  : 'bg-[#090d14] border-slate-800/80 hover:bg-slate-800/40 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-xs text-white font-['JetBrains_Mono']">
                      {asset.symbol}
                    </span>
                    <span className="text-[10px] text-slate-400">{asset.name}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-xs font-bold text-slate-200">
                      ${asset.currentPrice.toLocaleString('en-US', { minimumFractionDigits: asset.decimals })}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        isUp ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isUp ? '+' : ''}
                      {asset.priceChange24h.toFixed(2)}%
                    </span>
                  </div>
                </div>

                {/* Signal Badge & Execution */}
                {signal && (
                  <div className="text-right flex flex-col items-end gap-1">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold font-['JetBrains_Mono'] flex items-center gap-1 ${
                        isBull
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {isBull ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {signal.type.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Confianza: <strong className="text-white">{signal.confidence}%</strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Collapsed Signal Levels Preview when selected */}
              {signal && isSelected && (
                <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono">
                  <div className="flex items-center gap-2 text-slate-400">
                    <span>TP2: <strong className="text-emerald-400">{signal.tp2.toFixed(asset.decimals)}</strong></span>
                    <span>SL: <strong className="text-rose-400">{signal.sl.toFixed(asset.decimals)}</strong></span>
                    <span>R:R: <strong className="text-[#38bdf8]">{signal.riskRewardRatio}</strong></span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onExecuteSignal(signal);
                    }}
                    className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-black font-bold text-[10px] transition"
                  >
                    1-Click Trade
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
