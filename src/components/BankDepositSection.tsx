import React, { useState } from 'react';
import {
  Landmark,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ExternalLink,
  RefreshCw,
  CreditCard,
} from 'lucide-react';
import { WalletTransaction, ReceivingWallets } from '../types';
import { ReceivingWalletSetupCard } from './ReceivingWalletSetupCard';
import { apiFetch } from '../utils/apiClient';

interface BankDepositSectionProps {
  currentBalance: number;
  onUpdateBalance: (newBalance: number) => void;
  onAddTransaction: (tx: WalletTransaction) => void;
  receivingWallets: ReceivingWallets;
  onUpdateReceivingWallets: (updated: ReceivingWallets) => void;
  web3Address?: string | null;
  onConnectWeb3?: () => void;
}

type FiatRegion = 'USD' | 'EUR' | 'MXN' | 'COP' | 'ARS';

const FIAT_OPTIONS: Array<{
  region: FiatRegion;
  label: string;
  flag: string;
  methods: string;
}> = [
  { region: 'USD', label: 'Dólar (USD)', flag: '🇺🇸', methods: 'Transferencia Bancaria / Tarjeta / Zelle P2P' },
  { region: 'EUR', label: 'Euro (EUR)', flag: '🇪🇺', methods: 'SEPA Instantáneo / Tarjeta Visa/MC' },
  { region: 'MXN', label: 'Peso MX (MXN)', flag: '🇲🇽', methods: 'SPEI 24/7 / BBVA / Tarjeta' },
  { region: 'COP', label: 'Peso CO (COP)', flag: '🇨🇴', methods: 'PSE / Bancolombia / Nequi' },
  { region: 'ARS', label: 'Peso AR (ARS)', flag: '🇦🇷', methods: 'CBU / CVU / Mercado Pago P2P' },
];

