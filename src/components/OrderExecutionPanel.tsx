import React, { useState, useEffect } from 'react';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Zap, 
  ShieldAlert, 
  Percent, 
  Calculator, 
  DollarSign, 
  Info,
  CheckCircle,
  SlidersHorizontal
} from 'lucide-react';
import { 
  AccountMode, 
  GainzSignal, 
  MarketAsset, 
  OrderSide, 
  OrderType, 
  Position 
} from '../types';

interface OrderExecutionPanelProps {
  asset: MarketAsset;
  currentPrice: number;
  freeMargin: number;
  currentBalance?: number;
  accountMode: AccountMode;
  gainzSignal: GainzSignal | null;
  gainzSettings?: any;
  onOpenWalletModal?: () => void;
  onOpenPosition: (positionData: {
    symbol: string;
    side: OrderSide;
    orderType: OrderType;
    limitPrice?: number;
    amount: number;
    leverage: number;
    tp: number;
    sl: number;
    gainzSignalType?: string;
  }) => void;
}

export const OrderExecutionPanel: React.FC<OrderExecutionPanelProps> = ({
  asset,
  currentPrice,
  freeMargin,
  currentBalance = 0,
  accountMode,
  gainzSignal,
  onOpenWalletModal,
  onOpenPosition,
}) => {
  const [side, setSide] = useState<OrderSide>('long');
  const [orderType, setOrderType] = useState<OrderType>('market');
  const [limitPrice, setLimitPrice] = useState<number>(currentPrice);
  const [marginAmount, setMarginAmount] = useState<string>('50');
  const [leverage, setLeverage] = useState<number>(10);
  const [tp, setTp] = useState<string>('');
  const [sl, setSl] = useState<string>('');
  const [useGainzSignal, setUseGainzSignal] = useState(false);
  const [isSuccessFeedback, setIsSuccessFeedback] = useState(false);

  // Automatically adapt default margin if current margin exceeds freeMargin or upon real funds arrival
  useEffect(() => {
    if (freeMargin > 0) {
      const cur = parseFloat(marginAmount);
      if (isNaN(cur) || cur > freeMargin || cur <= 0) {
        let sensible = 25;
        if (freeMargin <= 25) {
          sensible = Math.max(1, Math.floor(freeMargin));
        } else if (freeMargin <= 100) {
          sensible = Math.floor(freeMargin * 0.25);
        } else if (freeMargin <= 1000) {
          sensible = Math.min(100, Math.floor(freeMargin * 0.2));
        } else {
          sensible = Math.min(500, Math.floor(freeMargin * 0.1));
        }
        setMarginAmount(Math.max(1, sensible).toString());
      }
    }
  }, [freeMargin]);

  // Only sync limit price when the selected asset actually changes, NOT on every live price tick!
  const prevSymbolRef = React.useRef(asset.symbol);
  useEffect(() => {
    if (prevSymbolRef.current !== asset.symbol) {
      prevSymbolRef.current = asset.symbol;
      setLimitPrice(currentPrice);
      setTp('');
      setSl('');
      setUseGainzSignal(false);
    }
  }, [asset.symbol, currentPrice]);

  // Load GainzAlgo V2 Signal into ticket when requested
  const handleLoadGainzSignal = () => {
    if (!gainzSignal) return;
    const isBullish = gainzSignal.type.includes('BUY');
    setSide(isBullish ? 'long' : 'short');
    setLimitPrice(gainzSignal.price);
    setTp(gainzSignal.tp2.toString());
    setSl(gainzSignal.sl.toString());
    setUseGainzSignal(true);
  };

  const parsedMargin = parseFloat(marginAmount) || 0;
  const positionValue = parsedMargin * leverage;
  const contracts = positionValue / (currentPrice || 1);

  // Liquidation Price calculation (approximate isolated margin formula)
  const calcLiquidationPrice = () => {
    if (!currentPrice || leverage <= 1) return 0;
    const mm = 0.005; // maintenance margin rate 0.5%
    if (side === 'long') {
      return currentPrice * (1 - 1 / leverage + mm);
    } else {
      return currentPrice * (1 + 1 / leverage - mm);
    }
  };

  const liqPrice = calcLiquidationPrice();

  // Quick percent and fixed margin selection (Minimum 1 USDT)
  const handleSelectPercent = (pct: number) => {
    if (freeMargin <= 0) return;
    const calculated = (freeMargin * pct) / 100;
    const finalAmount = Math.max(1, Math.min(freeMargin, +(Math.round(calculated * 100) / 100).toFixed(2)));
    setMarginAmount(finalAmount.toString());
  };

  const handleSelectFixedMargin = (val: number) => {
    if (freeMargin <= 0) {
      setMarginAmount(val.toString());
      return;
    }
    const finalAmount = Math.max(1, Math.min(freeMargin, val));
    setMarginAmount(finalAmount.toString());
  };

  // Submit Order
  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedMargin < 1 || parsedMargin > freeMargin) return;

    const parsedTp = parseFloat(tp) || (side === 'long' ? currentPrice * 1.05 : currentPrice * 0.95);
    const parsedSl = parseFloat(sl) || (side === 'long' ? currentPrice * 0.97 : currentPrice * 1.03);

    onOpenPosition({
      symbol: asset.symbol,
      side,
      orderType,
      limitPrice: orderType === 'limit' ? limitPrice : undefined,
      amount: positionValue,
      leverage,
      tp: +parsedTp.toFixed(asset.decimals),
      sl: +parsedSl.toFixed(asset.decimals),
      gainzSignalType: useGainzSignal ? gainzSignal?.type : undefined,
    });

    setIsSuccessFeedback(true);
    setTimeout(() => setIsSuccessFeedback(false), 1200);
  };

  const isLong = side === 'long';

  return (
    <div className="bg-[#0f141c] border border-[#1e293b] rounded-2xl p-4 shadow-xl flex flex-col justify-between select-none">
      <div>
        {/* Header & Quick Signal Pre-fill */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#00e676]" />
            <h3 className="font-extrabold text-sm text-white font-['JetBrains_Mono']">
              ORDEN & EJECUCIÓN
            </h3>
          </div>

          {gainzSignal && (
            <button
              id="apply-gainz-levels-btn"
              onClick={handleLoadGainzSignal}
              className="text-[11px] font-bold px-2 py-1 rounded-lg bg-[#00e676]/10 text-[#00e676] border border-[#00e676]/30 hover:bg-[#00e676]/20 transition flex items-center gap-1"
              title="Cargar niveles óptimos calculados por GainzAlgo V2"
            >
              <Zap className="w-3 h-3 fill-current" />
              <span>Cargar Señal V2</span>
            </button>
          )}
        </div>

        {/* Long / Short Selector Tabs */}
        <div className="grid grid-cols-2 gap-2 mt-3 p-1 bg-[#090d14] rounded-xl border border-slate-800">
          <button
            id="order-side-long-btn"
            type="button"
            onClick={() => {
              setSide('long');
              setUseGainzSignal(false);
            }}
            className={`py-2 px-3 rounded-lg font-extrabold text-xs font-['JetBrains_Mono'] flex items-center justify-center gap-1.5 transition-all ${
              isLong
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            LONG (COMPRA)
          </button>

          <button
            id="order-side-short-btn"
            type="button"
            onClick={() => {
              setSide('short');
              setUseGainzSignal(false);
            }}
            className={`py-2 px-3 rounded-lg font-extrabold text-xs font-['JetBrains_Mono'] flex items-center justify-center gap-1.5 transition-all ${
              !isLong
                ? 'bg-gradient-to-r from-rose-500 to-red-500 text-white shadow-lg shadow-rose-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ArrowDownRight className="w-4 h-4" />
            SHORT (VENTA)
          </button>
        </div>

        {/* Order Type & Leverage Bar */}
        <div className="flex items-center justify-between gap-2 mt-3 text-xs">
          {/* Order Types */}
          <div className="flex items-center bg-[#090d14] p-1 rounded-lg border border-slate-800">
            {(['market', 'limit'] as OrderType[]).map((type) => (
              <button
                key={type}
                type="button"
                id={`order-type-${type}-btn`}
                onClick={() => setOrderType(type)}
                className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase transition ${
                  orderType === type
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {/* Leverage Pills */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Apalancamiento:</span>
            <div className="flex items-center bg-[#090d14] p-1 rounded-lg border border-slate-800">
              {[5, 10, 20, 50].map((lev) => (
                <button
                  key={lev}
                  type="button"
                  onClick={() => setLeverage(lev)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition ${
                    leverage === lev
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lev}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Inputs Section */}
        <form onSubmit={handleSubmitOrder} className="mt-3 space-y-3">
          {/* Limit Price Input if Limit Order */}
          {orderType === 'limit' && (
            <div>
              <label className="text-[11px] text-slate-400 font-semibold block mb-1">
                Precio Límite
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-indigo-500"
                />
                <span className="absolute right-3 top-2.5 text-xs text-slate-500 font-mono">
                  USDT
                </span>
              </div>
            </div>
          )}

          {/* Margin Amount Input */}
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-slate-400 font-semibold">Margen Inicial (Mín. $1 USDT)</span>
              <span className="text-slate-400 font-mono">
                Disp: <strong className="text-white">${freeMargin.toFixed(2)}</strong>
              </span>
            </div>
            <div className="relative">
              <input
                id="margin-amount-input"
                type="number"
                min="1"
                step="any"
                max={freeMargin > 0 ? freeMargin : undefined}
                value={marginAmount}
                onChange={(e) => setMarginAmount(e.target.value)}
                className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                placeholder="Mínimo 1 USDT"
                required
              />
              <span className="absolute right-3 top-2.5 text-xs text-slate-500 font-mono">
                USDT
              </span>
            </div>

            {/* Quick Presets & Margin Chips (From $1 up to balance) */}
            <div className="grid grid-cols-6 gap-1 mt-1.5 text-[10px] font-mono">
              {[1, 5, 10, 25].map((amt) => (
                <button
                  key={`fix-${amt}`}
                  type="button"
                  onClick={() => handleSelectFixedMargin(amt)}
                  className={`py-1 rounded-lg border font-bold transition ${
                    parsedMargin === amt
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-[#090d14] hover:bg-slate-800 border-slate-800/80 text-slate-300'
                  }`}
                >
                  ${amt}
                </button>
              ))}
              {[50, 100].map((pct) => (
                <button
                  key={`pct-${pct}`}
                  type="button"
                  onClick={() => handleSelectPercent(pct)}
                  className="py-1 bg-[#090d14] hover:bg-slate-800 border border-slate-800/80 rounded-lg text-slate-400 hover:text-white font-bold transition"
                >
                  {pct}%
                </button>
              ))}
            </div>

            {/* Insufficient Funds / Deposit Helper OR Real Money Ready Confirmation */}
            {freeMargin < 1 ? (
              <div className="mt-2.5 p-3 rounded-xl bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-slate-900 border border-amber-500/40 text-xs text-amber-300 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold font-mono flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-amber-400" />
                    {currentBalance > 0
                      ? `Margen Agotado (Saldo: $${currentBalance.toFixed(2)})`
                      : 'Cuenta Real: Saldo $0.00 USDT'}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono font-bold uppercase">
                    CUENTA REAL
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {currentBalance > 0
                    ? 'Tus fondos reales están en posiciones activas. Cierra posiciones para liberar margen o deposita más fondos verificados para continuar operando.'
                    : 'Saldo en $0.00 USDT. Conecta tu API oficial de Binance o realiza un depósito on-chain verificado con TXID real para fondear tu cuenta.'}
                </p>
                {onOpenWalletModal && (
                  <button
                    type="button"
                    onClick={onOpenWalletModal}
                    className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-extrabold text-xs font-mono transition flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20"
                  >
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    <span>DEPOSITAR / VERIFICAR TXID REAL</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-2.5 p-2 px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold font-mono text-[11px]">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>DINERO REAL VERIFICADO</span>
                </div>
                <span className="font-mono text-[11px] text-slate-300">
                  Disp:{' '}
                  <strong className="text-emerald-400 font-extrabold">
                    ${freeMargin.toFixed(2)} USDT
                  </strong>
                </span>
              </div>
            )}
          </div>

          {/* Take Profit & Stop Loss */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-emerald-400 font-semibold">Take Profit (TP)</span>
              </div>
              <input
                id="order-tp-input"
                type="number"
                step="any"
                value={tp}
                onChange={(e) => setTp(e.target.value)}
                placeholder={gainzSignal ? gainzSignal.tp2.toFixed(asset.decimals) : 'Precio TP'}
                className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono text-emerald-400 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-rose-400 font-semibold">Stop Loss (SL)</span>
              </div>
              <input
                id="order-sl-input"
                type="number"
                step="any"
                value={sl}
                onChange={(e) => setSl(e.target.value)}
                placeholder={gainzSignal ? gainzSignal.sl.toFixed(asset.decimals) : 'Precio SL'}
                className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono text-rose-400 placeholder:text-slate-600 focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          {/* Order Summary Specs */}
          <div className="bg-[#090d14] rounded-xl p-2.5 border border-slate-800 text-[11px] font-mono space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span>Valor Posición:</span>
              <span className="text-white font-bold">${positionValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>Contratos:</span>
              <span className="text-slate-300">{contracts.toFixed(4)} {asset.symbol.split('/')[0]}</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>Precio Liquidación Est.:</span>
              <span className="text-amber-400 font-bold">${liqPrice.toFixed(asset.decimals)}</span>
            </div>
          </div>

          {/* Execution Submit Button */}
          {freeMargin < 1 ? (
            <button
              id="submit-order-deposit-btn"
              type="button"
              onClick={onOpenWalletModal}
              className="w-full py-3 px-4 rounded-xl font-extrabold text-sm font-['JetBrains_Mono'] tracking-wide bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black shadow-lg shadow-amber-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4 fill-black" />
              <span>DEPOSITAR / RECIBIR DINERO REAL</span>
            </button>
          ) : (
            <button
              id="submit-order-btn"
              type="submit"
              disabled={parsedMargin < 1 || parsedMargin > freeMargin}
              className={`w-full py-3 px-4 rounded-xl font-extrabold text-sm font-['JetBrains_Mono'] tracking-wide shadow-lg transition-all flex items-center justify-center gap-2 ${
                isSuccessFeedback
                  ? 'bg-emerald-500 text-black'
                  : isLong
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black shadow-emerald-500/20 active:scale-[0.98]'
                  : 'bg-gradient-to-r from-rose-500 to-red-500 hover:from-rose-400 hover:to-red-400 text-white shadow-rose-500/20 active:scale-[0.98]'
              } disabled:opacity-40 disabled:pointer-events-none`}
            >
              {isSuccessFeedback ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>¡ORDEN EJECUTADA!</span>
                </>
              ) : (
                <>
                  {isLong ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                  <span>
                    EJECUTAR {isLong ? 'LONG' : 'SHORT'} ({accountMode === 'real' ? 'CUENTA REAL' : 'DEMO'})
                  </span>
                </>
              )}
            </button>
          )}
        </form>
      </div>

      {/* Account Safety Badge */}
      <div className="mt-3 pt-2 border-t border-slate-800 text-[10px] text-slate-500 flex items-center justify-between">
        <span className="flex items-center gap-1">
          <ShieldAlert className="w-3 h-3 text-slate-400" />
          Protección GainzAlgo V2: SL dinámico
        </span>
        <span className="font-mono text-slate-400 uppercase">{accountMode}</span>
      </div>
    </div>
  );
};
