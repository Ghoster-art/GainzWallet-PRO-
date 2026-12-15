import React, { useState } from 'react';
import {
  Key,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Zap,
  Globe,
  Sparkles,
  Send,
  Share2,
  Clock,
  ArrowRight
} from 'lucide-react';
import { SystemTokenItem, WalletTransaction } from '../types';
import { apiFetch } from '../utils/apiClient';

interface TokenHubSectionProps {
  currentBalance: number;
  userDepositToken: string;
  web3Address: string | null;
  systemTokens: SystemTokenItem[];
  onUpdateBalance: (newBalance: number) => void;
  onAddTransaction: (tx: WalletTransaction) => void;
  onRefreshTokens: () => void;
  onCopyText: (text: string) => void;
  copied: boolean;
}

export const TokenHubSection: React.FC<TokenHubSectionProps> = ({
  currentBalance,
  userDepositToken,
  web3Address,
  systemTokens,
  onUpdateBalance,
  onAddTransaction,
  onRefreshTokens,
  onCopyText,
  copied,
}) => {
  const [subTab, setSubTab] = useState<'from_wallet' | 'to_wallet' | 'create_token' | 'redeem' | 'my_tokens'>('from_wallet');

  // 1. Send from external wallet to system via Token
  const [fromWalletSource, setFromWalletSource] = useState(web3Address || '');
  const [fromWalletAmount, setFromWalletAmount] = useState('100');
  const [fromWalletNetwork, setFromWalletNetwork] = useState('BEP20 (BNB Smart Chain)');
  const [fromWalletTxHash, setFromWalletTxHash] = useState('');
  const [isSendingFromWallet, setIsSendingFromWallet] = useState(false);
  const [fromWalletNotice, setFromWalletNotice] = useState<{ type: 'success' | 'error'; message: string; txHash?: string; explorerUrl?: string } | null>(null);

  // 2. Send to wallet via token
  const [toWalletTarget, setToWalletTarget] = useState('');
  const [toWalletAmount, setToWalletAmount] = useState('250');
  const [toWalletNetwork, setToWalletNetwork] = useState('BEP20 (BNB Smart Chain)');
  const [isSendingToWallet, setIsSendingToWallet] = useState(false);
  const [toWalletNotice, setToWalletNotice] = useState<{ type: 'success' | 'error'; message: string; txHash?: string; explorerUrl?: string } | null>(null);

  // 3. Create transfer token
  const [createAmount, setCreateAmount] = useState('100');
  const [createNote, setCreateNote] = useState('');
  const [createTargetWallet, setCreateTargetWallet] = useState('');
  const [isCreatingToken, setIsCreatingToken] = useState(false);
  const [createdTokenResult, setCreatedTokenResult] = useState<SystemTokenItem | null>(null);
  const [createNotice, setCreateNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // 4. Redeem token
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemDest, setRedeemDest] = useState<'system_balance' | 'external_wallet'>('system_balance');
  const [redeemExternalAddress, setRedeemExternalAddress] = useState('');
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [redeemNotice, setRedeemNotice] = useState<{ type: 'success' | 'error'; message: string; txHash?: string; explorerUrl?: string } | null>(null);

  // ACTION 1: Verify real deposit from Wallet to System via blockchain TXID
  const handleSendFromWallet = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanTx = fromWalletTxHash.trim();
    if (!cleanTx || cleanTx.length < 16) {
      setFromWalletNotice({
        type: 'error',
        message: 'Ingresa el TXID / Hash real de la transferencia enviada hacia la dirección del sistema.',
      });
      return;
    }

    const source = fromWalletSource.trim() || (web3Address ? web3Address : 'Wallet Externa');
    setIsSendingFromWallet(true);
    setFromWalletNotice(null);

    try {
      const res = await apiFetch('/api/token-system/send-from-wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceWallet: source,
          token: userDepositToken,
          network: fromWalletNetwork,
          txHash: cleanTx,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'No se pudo verificar el TXID en la blockchain.');
      }

      const credited = data.creditedAmount || data.amount || 0;
      onUpdateBalance(data.newBalanceUsdt);
      const newTx: WalletTransaction = {
        id: data.receiptId || `tx-tokendep-${Date.now()}`,
        type: 'deposit',
        amount: credited,
        network: data.network || fromWalletNetwork,
        destinationAddress: `Billetera Real [${userDepositToken.slice(0, 10)}...]`,
        txHash: data.txHash || cleanTx,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        explorerUrl: data.explorerUrl,
        source: 'blockchain_transfer',
        note: `Depósito real verificado desde ${source.slice(0, 8)}...`,
      };
      onAddTransaction(newTx);
      setFromWalletNotice({
        type: 'success',
        message: data.message || `¡Depósito real verificado! +$${credited.toLocaleString()} USDT acreditados.`,
        txHash: data.txHash || cleanTx,
        explorerUrl: data.explorerUrl,
      });
      setFromWalletTxHash('');
      onRefreshTokens();
    } catch (err: any) {
      setFromWalletNotice({ type: 'error', message: err.message || 'Fallo al verificar envío en blockchain.' });
    } finally {
      setIsSendingFromWallet(false);
    }
  };

  // ACTION 2: Send directly to wallet via Token
  const handleSendToWallet = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const num = parseFloat(toWalletAmount);
    if (!num || num <= 0) {
      setToWalletNotice({ type: 'error', message: 'Por favor introduce un monto válido en USDT.' });
      return;
    }
    if (num > currentBalance) {
      setToWalletNotice({ type: 'error', message: `Saldo insuficiente. Tu saldo disponible es $${currentBalance.toLocaleString()} USDT.` });
      return;
    }
    const target = toWalletTarget.trim();
    if (!target) {
      setToWalletNotice({ type: 'error', message: 'Por favor ingresa la dirección de wallet de destino.' });
      return;
    }

    setIsSendingToWallet(true);
    setToWalletNotice(null);

    try {
      const res = await apiFetch('/api/token-system/send-to-wallet-direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: num,
          destinationWallet: target,
          network: toWalletNetwork,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'Error al enviar a wallet por token.');
      }

      onUpdateBalance(data.newBalanceUsdt);
      const newTx: WalletTransaction = {
        id: `tx-tokensend-${Date.now()}`,
        type: 'withdraw',
        amount: num,
        network: toWalletNetwork,
        destinationAddress: target,
        txHash: data.txHash,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: data.fee || 1.0,
        explorerUrl: data.explorerUrl,
        source: 'blockchain_transfer',
        note: `Envío por Token a Wallet ${target.slice(0, 8)}...`,
      };
      onAddTransaction(newTx);
      setToWalletNotice({
        type: 'success',
        message: `¡Envío exitoso! -$${num.toLocaleString()} USDT transferidos a la wallet por medio de Token.`,
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
      });
      onRefreshTokens();
    } catch (err: any) {
      setToWalletNotice({ type: 'error', message: err.message || 'Fallo al enviar a wallet.' });
    } finally {
      setIsSendingToWallet(false);
    }
  };

  // ACTION 3: Create Token Voucher
  const handleCreateToken = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const num = parseFloat(createAmount);
    if (!num || num <= 0) {
      setCreateNotice({ type: 'error', message: 'Por favor introduce un monto válido en USDT.' });
      return;
    }
    if (num > currentBalance) {
      setCreateNotice({ type: 'error', message: `Saldo insuficiente. Tu saldo es $${currentBalance.toLocaleString()} USDT.` });
      return;
    }

    setIsCreatingToken(true);
    setCreateNotice(null);

    try {
      const res = await apiFetch('/api/token-system/create-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: num,
          note: createNote,
          targetWallet: createTargetWallet,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'Error al generar Token del sistema.');
      }

      onUpdateBalance(data.newBalanceUsdt);
      const newTx: WalletTransaction = {
        id: `tx-createtkn-${Date.now()}`,
        type: 'withdraw',
        amount: num,
        network: 'GNZ-TOKEN PROTOCOL',
        destinationAddress: data.token.tokenId,
        txHash: `TOKEN-${data.token.tokenId}`,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        source: 'blockchain_transfer',
        note: `Token de Transferencia generado [${data.token.tokenId}]`,
      };
      onAddTransaction(newTx);
      setCreatedTokenResult(data.token);
      setCreateNotice({
        type: 'success',
        message: `¡Token creado exitosamente por $${num} USDT!`,
      });
      onRefreshTokens();
    } catch (err: any) {
      setCreateNotice({ type: 'error', message: err.message || 'Error al crear Token del sistema.' });
    } finally {
      setIsCreatingToken(false);
    }
  };

  // ACTION 4: Redeem Token
  const handleRedeemToken = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const code = redeemCode.trim();
    if (!code) {
      setRedeemNotice({ type: 'error', message: 'Por favor ingresa el código del Token.' });
      return;
    }
    if (redeemDest === 'external_wallet' && !redeemExternalAddress.trim()) {
      setRedeemNotice({ type: 'error', message: 'Por favor introduce la dirección de la wallet de destino.' });
      return;
    }

    setIsRedeeming(true);
    setRedeemNotice(null);

    try {
      const res = await apiFetch('/api/token-system/redeem-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokenId: code,
          destination: redeemDest,
          walletAddress: redeemExternalAddress.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'Error al canjear Token.');
      }

      if (data.destination === 'system_balance' && typeof data.newBalanceUsdt === 'number') {
        onUpdateBalance(data.newBalanceUsdt);
      }

      const newTx: WalletTransaction = {
        id: `tx-redeem-${Date.now()}`,
        type: data.destination === 'system_balance' ? 'deposit' : 'withdraw',
        amount: data.amount,
        network: 'GNZ-TOKEN PROTOCOL',
        destinationAddress: data.destination === 'system_balance' ? 'Saldo Real GainzAlgo' : redeemExternalAddress.trim(),
        txHash: data.txHash || `REDEEM-${code}`,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        explorerUrl: data.explorerUrl,
        source: 'blockchain_transfer',
        note: `Token ${code} canjeado a ${data.destination === 'system_balance' ? 'Saldo del Sistema' : 'Wallet Externa'}`,
      };
      onAddTransaction(newTx);
      setRedeemNotice({
        type: 'success',
        message: data.message || `¡Token ${code} canjeado con éxito por $${data.amount} USDT!`,
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
      });
      setRedeemCode('');
      onRefreshTokens();
    } catch (err: any) {
      setRedeemNotice({ type: 'error', message: err.message || 'Fallo al canjear Token.' });
    } finally {
      setIsRedeeming(false);
    }
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Top Protocol Status Banner */}
      <div className="p-3.5 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-slate-900 border border-amber-500/30 rounded-2xl text-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-300 font-bold font-mono">
            <Key className="w-4 h-4 text-amber-400" />
            <span>SISTEMA DE TOKENS & TRANSFERENCIAS REALES</span>
          </div>
          <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono font-bold">
            TOKEN BRIDGE v2.4
          </span>
        </div>

        <p className="text-slate-300 text-[11px] leading-relaxed">
          Transfiere fondos directamente entre tu wallet externa y el sistema mediante el <strong>Token Real del Sistema</strong>.
          Genera cheques de saldo digital para enviar dinero a cualquier persona o retira fondos directamente hacia cualquier billetera blockchain.
        </p>

        {/* User Official Vault Token Display */}
        <div className="p-2.5 bg-slate-950/80 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="text-[11px] text-slate-400 font-mono shrink-0">Tu Token de Billetera Oficial:</span>
            <code className="text-emerald-400 font-mono font-bold text-xs truncate">{userDepositToken}</code>
          </div>
          <button
            type="button"
            onClick={() => onCopyText(userDepositToken)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 transition"
            title="Copiar Token"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Sub Navigation Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 bg-[#090d14] rounded-xl border border-slate-800 text-xs font-bold font-mono">
        <button
          type="button"
          onClick={() => setSubTab('from_wallet')}
          className={`py-2 px-2 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition text-center ${
            subTab === 'from_wallet'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">Desde mi Wallet</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('to_wallet')}
          className={`py-2 px-2 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition text-center ${
            subTab === 'to_wallet'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="truncate">A otra Wallet</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('create_token')}
          className={`py-2 px-2 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition text-center ${
            subTab === 'create_token'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">Crear Token</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('redeem')}
          className={`py-2 px-2 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition text-center ${
            subTab === 'redeem'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <Key className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          <span className="truncate">Canjear Token</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('my_tokens')}
          className={`py-2 px-2 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition text-center ${
            subTab === 'my_tokens'
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white bg-slate-900/40'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span className="truncate">Mis Tokens ({systemTokens.length})</span>
        </button>
      </div>

      {/* ============================================================ */}
      {/* 1. SUB-TAB: DEPOSITAR / ENVIAR DESDE MI WALLET AL SISTEMA     */}
      {/* ============================================================ */}
      {subTab === 'from_wallet' && (
        <div className="space-y-4 animate-fadeIn">
          {fromWalletNotice && (
            <div
              className={`p-3 rounded-xl text-xs flex items-start gap-2.5 ${
                fromWalletNotice.type === 'success'
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
              }`}
            >
              {fromWalletNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 space-y-1">
                <span className="font-bold">{fromWalletNotice.message}</span>
                {fromWalletNotice.txHash && (
                  <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
                    <span>TXID:</span>
                    <span className="text-[#38bdf8] truncate max-w-[200px]">{fromWalletNotice.txHash}</span>
                    {fromWalletNotice.explorerUrl && (
                      <a
                        href={fromWalletNotice.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-400 hover:underline inline-flex items-center gap-0.5 shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSendFromWallet} className="space-y-4">
            {/* Origin Wallet Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300 font-mono">
                  Dirección de tu Wallet de Origen:
                </label>
                {web3Address && (
                  <button
                    type="button"
                    onClick={() => setFromWalletSource(web3Address)}
                    className="text-[10px] text-purple-400 hover:underline font-mono"
                  >
                    Usar Billetera Web3 Conectada
                  </button>
                )}
              </div>
              <input
                type="text"
                value={fromWalletSource}
                onChange={(e) => setFromWalletSource(e.target.value)}
                placeholder="0x... de MetaMask, Trust Wallet o Binance"
                className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* Network Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                Red Blockchain de Transferencia:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { name: 'BEP20 (BNB Smart Chain)', desc: 'Rápida, 0.05$ fee' },
                  { name: 'TRC20 (TRON)', desc: 'Instantánea, 1.0$ fee' },
                  { name: 'ERC20 (Ethereum)', desc: 'Estándar EVM' },
                ].map((net) => (
                  <button
                    key={net.name}
                    type="button"
                    onClick={() => setFromWalletNetwork(net.name)}
                    className={`p-2 rounded-xl text-left border transition ${
                      fromWalletNetwork === net.name
                        ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#090d14] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-mono font-bold truncate">{net.name.split(' ')[0]}</div>
                    <div className="text-[10px] text-slate-500 truncate">{net.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Amount Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300 font-mono">
                  Monto a Transferir desde tu Wallet al Sistema (USDT):
                </label>
                <span className="text-[11px] font-mono text-slate-400">
                  Saldo en el Sistema: <span className="text-emerald-400 font-bold">${currentBalance.toLocaleString()} USDT</span>
                </span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={fromWalletAmount}
                  onChange={(e) => setFromWalletAmount(e.target.value)}
                  placeholder="500"
                  min="1"
                  className="w-full bg-[#090d14] border border-slate-800 rounded-xl py-2.5 pl-3 pr-20 text-white font-mono text-sm focus:outline-none focus:border-emerald-500 transition"
                />
                <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono font-bold">
                  USDT
                </span>
              </div>

              {/* Preset Amount Chips */}
              <div className="grid grid-cols-5 gap-1.5 mt-2">
                {['100', '250', '500', '1000', '2500'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFromWalletAmount(preset)}
                    className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-lg text-[11px] font-mono font-bold transition"
                  >
                    ${preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Operation Overview Box */}
            <div className="p-3 bg-[#090d14] rounded-xl border border-slate-800 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Método de Acreditación:</span>
                <span className="text-emerald-400 font-bold">Token de Billetera Real</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Tiempo de Confirmación:</span>
                <span className="text-white font-bold">En Tiempo Real (1-2 seg)</span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-2 text-white font-bold">
                <span>Total que Recibe tu Saldo:</span>
                <span className="text-emerald-400 text-sm">
                  +${(parseFloat(fromWalletAmount) || 0).toLocaleString()} USDT
                </span>
              </div>
            </div>

            {/* Mandatory TXID Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                Hash / TXID Real en Blockchain (Obligatorio):
              </label>
              <input
                type="text"
                value={fromWalletTxHash}
                onChange={(e) => setFromWalletTxHash(e.target.value)}
                placeholder="0x... (BEP20/ERC20) o Hash de 64 caracteres (TRC20)"
                className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition"
                required
              />
            </div>

            {/* Action Button */}
            <button
              type="submit"
              disabled={isSendingFromWallet || fromWalletTxHash.trim().length < 16}
              className="w-full py-3 px-4 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSendingFromWallet ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" />
                  <span>VERIFICANDO TXID EN BLOCKCHAIN REAL...</span>
                </>
              ) : (
                <>
                  <ArrowDownLeft className="w-4 h-4 text-black" />
                  <span>VERIFICAR TXID Y ACREDITAR SALDO REAL</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ============================================================ */}
      {/* 2. SUB-TAB: ENVIAR DINERO POR MEDIO DE TOKEN A WALLET        */}
      {/* ============================================================ */}
      {subTab === 'to_wallet' && (
        <div className="space-y-4 animate-fadeIn">
          {toWalletNotice && (
            <div
              className={`p-3 rounded-xl text-xs flex items-start gap-2.5 ${
                toWalletNotice.type === 'success'
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
              }`}
            >
              {toWalletNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 space-y-1">
                <span className="font-bold">{toWalletNotice.message}</span>
                {toWalletNotice.txHash && (
                  <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
                    <span>TXID:</span>
                    <span className="text-[#38bdf8] truncate max-w-[200px]">{toWalletNotice.txHash}</span>
                    {toWalletNotice.explorerUrl && (
                      <a
                        href={toWalletNotice.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-400 hover:underline inline-flex items-center gap-0.5 shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSendToWallet} className="space-y-4">
            {/* Destination Wallet */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                Dirección de la Wallet Receptora:
              </label>
              <input
                type="text"
                value={toWalletTarget}
                onChange={(e) => setToWalletTarget(e.target.value)}
                placeholder="Dirección 0x... (BEP20/ERC20) o T... (TRC20)"
                className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition"
              />
            </div>

            {/* Network Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                Red de Envío Cripto:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { name: 'BEP20 (BNB Smart Chain)', desc: 'Comisión $1 USDT' },
                  { name: 'TRC20 (TRON)', desc: 'Comisión $1 USDT' },
                  { name: 'ERC20 (Ethereum)', desc: 'Comisión $5 USDT' },
                ].map((net) => (
                  <button
                    key={net.name}
                    type="button"
                    onClick={() => setToWalletNetwork(net.name)}
                    className={`p-2 rounded-xl text-left border transition ${
                      toWalletNetwork === net.name
                        ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-300'
                        : 'bg-[#090d14] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-mono font-bold truncate">{net.name.split(' ')[0]}</div>
                    <div className="text-[10px] text-slate-500 truncate">{net.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Amount */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300 font-mono">
                  Monto en USDT a Enviar a la Wallet:
                </label>
                <span className="text-[11px] font-mono text-slate-400">
                  Disponible: <span className="text-emerald-400 font-bold">${currentBalance.toLocaleString()} USDT</span>
                </span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={toWalletAmount}
                  onChange={(e) => setToWalletAmount(e.target.value)}
                  placeholder="250"
                  min="1"
                  max={currentBalance}
                  className="w-full bg-[#090d14] border border-slate-800 rounded-xl py-2.5 pl-3 pr-20 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition"
                />
                <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono font-bold">
                  USDT
                </span>
              </div>

              {/* Presets */}
              <div className="grid grid-cols-5 gap-1.5 mt-2">
                {[
                  { label: '$100', val: '100' },
                  { label: '$250', val: '250' },
                  { label: '$500', val: '500' },
                  { label: '50%', val: Math.max(1, Math.floor(currentBalance * 0.5)).toString() },
                  { label: 'Todo', val: Math.max(1, Math.floor(currentBalance)).toString() },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setToWalletAmount(preset.val)}
                    className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-lg text-[11px] font-mono font-bold transition"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Fee summary */}
            <div className="p-3 bg-[#090d14] rounded-xl border border-slate-800 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Protocolo de Envío:</span>
                <span className="text-cyan-400 font-bold">Transferencia On-Chain por Token</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Comisión de Transmisión:</span>
                <span className="text-slate-300 font-bold">$1.00 USDT</span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-2 text-white font-bold">
                <span>Monto Neto que Recibirá la Wallet:</span>
                <span className="text-cyan-400 text-sm">
                  ${Math.max(0, (parseFloat(toWalletAmount) || 0) - 1).toLocaleString()} USDT
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSendingToWallet || (parseFloat(toWalletAmount) || 0) <= 0 || (parseFloat(toWalletAmount) || 0) > currentBalance || !toWalletTarget.trim()}
              className="w-full py-3 px-4 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-black shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSendingToWallet ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" />
                  <span>TRANSMITIENDO A WALLET POR TOKEN...</span>
                </>
              ) : (
                <>
                  <ArrowUpRight className="w-4 h-4 text-black" />
                  <span>ENVIAR ${(parseFloat(toWalletAmount) || 0).toLocaleString()} USDT A LA WALLET AHORA</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. SUB-TAB: CREAR TOKEN DE ENVÍO / TRANSFERENCIA CRIPTO      */}
      {/* ============================================================ */}
      {subTab === 'create_token' && (
        <div className="space-y-4 animate-fadeIn">
          {createNotice && (
            <div
              className={`p-3 rounded-xl text-xs flex items-start gap-2.5 ${
                createNotice.type === 'success'
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
              }`}
            >
              {createNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span className="font-bold">{createNotice.message}</span>
            </div>
          )}

          {createdTokenResult && (
            <div className="p-4 bg-gradient-to-br from-amber-500/15 via-slate-900 to-slate-950 border border-amber-500/40 rounded-2xl text-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-amber-300 font-bold font-mono text-xs flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span>TOKEN GENERADO CON SALDO RESPALDADO</span>
                </span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono font-bold">
                  ACTIVO
                </span>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px] font-mono">Código Único del Token:</span>
                  <span className="text-amber-400 font-bold text-sm font-mono">${createdTokenResult.amount} USDT</span>
                </div>
                <div className="flex items-center justify-between gap-2 bg-slate-900/90 p-2 rounded-lg border border-slate-800">
                  <code className="text-emerald-400 font-mono font-bold text-xs break-all">{createdTokenResult.tokenId}</code>
                  <button
                    type="button"
                    onClick={() => onCopyText(createdTokenResult.tokenId)}
                    className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 transition"
                    title="Copiar Token"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <p className="text-slate-300 text-[11px]">
                Comparte este código de Token. Cualquier usuario o wallet puede canjearlo al instante en la sección <strong>"Canjear Token"</strong> para recibir los ${createdTokenResult.amount} USDT.
              </p>
            </div>
          )}

          <form onSubmit={handleCreateToken} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300 font-mono">
                  Monto a Respaldar en el Token (USDT):
                </label>
                <span className="text-[11px] font-mono text-slate-400">
                  Disponible: <span className="text-emerald-400 font-bold">${currentBalance.toLocaleString()} USDT</span>
                </span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={createAmount}
                  onChange={(e) => setCreateAmount(e.target.value)}
                  placeholder="100"
                  min="1"
                  max={currentBalance}
                  className="w-full bg-[#090d14] border border-slate-800 rounded-xl py-2.5 pl-3 pr-20 text-white font-mono text-sm focus:outline-none focus:border-amber-500 transition"
                />
                <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono font-bold">
                  USDT
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 mt-2">
                {['50', '100', '250', '500', '1000'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCreateAmount(preset)}
                    className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-lg text-[11px] font-mono font-bold transition"
                  >
                    ${preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                Wallet Destinataria Específica (Opcional):
              </label>
              <input
                type="text"
                value={createTargetWallet}
                onChange={(e) => setCreateTargetWallet(e.target.value)}
                placeholder="Dejar en blanco para que cualquiera con el token pueda canjearlo"
                className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                Nota o Motivo de Transferencia:
              </label>
              <input
                type="text"
                value={createNote}
                onChange={(e) => setCreateNote(e.target.value)}
                placeholder="Ej. Pago de arbitraje, remesa de ganancias, voucher"
                className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition"
              />
            </div>

            <button
              type="submit"
              disabled={isCreatingToken || (parseFloat(createAmount) || 0) <= 0 || (parseFloat(createAmount) || 0) > currentBalance}
              className="w-full py-3 px-4 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreatingToken ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" />
                  <span>GENERANDO TOKEN DEL SISTEMA...</span>
                </>
              ) : (
                <>
                  <Coins className="w-4 h-4 text-black" />
                  <span>GENERAR TOKEN POR ${(parseFloat(createAmount) || 0).toLocaleString()} USDT</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ============================================================ */}
      {/* 4. SUB-TAB: CANJEAR / RECLAMAR TOKEN (AL SISTEMA O A WALLET) */}
      {/* ============================================================ */}
      {subTab === 'redeem' && (
        <div className="space-y-4 animate-fadeIn">
          {redeemNotice && (
            <div
              className={`p-3 rounded-xl text-xs flex items-start gap-2.5 ${
                redeemNotice.type === 'success'
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
              }`}
            >
              {redeemNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 space-y-1">
                <span className="font-bold">{redeemNotice.message}</span>
                {redeemNotice.txHash && (
                  <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
                    <span>TXID:</span>
                    <span className="text-[#38bdf8] truncate max-w-[200px]">{redeemNotice.txHash}</span>
                    {redeemNotice.explorerUrl && (
                      <a
                        href={redeemNotice.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-400 hover:underline inline-flex items-center gap-0.5 shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleRedeemToken} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                Código del Token a Canjear:
              </label>
              <input
                type="text"
                value={redeemCode}
                onChange={(e) => setRedeemCode(e.target.value)}
                placeholder="GNZ-TKN-XXXX-XXXX"
                className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-purple-500 transition uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                ¿Dónde deseas recibir los fondos del Token?
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRedeemDest('system_balance')}
                  className={`p-3 rounded-xl text-left border transition ${
                    redeemDest === 'system_balance'
                      ? 'bg-purple-500/15 border-purple-500/50 text-purple-300'
                      : 'bg-[#090d14] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-mono font-bold flex items-center gap-1.5">
                    <ArrowDownLeft className="w-3.5 h-3.5 text-purple-400" />
                    <span>Acreditar a mi Saldo</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">Suma directa a tu balance de trading</div>
                </button>

                <button
                  type="button"
                  onClick={() => setRedeemDest('external_wallet')}
                  className={`p-3 rounded-xl text-left border transition ${
                    redeemDest === 'external_wallet'
                      ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                      : 'bg-[#090d14] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-mono font-bold flex items-center gap-1.5">
                    <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Enviar a Wallet Externa</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">Transmisión on-chain a tu wallet</div>
                </button>
              </div>
            </div>

            {redeemDest === 'external_wallet' && (
              <div className="animate-fadeIn">
                <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                  Dirección de tu Billetera Externa de Destino:
                </label>
                <input
                  type="text"
                  value={redeemExternalAddress}
                  onChange={(e) => setRedeemExternalAddress(e.target.value)}
                  placeholder="0x... de MetaMask o T... de TRON"
                  className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-purple-500 transition"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isRedeeming || !redeemCode.trim()}
              className="w-full py-3 px-4 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isRedeeming ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>VERIFICANDO Y CANJEANDO TOKEN...</span>
                </>
              ) : (
                <>
                  <Key className="w-4 h-4" />
                  <span>CANJEAR TOKEN AHORA</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ============================================================ */}
      {/* 5. SUB-TAB: MIS TOKENS CRIPTO ACTIVOS                        */}
      {/* ============================================================ */}
      {subTab === 'my_tokens' && (
        <div className="space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tokens Registrados en el Sistema ({systemTokens.length})</span>
            <button
              type="button"
              onClick={onRefreshTokens}
              className="flex items-center gap-1 text-[11px] text-amber-400 hover:underline font-mono"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Actualizar</span>
            </button>
          </div>

          {systemTokens.length === 0 ? (
            <div className="text-center py-8 bg-[#090d14] rounded-2xl border border-slate-800 text-xs text-slate-500 space-y-2">
              <Coins className="w-6 h-6 mx-auto text-slate-600" />
              <p>No tienes tokens generados aún.</p>
              <button
                type="button"
                onClick={() => setSubTab('create_token')}
                className="text-amber-400 hover:underline font-mono text-[11px]"
              >
                + Crear mi primer Token de Transferencia
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
              {systemTokens.map((t) => (
                <div
                  key={t.tokenId}
                  className="p-3 bg-[#090d14] border border-slate-800 rounded-xl flex items-center justify-between gap-3 text-xs font-mono hover:border-slate-700 transition"
                >
                  <div className="space-y-1 overflow-hidden">
                    <div className="flex items-center gap-2">
                      <code className="text-emerald-400 font-bold truncate">{t.tokenId}</code>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                          t.status === 'ACTIVE'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : t.status === 'TRANSFERRED_TO_WALLET'
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-slate-700/50 text-slate-400'
                        }`}
                      >
                        {t.status === 'ACTIVE'
                          ? 'ACTIVO'
                          : t.status === 'TRANSFERRED_TO_WALLET'
                          ? 'A WALLET'
                          : 'CANJEADO'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-2">
                      <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                      {t.note && <span>• {t.note}</span>}
                      {t.targetWallet && <span>• Para: {t.targetWallet.slice(0, 6)}...</span>}
                    </div>
                  </div>

                  <div className="text-right shrink-0 flex items-center gap-2">
                    <span className="text-white font-bold text-sm">${t.amount} USDT</span>
                    {t.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => {
                          setRedeemCode(t.tokenId);
                          setSubTab('redeem');
                        }}
                        className="py-1 px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold transition"
                      >
                        Canjear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onCopyText(t.tokenId)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                      title="Copiar código"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
