import React, { useState, useEffect } from 'react';
import { Wallet, Check, AlertCircle, RefreshCw, ExternalLink, ShieldCheck } from 'lucide-react';
import { ReceivingWallets } from '../types';
import { apiFetch } from '../utils/apiClient';

interface ReceivingWalletSetupCardProps {
  receivingWallets: ReceivingWallets;
  onUpdateReceivingWallets: (updated: ReceivingWallets) => void;
  selectedNetwork: string;
  web3Address?: string | null;
  onConnectWeb3?: () => void;
  compact?: boolean;
}

export const ReceivingWalletSetupCard: React.FC<ReceivingWalletSetupCardProps> = ({
  receivingWallets,
  onUpdateReceivingWallets,
  selectedNetwork,
  web3Address,
  onConnectWeb3,
  compact = false,
}) => {
  const netKey: keyof ReceivingWallets = selectedNetwork.toUpperCase().includes('TRC20')
    ? 'trc20'
    : selectedNetwork.toUpperCase().includes('ERC20')
    ? 'erc20'
    : selectedNetwork.toUpperCase().includes('SOL')
    ? 'sol'
    : 'bep20';

  const [inputAddr, setInputAddr] = useState(receivingWallets[netKey] || '');
  const [saving, setSaving] = useState(false);
  const [checkingBalance, setCheckingBalance] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [onChainInfo, setOnChainInfo] = useState<{
    usdtBalance: number;
    nativeBalance: number;
    nativeSymbol: string;
    explorerUrl: string;
  } | null>(null);

  useEffect(() => {
    setInputAddr(receivingWallets[netKey] || '');
    setOnChainInfo(null);
    setStatusMsg(null);
  }, [netKey, receivingWallets]);

  const handleSave = async (addrToSave: string) => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch('/api/receiving-wallets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [netKey]: addrToSave.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Dirección inválida.');
      }
      onUpdateReceivingWallets(data.receivingWallets);
      setStatusMsg({
        type: 'success',
        text: addrToSave.trim()
          ? `Dirección real (${netKey.toUpperCase()}) guardada para verificar depósitos.`
          : `Dirección (${netKey.toUpperCase()}) limpiada.`,
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Error guardando dirección.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCheckOnChainBalance = async () => {
    const addr = (inputAddr || receivingWallets[netKey] || '').trim();
    if (!addr || netKey === 'sol') return;
    setCheckingBalance(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch('/api/onchain-wallet-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ network: netKey, address: addr }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo leer el saldo on-chain.');
      }
      setOnChainInfo({
        usdtBalance: data.usdtBalance,
        nativeBalance: data.nativeBalance,
        nativeSymbol: data.nativeSymbol,
        explorerUrl: data.explorerUrl,
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Error consultando blockchain.' });
    } finally {
      setCheckingBalance(false);
    }
  };

  const placeholder =
    netKey === 'trc20'
      ? 'Tu dirección TRC20 real (empieza con T...)'
      : netKey === 'sol'
      ? 'Tu dirección Solana real'
      : 'Tu dirección 0x... real (Trust Wallet / MetaMask / Ledger)';

  const isEvm = netKey === 'bep20' || netKey === 'erc20';

  return (
    <div className={`${compact ? 'p-3' : 'p-3.5'} bg-[#080d14] border border-cyan-500/30 rounded-xl space-y-2.5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 font-mono">
          <Wallet className="w-3.5 h-3.5 text-cyan-400" />
          <span>TU BILLETERA RECEPTORA REAL ({netKey.toUpperCase()})</span>
        </div>
        <div className="flex items-center gap-1.5">
          {isEvm && web3Address && inputAddr.toLowerCase() !== web3Address.toLowerCase() && (
            <button
              type="button"
              onClick={() => {
                setInputAddr(web3Address);
                handleSave(web3Address);
              }}
              className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 font-mono font-bold"
            >
              Usar Web3 ({web3Address.slice(0, 6)}...{web3Address.slice(-4)})
            </button>
          )}
          {isEvm && !web3Address && onConnectWeb3 && (
            <button
              type="button"
              onClick={onConnectWeb3}
              className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 font-mono font-bold"
            >
              Conectar MetaMask / Trust
            </button>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed">
        El sistema nunca usa direcciones falsas ni de terceros. Configura tu propia dirección real ({netKey.toUpperCase()}) para recibir tus fondos y verificar el TXID directamente en blockchain.
      </p>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={inputAddr}
          onChange={(e) => setInputAddr(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-[#05080d] border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
        />
        <div className="flex gap-1.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(inputAddr)}
            className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-mono font-extrabold flex items-center gap-1 transition disabled:opacity-50 shrink-0"
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>Guardar</span>
          </button>
          {netKey !== 'sol' && receivingWallets[netKey] && (
            <button
              type="button"
              disabled={checkingBalance}
              onClick={handleCheckOnChainBalance}
              className="px-2.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold flex items-center gap-1 transition disabled:opacity-50 shrink-0"
              title="Consultar saldo real en blockchain"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingBalance ? 'animate-spin' : ''}`} />
              <span>Saldo Live</span>
            </button>
          )}
        </div>
      </div>

      {onChainInfo && (
        <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              On-Chain Real: <strong className="text-white">${onChainInfo.usdtBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT</strong>
              {' '}• Gas: {onChainInfo.nativeBalance} {onChainInfo.nativeSymbol}
            </span>
          </div>
          <a
            href={onChainInfo.explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400 underline flex items-center gap-1 text-[10px]"
          >
            <span>Explorador</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {statusMsg && (
        <div
          className={`p-2 rounded-lg text-[11px] font-mono flex items-center gap-1.5 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <Check className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}
    </div>
  );
};