export const BankDepositSection: React.FC<BankDepositSectionProps> = ({
  currentBalance,
  onUpdateBalance,
  onAddTransaction,
  receivingWallets,
  onUpdateReceivingWallets,
  web3Address,
  onConnectWeb3,
}) => {
  const [selectedRegion, setSelectedRegion] = useState<FiatRegion>('USD');
  const [selectedNetwork, setSelectedNetwork] = useState<'USDT (BEP20)' | 'USDT (TRC20)' | 'USDT (ERC20)'>('USDT (BEP20)');
  const [copiedAddr, setCopiedAddr] = useState(false);

  const [txHashInput, setTxHashInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<{
    type: 'success' | 'error';
    message: string;
    txHash?: string;
    explorerUrl?: string;
  } | null>(null);

  const activeVaultAddress =
    selectedNetwork === 'USDT (TRC20)'
      ? receivingWallets.trc20
      : selectedNetwork === 'USDT (ERC20)'
      ? receivingWallets.erc20
      : receivingWallets.bep20;
  const currentFiat = FIAT_OPTIONS.find((f) => f.region === selectedRegion) || FIAT_OPTIONS[0];

  const handleCopyAddress = () => {
    if (!activeVaultAddress) return;
    navigator.clipboard.writeText(activeVaultAddress);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 2500);
  };

  const handleVerifyFiatUsdtTxid = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTx = txHashInput.trim();
    if (!cleanTx || cleanTx.length < 16) {
      setVerifyNotice({
        type: 'error',
        message: 'Ingresa el TXID (Hash real de transacción) generado cuando enviaste los USDT comprados con tu banco o tarjeta.',
      });
      return;
    }

    setIsVerifying(true);
    setVerifyNotice(null);

    try {
      const res = await apiFetch('/api/verify-binance-txid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          txHash: cleanTx,
          network: selectedNetwork,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo verificar este TXID en la blockchain.');
      }

      const verifiedAmount = data.creditedAmount || data.amount || 0;
      const newTx: WalletTransaction = {
        id: `tx-fiat-${Date.now()}`,
        type: 'deposit',
        amount: verifiedAmount,
        network: data.network || selectedNetwork,
        destinationAddress: activeVaultAddress,
        txHash: cleanTx,
        explorerUrl: data.explorerUrl,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        source: 'binance_direct',
        tokenSymbol: 'USDT',
        note: `Depósito real vía On-Ramp Fiat (${selectedRegion}) verificado en blockchain`,
      };

      onUpdateBalance(typeof data.newBalanceUsdt === 'number' ? data.newBalanceUsdt : currentBalance + verifiedAmount);
      onAddTransaction(newTx);
      setVerifyNotice({
        type: 'success',
        message: data.message || `¡Depósito real verificado! +$${verifiedAmount.toFixed(2)} USDT acreditados.`,
        txHash: cleanTx,
        explorerUrl: data.explorerUrl,
      });
      setTxHashInput('');
    } catch (err: any) {
      setVerifyNotice({
        type: 'error',
        message: err?.message || 'Error al verificar la transacción en blockchain.',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Fiat On-Ramp Header */}
      <div className="p-4 bg-gradient-to-r from-blue-600/15 via-indigo-500/10 to-[#090d14] border border-blue-500/30 rounded-2xl shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0 shadow-md">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <span>COMPRA USDT CON BANCO / TARJETA (ON-RAMP REAL)</span>
                <span className="text-[9px] px-2 py-0.5 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  100% VERIFICADO
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Compra USDT reales usando transferencia bancaria o tarjeta en Binance P2P / Fiat y verifica el TXID on-chain para acreditarlo automáticamente.
              </p>
            </div>
          </div>
          <div className="text-right px-3.5 py-1.5 bg-[#090d14]/90 rounded-xl border border-slate-800 font-mono shrink-0">
            <div className="text-[9px] text-slate-400 uppercase">Saldo Real</div>
            <div className="text-sm font-extrabold text-emerald-400">
              ${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
            </div>
          </div>
        </div>

        {/* Currency Selector */}
        <div className="pt-2 border-t border-slate-800/80">
          <div className="text-[10px] text-slate-400 font-mono uppercase mb-1.5">
            1. Selecciona tu divisa bancaria / tarjeta:
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-xs font-mono">
            {FIAT_OPTIONS.map((f) => (
              <button
                key={f.region}
                type="button"
                onClick={() => setSelectedRegion(f.region)}
                className={`py-2 px-2.5 rounded-xl border text-left transition flex items-center gap-2 ${
                  selectedRegion === f.region
                    ? 'bg-blue-600/25 border-blue-500 text-white font-bold shadow-md shadow-blue-500/20'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                <span className="text-base">{f.flag}</span>
                <span className="text-[11px] font-bold">{f.region}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Step 2: Official Regulated Fiat Portals */}
      <div className="p-4 bg-[#090d14] rounded-2xl border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-blue-400" />
            <span>2. ADQUIRIR USDT CON {currentFiat.label}</span>
          </span>
          <span className="text-[10px] text-slate-400 font-mono">{currentFiat.methods}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={`https://www.binance.com/es/crypto/buy/${selectedRegion}/USDT`}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold flex items-center justify-center gap-2 transition"
          >
            <span>Comprar USDT con Tarjeta ({selectedRegion})</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <a
            href={`https://p2p.binance.com/es/trade/all-payments/USDT?fiat=${selectedRegion}`}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/40 text-xs font-mono font-bold flex items-center justify-center gap-2 transition"
          >
            <span>Transferencia Bancaria Binance P2P ({selectedRegion})</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Step 3: Copy Vault Address */}
        <div className="pt-2 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-300 font-semibold">3. Envía los USDT comprados a tu Dirección Oficial:</span>
            <div className="flex gap-1">
              {(['USDT (BEP20)', 'USDT (TRC20)', 'USDT (ERC20)'] as const).map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => setSelectedNetwork(net)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    selectedNetwork === net
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {net.replace('USDT ', '')}
                </button>
              ))}
            </div>
          </div>

          <ReceivingWalletSetupCard
            receivingWallets={receivingWallets}
            onUpdateReceivingWallets={onUpdateReceivingWallets}
            selectedNetwork={selectedNetwork}
            web3Address={web3Address}
            onConnectWeb3={onConnectWeb3}
            compact
          />

          {activeVaultAddress ? (
            <div className="flex items-center gap-2 bg-[#06090e] p-2.5 rounded-xl border border-slate-800">
              <code className="text-xs font-mono text-cyan-300 font-bold break-all flex-1">
                {activeVaultAddress}
              </code>
              <button
                type="button"
                onClick={handleCopyAddress}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center gap-1 shrink-0"
              >
                {copiedAddr ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedAddr ? 'Copiada' : 'Copiar'}</span>
              </button>
            </div>
          ) : (
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 font-mono">
              Guarda arriba tu dirección {selectedNetwork} real antes de enviar fondos.
            </div>
          )}
        </div>
      </div>

      {/* Step 4: Mandatory On-Chain TXID Verification */}
      <form onSubmit={handleVerifyFiatUsdtTxid} className="p-4 bg-[#090d14] rounded-2xl border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            4. VALIDAR TXID DE TU ENVÍO PARA ACREDITAR SALDO REAL
          </span>
          <span className="text-[10px] text-emerald-400 font-mono">Validación RPC en vivo</span>
        </div>

        <div>
          <label className="text-[11px] text-slate-300 font-semibold block mb-1">
            Hash de Transacción (TXID) obligatorio:
          </label>
          <input
            type="text"
            value={txHashInput}
            onChange={(e) => setTxHashInput(e.target.value)}
            placeholder="0x... (BEP20/ERC20) o Hash de 64 caracteres (TRC20)"
            className="w-full bg-[#0d131c] border border-slate-700/80 rounded-xl px-3 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            required
          />
        </div>

        {verifyNotice && (
          <div
            className={`p-3 rounded-xl text-xs flex items-start gap-2.5 ${
              verifyNotice.type === 'success'
                ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
            }`}
          >
            {verifyNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 space-y-1">
              <div className="font-bold">{verifyNotice.message}</div>
              {verifyNotice.explorerUrl && (
                <a
                  href={verifyNotice.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400 underline text-[11px] font-mono inline-flex items-center gap-1"
                >
                  <span>Ver transacción verificada en el explorador</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isVerifying || txHashInput.trim().length < 16}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50"
        >
          {isVerifying ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>VERIFICANDO TRANSACCIÓN EN BLOCKCHAIN...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>VERIFICAR TXID Y ACREDITAR SALDO REAL</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
