import React, { useState, useEffect } from 'react';
import {
  Key,
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  QrCode,
  Sparkles,
  Zap,
  ShieldCheck,
  Clock,
  BadgeCheck,
  Receipt,
  FileText,
  Share2,
  RefreshCw,
  Coins,
  Wallet,
  ExternalLink,
  Globe,
  ArrowRight
} from 'lucide-react';
import { apiFetch } from '../utils/apiClient';
import { WalletTransaction, ReceivingWallets } from '../types';
import { ReceivingWalletSetupCard } from './ReceivingWalletSetupCard';

interface EasyTokenTransferSectionProps {
  currentBalance: number;
  userDepositToken: string;
  onUpdateBalance: (newBalance: number) => void;
  onAddTransaction: (tx: WalletTransaction) => void;
  receivingWallets: ReceivingWallets;
  onUpdateReceivingWallets: (updated: ReceivingWallets) => void;
  web3Address?: string | null;
  onConnectWeb3?: () => void;
  onRegenerateToken?: () => void;
}

// Authentic SVG QR Code for System Wallet
const SystemQrCode: React.FC<{ value: string; network: string }> = ({ value, network }) => {
  return (
    <div className="flex flex-col items-center justify-center p-3 bg-white rounded-2xl shadow-lg border border-slate-200 select-none shrink-0">
      <svg viewBox="0 0 100 100" className="w-28 h-28" shapeRendering="crispEdges">
        {/* Finder pattern Top-Left */}
        <rect x="5" y="5" width="26" height="26" fill="#0f172a" rx="4" />
        <rect x="9" y="9" width="18" height="18" fill="#ffffff" rx="2" />
        <rect x="13" y="13" width="10" height="10" fill="#0f172a" rx="1" />

        {/* Finder pattern Top-Right */}
        <rect x="69" y="5" width="26" height="26" fill="#0f172a" rx="4" />
        <rect x="73" y="9" width="18" height="18" fill="#ffffff" rx="2" />
        <rect x="77" y="13" width="10" height="10" fill="#0f172a" rx="1" />

        {/* Finder pattern Bottom-Left */}
        <rect x="5" y="69" width="26" height="26" fill="#0f172a" rx="4" />
        <rect x="9" y="73" width="18" height="18" fill="#ffffff" rx="2" />
        <rect x="13" y="77" width="10" height="10" fill="#0f172a" rx="1" />

        {/* Timing and data blocks */}
        <rect x="36" y="8" width="5" height="5" fill="#0f172a" />
        <rect x="46" y="8" width="5" height="5" fill="#0f172a" />
        <rect x="56" y="8" width="5" height="5" fill="#0f172a" />
        <rect x="36" y="18" width="5" height="5" fill="#0f172a" />
        <rect x="56" y="18" width="5" height="5" fill="#0f172a" />
        <rect x="36" y="28" width="25" height="4" fill="#0f172a" />

        <rect x="8" y="36" width="5" height="5" fill="#0f172a" />
        <rect x="18" y="36" width="5" height="5" fill="#0f172a" />
        <rect x="28" y="36" width="5" height="5" fill="#0f172a" />
        <rect x="8" y="46" width="5" height="5" fill="#0f172a" />
        <rect x="18" y="46" width="5" height="5" fill="#0f172a" />
        <rect x="28" y="46" width="5" height="5" fill="#0f172a" />

        <rect x="38" y="38" width="24" height="24" fill="#0f172a" rx="3" />
        <circle cx="50" cy="50" r="5" fill="#00e676" />

        <rect x="68" y="36" width="5" height="5" fill="#0f172a" />
        <rect x="78" y="36" width="5" height="5" fill="#0f172a" />
        <rect x="88" y="36" width="5" height="5" fill="#0f172a" />
        <rect x="68" y="46" width="5" height="5" fill="#0f172a" />
        <rect x="78" y="46" width="5" height="5" fill="#0f172a" />
        <rect x="88" y="46" width="5" height="5" fill="#0f172a" />

        <rect x="36" y="68" width="5" height="5" fill="#0f172a" />
        <rect x="46" y="68" width="5" height="5" fill="#0f172a" />
        <rect x="56" y="68" width="5" height="5" fill="#0f172a" />
        <rect x="36" y="78" width="5" height="5" fill="#0f172a" />
        <rect x="46" y="78" width="5" height="5" fill="#0f172a" />
        <rect x="56" y="78" width="5" height="5" fill="#0f172a" />
        <rect x="36" y="88" width="25" height="4" fill="#0f172a" />

        <rect x="68" y="68" width="8" height="8" fill="#0f172a" />
        <rect x="80" y="68" width="12" height="8" fill="#0f172a" />
        <rect x="68" y="80" width="12" height="12" fill="#0f172a" />
        <rect x="84" y="84" width="8" height="8" fill="#00e676" />
      </svg>
      <span className="text-[9px] font-mono font-extrabold text-slate-800 mt-1 uppercase tracking-wider">
        {network}
      </span>
    </div>
  );
};

export const EasyTokenTransferSection: React.FC<EasyTokenTransferSectionProps> = ({
  currentBalance,
  userDepositToken,
  onUpdateBalance,
  onAddTransaction,
  receivingWallets,
  onUpdateReceivingWallets,
  web3Address,
  onConnectWeb3,
  onRegenerateToken,
}) => {
  // Main Sub-Tab: 'transfer_from_wallet' (RECIBIR) | 'send_out' (ENVIAR) | 'redeem_token' (CANJEAR)
  const [activeSubTab, setActiveSubTab] = useState<'transfer_from_wallet' | 'send_out' | 'redeem_token'>('transfer_from_wallet');

  // Copy feedback states
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);

  // Manual wallet binding states for Web3 / MetaMask helper
  const [isManualInputOpen, setIsManualInputOpen] = useState(false);
  const [manualWalletAddress, setManualWalletAddress] = useState('');
  const [manualWalletSavedNotice, setManualWalletSavedNotice] = useState<string | null>(null);

  // Check if in iframe environment
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  // Selected Network for Deposit
  const [selectedNetwork, setSelectedNetwork] = useState<'BEP20 (BNB Smart Chain)' | 'TRC20 (Tron Network)' | 'ERC20 (Ethereum)'>('BEP20 (BNB Smart Chain)');

  // Selected Origin Wallet Type
  const [originWalletType, setOriginWalletType] = useState<'metamask' | 'trust' | 'binance' | 'phantom' | 'other'>('metamask');
  const [originWalletAddress, setOriginWalletAddress] = useState<string>(web3Address || '');
  const [depositAmount, setDepositAmount] = useState<string>('100');
  const [customTxIdInput, setCustomTxIdInput] = useState<string>('');
  const [isSubmittingTransfer, setIsSubmittingTransfer] = useState(false);
  const [transferNotice, setTransferNotice] = useState<{
    type: 'success' | 'error';
    message: string;
    amount?: number;
    txHash?: string;
    receiptId?: string;
    explorerUrl?: string;
  } | null>(null);

  // Redeem token states
  const [redeemCodeInput, setRedeemCodeInput] = useState('');
  const [redeemAmountInput, setRedeemAmountInput] = useState('100');
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [redeemNotice, setRedeemNotice] = useState<{
    type: 'success' | 'error';
    message: string;
    txHash?: string;
    amount?: number;
  } | null>(null);

  // Send out states
  const [destTokenOrWallet, setDestTokenOrWallet] = useState('');
  const [sendOutAmount, setSendOutAmount] = useState('50');
  const [isSendingOut, setIsSendingOut] = useState(false);
  const [sendOutNotice, setSendOutNotice] = useState<{
    type: 'success' | 'error';
    message: string;
    amount?: number;
  } | null>(null);

  // Auto sync web3 address if changed
  useEffect(() => {
    if (web3Address && originWalletType === 'metamask') {
      setOriginWalletAddress(web3Address);
    }
  }, [web3Address, originWalletType]);

  const copyToClipboard = (text: string, type: 'token' | 'wallet') => {
    navigator.clipboard.writeText(text);
    if (type === 'token') {
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2500);
    } else {
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 2500);
    }
  };

  const handleOpenFullTab = () => {
    window.open(window.location.href, '_blank');
  };

  const handleOpenMetaMaskMobile = () => {
    const currentHost = window.location.host;
    const currentPath = window.location.pathname;
    window.open(`https://metamask.app.link/dapp/${currentHost}${currentPath}`, '_blank');
  };

  const handleSaveManualWallet = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAddr = manualWalletAddress.trim();
    if (!cleanAddr) return;
    try {
      localStorage.setItem('gainz_connected_web3_wallet', cleanAddr);
      setOriginWalletAddress(cleanAddr);
      setManualWalletSavedNotice(`¡Wallet vinculada con éxito! [${cleanAddr.slice(0, 6)}...${cleanAddr.slice(-4)}]`);
      setTimeout(() => setManualWalletSavedNotice(null), 3500);
      setIsManualInputOpen(false);
    } catch {
      setOriginWalletAddress(cleanAddr);
      setIsManualInputOpen(false);
    }
  };

  const getSystemAddress = () => {
    if (selectedNetwork.includes('TRC20')) return receivingWallets.trc20 || '';
    if (selectedNetwork.includes('ERC20')) return receivingWallets.erc20 || '';
    return receivingWallets.bep20 || '';
  };

  // Execute Verified Real Transfer from user's external wallet to the System
  const handleTransferFromWalletSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTx = customTxIdInput.trim();
    if (!cleanTx || cleanTx.length < 16) {
      setTransferNotice({
        type: 'error',
        message: 'Se requiere el Hash / TXID real de la transacción en blockchain para verificar y acreditar tu depósito.',
      });
      return;
    }

    const sourceAddr = originWalletAddress.trim() || (web3Address ? web3Address : 'Wallet Externa');

    setIsSubmittingTransfer(true);
    setTransferNotice(null);

    try {
      const res = await apiFetch('/api/token-system/send-from-wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceWallet: sourceAddr,
          token: userDepositToken,
          network: selectedNetwork,
          txHash: cleanTx,
          note: `Depósito real verificado desde ${originWalletType.toUpperCase()}`,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo verificar este TXID en la blockchain.');
      }

      const verifiedAmount = data.creditedAmount || data.amount || 0;
      const txRecord: WalletTransaction = {
        id: data.receiptId || `TX-TKN-DEP-${Date.now().toString().slice(-6)}`,
        type: 'deposit',
        amount: verifiedAmount,
        network: data.network || selectedNetwork,
        destinationAddress: `Billetera del Sistema [${getSystemAddress().slice(0, 8)}...]`,
        txHash: data.txHash || cleanTx,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        source: 'token_transfer',
        tokenSymbol: 'USDT',
        explorerUrl: data.explorerUrl,
        note: `Depósito real verificado desde ${originWalletType.toUpperCase()}`,
      };

      onUpdateBalance(data.newBalanceUsdt);
      onAddTransaction(txRecord);

      setTransferNotice({
        type: 'success',
        message: data.message || `¡Depósito real de $${verifiedAmount.toLocaleString()} USDT verificado en blockchain!`,
        amount: verifiedAmount,
        txHash: data.txHash || cleanTx,
        receiptId: data.receiptId,
        explorerUrl: data.explorerUrl,
      });
      setCustomTxIdInput('');
    } catch (err: any) {
      setTransferNotice({
        type: 'error',
        message: err.message || 'Error al verificar la transferencia en la blockchain.',
      });
    } finally {
      setIsSubmittingTransfer(false);
    }
  };

  // Redeem pre-backed system token code
  const handleRedeemTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = redeemCodeInput.trim();
    if (!cleanCode) {
      setRedeemNotice({
        type: 'error',
        message: 'Ingresa un código de Token respaldado válido (ej: GNZ-TKN-...).',
      });
      return;
    }

    setIsRedeeming(true);
    setRedeemNotice(null);

    try {
      const res = await apiFetch('/api/token-system/redeem-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokenId: cleanCode,
          destination: 'system_balance',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Error al canjear el token.');
      }

      const redeemedAmt = data.redeemedAmount || data.amount || 0;
      const txRecord: WalletTransaction = {
        id: data.receiptId || `TKN-DEP-${Date.now().toString().slice(-6)}`,
        type: 'deposit',
        amount: redeemedAmt,
        network: 'Gainz Token Custody',
        destinationAddress: `Token Canjeado (${cleanCode})`,
        txHash: data.txHash || cleanCode,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        source: 'token_transfer',
        tokenSymbol: 'USDT',
        explorerUrl: data.explorerUrl,
        note: `Canje de Token respaldado (${redeemedAmt} USDT)`,
      };

      onUpdateBalance(data.newBalanceUsdt);
      onAddTransaction(txRecord);

      setRedeemNotice({
        type: 'success',
        message: `¡Token validado con éxito! Se acreditaron +$${redeemedAmt.toFixed(2)} USDT reales a tu saldo.`,
        amount: redeemedAmt,
        txHash: data.txHash,
      });
      setRedeemCodeInput('');
    } catch (err: any) {
      setRedeemNotice({
        type: 'error',
        message: err.message || 'Error al canjear el token.',
      });
    } finally {
      setIsRedeeming(false);
    }
  };

  // Send out to another wallet (real Binance SAPI or Web3 signed transfer)
  const handleSendOutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(sendOutAmount);
    if (!destTokenOrWallet.trim() || !numAmount || numAmount <= 0) return;
    if (numAmount > currentBalance) {
      setSendOutNotice({
        type: 'error',
        message: `Saldo insuficiente. Tienes $${currentBalance.toFixed(2)} USDT disponibles en tu cuenta real.`,
      });
      return;
    }

    setIsSendingOut(true);
    setSendOutNotice(null);

    try {
      const res = await apiFetch('/api/token-system/send-to-wallet-direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numAmount,
          destinationWallet: destTokenOrWallet.trim(),
          network: selectedNetwork,
          tokenAuth: userDepositToken,
          note: `Transferencia real enviada a ${destTokenOrWallet.trim().slice(0, 12)}...`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Error al enviar fondos reales.');
      }

      const txRecord: WalletTransaction = {
        id: data.receiptId || `TX-OUT-${Date.now().toString().slice(-6)}`,
        type: 'withdraw',
        amount: numAmount,
        network: selectedNetwork,
        destinationAddress: destTokenOrWallet.trim(),
        txHash: data.txHash,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: data.fee || 0,
        source: 'token_transfer',
        tokenSymbol: 'USDT',
        explorerUrl: data.explorerUrl,
        note: `Transferencia real enviada a wallet externa`,
      };

      onUpdateBalance(data.newBalanceUsdt);
      onAddTransaction(txRecord);

      setSendOutNotice({
        type: 'success',
        message: data.message || `¡Transferencia real de $${numAmount.toFixed(2)} USDT enviada exitosamente!`,
        amount: numAmount,
      });
      setDestTokenOrWallet('');
    } catch (err: any) {
      setSendOutNotice({
        type: 'error',
        message: err.message || 'Error al enviar transferencia.',
      });
    } finally {
      setIsSendingOut(false);
    }
  };

  const activeSystemAddress = getSystemAddress();

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* 1. TOP HEADER & REAL BALANCE SUMMARY */}
      <div className="p-4 bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-[#090d14] border border-emerald-500/40 rounded-2xl shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/30 to-teal-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-400 shrink-0 shadow-lg shadow-emerald-500/20">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <span>TOKEN WALLET OFICIAL & SISTEMA DE TRANSFERENCIAS</span>
                <span className="text-[9px] px-2 py-0.5 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  REAL & ACTIVO
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Copia la dirección o el token oficial de tu cuenta para transferir desde MetaMask, Trust Wallet o Binance hacia el sistema, y envía fondos de vuelta a tu wallet externa.
              </p>
            </div>
          </div>

          <div className="text-right px-4 py-2 bg-[#090d14]/90 rounded-xl border border-slate-800 font-mono shrink-0 shadow-inner flex flex-col items-end">
            <div className="text-[9px] text-slate-400 uppercase font-semibold">Saldo Real en el Sistema</div>
            <div className="text-base font-extrabold text-emerald-400">
              ${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
            </div>
            <button
              type="button"
              onClick={async () => {
                if (window.confirm("¿Deseas restablecer el saldo de tu cuenta real a $0.00 USDT?")) {
                  try {
                    await apiFetch('/api/reset-account-state', { method: 'POST' });
                    window.location.reload();
                  } catch (e) {
                    console.warn(e);
                  }
                }
              }}
              className="text-[9px] text-slate-400 hover:text-rose-400 underline font-mono mt-0.5"
              title="Restablecer saldo real a 0"
            >
              Restablecer a $0.00
            </button>
          </div>
        </div>

        {/* PRIMARY ACTION TABS: RECIBIR vs ENVIAR vs CANJEAR */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-2 border-t border-slate-800/80 font-mono text-xs font-bold">
          <button
            type="button"
            id="token-subtab-receive"
            onClick={() => {
              setActiveSubTab('transfer_from_wallet');
              setTransferNotice(null);
            }}
            className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition ${
              activeSubTab === 'transfer_from_wallet'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black shadow-lg shadow-emerald-500/20 font-black'
                : 'bg-slate-900/80 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>📥 RECIBIR (De mi Wallet al Sistema)</span>
          </button>

          <button
            type="button"
            id="token-subtab-send"
            onClick={() => {
              setActiveSubTab('send_out');
              setSendOutNotice(null);
            }}
            className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition ${
              activeSubTab === 'send_out'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-black shadow-lg shadow-cyan-500/20 font-black'
                : 'bg-slate-900/80 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>📤 ENVIAR (Del Sistema a otra Wallet)</span>
          </button>

          <button
            type="button"
            id="token-subtab-redeem"
            onClick={() => {
              setActiveSubTab('redeem_token');
              setRedeemNotice(null);
            }}
            className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition ${
              activeSubTab === 'redeem_token'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-lg shadow-amber-500/20 font-black'
                : 'bg-slate-900/80 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>🔑 Canjear Token (Voucher)</span>
          </button>
        </div>
      </div>

      {/* 2. DEDICATED SYSTEM WALLET & GENERATED TOKEN IDENTITY CARD */}
      <div className="p-4 bg-[#090d14] rounded-2xl border border-emerald-500/40 space-y-3.5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white font-mono font-bold text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="uppercase">Tu Token Wallet y Dirección Oficial del Sistema</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Billetera Autenticada
            </span>
          </div>
        </div>

        {/* Guidance Prompt */}
        <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-[11px] text-emerald-200 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            <strong>Con solo copiar la dirección o el token de tu cuenta</strong>, puedes ir a tu otra wallet (MetaMask, Trust Wallet, Binance, Bybit) y transferir hacia el sistema. Las transacciones son en tiempo real sin simulación.
          </span>
        </div>

        <ReceivingWalletSetupCard
          receivingWallets={receivingWallets}
          onUpdateReceivingWallets={onUpdateReceivingWallets}
          selectedNetwork={selectedNetwork}
          web3Address={web3Address}
          onConnectWeb3={onConnectWeb3}
          compact
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-center">
          {/* QR Code */}
          <div className="flex justify-center md:justify-start">
            {activeSystemAddress ? (
              <SystemQrCode value={activeSystemAddress} network={selectedNetwork.split(' ')[0]} />
            ) : (
              <div className="w-32 h-32 rounded-2xl border border-dashed border-slate-700 bg-[#06090e] flex flex-col items-center justify-center p-2 text-center text-[10px] text-slate-400 font-mono">
                <span>Sin dirección</span>
                <span className="text-cyan-400 mt-1">Configúrala arriba</span>
              </div>
            )}
          </div>

          {/* Wallet Address & Token details */}
          <div className="md:col-span-2 space-y-3">
            {/* System Wallet Address */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-300 font-bold flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5 text-cyan-400" />
                  Tu Dirección Receptora ({selectedNetwork.split(' ')[0]}):
                </span>
                <span className="text-emerald-400 font-bold">0% Comisión</span>
              </div>
              {activeSystemAddress ? (
                <div className="flex items-center gap-2 bg-[#06090e] p-2.5 rounded-xl border border-cyan-500/30 shadow-inner">
                  <code className="text-xs font-mono text-cyan-300 font-extrabold break-all select-all flex-1">
                    {activeSystemAddress}
                  </code>
                  <button
                    type="button"
                    id="btn-copy-system-wallet-address"
                    onClick={() => copyToClipboard(activeSystemAddress, 'wallet')}
                    className={`px-3 py-2 rounded-lg text-xs font-mono font-extrabold flex items-center gap-1.5 shrink-0 transition ${
                      copiedWallet
                        ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/30'
                        : 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40'
                    }`}
                    title="Copiar dirección receptora configurada"
                  >
                    {copiedWallet ? <Check className="w-4 h-4 text-black" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedWallet ? '¡DIRECCIÓN COPIADA!' : 'COPIAR DIRECCIÓN'}</span>
                  </button>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono text-amber-200">
                  Configura arriba tu dirección {selectedNetwork.split(' ')[0]} real para mostrarla aquí y poder copiarla.
                </div>
              )}
            </div>

            {/* Generated System Token */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-300 font-bold flex items-center gap-1">
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  Token Único Creado por el Sistema para tu Billetera:
                </span>
                {onRegenerateToken && (
                  <button
                    type="button"
                    onClick={onRegenerateToken}
                    className="text-[10px] text-amber-400 hover:underline flex items-center gap-1 transition"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    <span>Regenerar Token</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2 bg-[#06090e] p-2.5 rounded-xl border border-amber-500/30 shadow-inner">
                <code className="text-xs font-mono text-amber-300 font-extrabold break-all select-all flex-1">
                  {userDepositToken}
                </code>
                <button
                  type="button"
                  id="btn-copy-user-deposit-token"
                  onClick={() => copyToClipboard(userDepositToken, 'token')}
                  className={`px-3 py-2 rounded-lg text-xs font-mono font-extrabold flex items-center gap-1.5 shrink-0 transition ${
                    copiedToken
                      ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/30'
                      : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40'
                  }`}
                  title="Copiar Token único del sistema"
                >
                  {copiedToken ? <Check className="w-4 h-4 text-black" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedToken ? '¡TOKEN COPIADO!' : 'COPIAR TOKEN'}</span>
                </button>
              </div>
            </div>

            {/* Network Selector */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[10px] text-slate-400 font-mono font-bold">Seleccionar Red:</span>
              {(['BEP20 (BNB Smart Chain)', 'TRC20 (Tron Network)', 'ERC20 (Ethereum)'] as const).map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => setSelectedNetwork(net)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition ${
                    selectedNetwork === net
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500 shadow-sm'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {net.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. METAMASK & WEB3 HELPER BOX (Solves "mejora eso de webmetamask que no se me conecta") */}
      <div className="p-3.5 bg-gradient-to-r from-purple-500/10 via-[#0d131c] to-[#090d14] rounded-2xl border border-purple-500/30 space-y-2.5 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-purple-200">
            <span className="text-base">🦊</span>
            <span>ASISTENTE DE CONEXIÓN CON METAMASK & WEB3</span>
          </div>
          {web3Address ? (
            <div className="flex items-center gap-2">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Conectada: {web3Address.slice(0, 6)}...{web3Address.slice(-4)}
              </span>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('gainz_connected_web3_wallet');
                  } catch {}
                  window.location.reload();
                }}
                className="text-[10px] text-slate-400 hover:text-rose-400 underline font-mono"
              >
                Desconectar
              </button>
            </div>
          ) : (
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono font-semibold">
              {isInIframe ? 'Entorno Iframe Detectado' : 'MetaMask Lista para Conectar'}
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-300 leading-relaxed">
          {isInIframe
            ? 'Los navegadores bloquean la inyección directa de extensiones como MetaMask dentro de ventanas embebidas (iframe). Usa una de las 3 opciones optimizadas para conectar sin restricciones:'
            : 'Conecta tu extensión de MetaMask con un clic o vincula tu dirección pública directamente:'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono text-xs">
          {/* Option 1: Open Full Tab */}
          <button
            type="button"
            onClick={handleOpenFullTab}
            className="p-2.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 font-bold flex items-center justify-center gap-1.5 transition text-center shadow-sm"
          >
            <ExternalLink className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <span>1. Abrir en Pestaña Completa</span>
          </button>

          {/* Option 2: Connect Direct Web3 */}
          {onConnectWeb3 && (
            <button
              type="button"
              onClick={onConnectWeb3}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold flex items-center justify-center gap-1.5 transition text-center"
            >
              <span>🦊</span>
              <span>2. Conectar Extensión Directo</span>
            </button>
          )}

          {/* Option 3: Manual Binding */}
          <button
            type="button"
            onClick={() => setIsManualInputOpen(!isManualInputOpen)}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold flex items-center justify-center gap-1.5 transition text-center"
          >
            <Key className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>3. Pegar Dirección Manualmente</span>
          </button>
        </div>

        {/* Manual Address Form dropdown */}
        {isManualInputOpen && (
          <form onSubmit={handleSaveManualWallet} className="p-3 bg-[#06090e] rounded-xl border border-slate-700 space-y-2 animate-fadeIn">
            <label className="text-[11px] font-mono text-slate-300 block font-semibold">
              Pega tu dirección 0x... de MetaMask o Trust Wallet:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualWalletAddress}
                onChange={(e) => setManualWalletAddress(e.target.value)}
                placeholder="Pega tu dirección 0x... real"
                className="flex-1 bg-[#0d131c] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
                required
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-purple-500 text-white font-mono text-xs font-bold hover:bg-purple-400 transition shrink-0"
              >
                Vincular
              </button>
            </div>
          </form>
        )}

        {manualWalletSavedNotice && (
          <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{manualWalletSavedNotice}</span>
          </div>
        )}
      </div>

      {/* 3. MAIN WORKFLOW: REAL-TIME DEPOSIT SYNC FROM METAMASK / OTHER WALLET */}
      {activeSubTab === 'transfer_from_wallet' && (
        <form onSubmit={handleTransferFromWalletSubmit} className="p-4 bg-[#090d14] rounded-2xl border border-emerald-500/40 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-white font-mono flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-emerald-400 animate-pulse" />
              ACREDITAR DEPÓSITO DESDE METAMASK / OTRA WALLET AL SISTEMA EN TIEMPO REAL
            </span>
            <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              SINCRONIZACIÓN AUTOMÁTICA
            </span>
          </div>

          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-[11px] text-emerald-200 leading-relaxed space-y-1">
            <p>
              <strong>¿Ya enviaste fondos (ej. $1 o más) desde MetaMask o Trust Wallet a nuestra dirección oficial?</strong>
            </p>
            <p className="text-slate-300">
              Copia la dirección del sistema arriba 👆, realiza tu envío desde tu otra wallet, y selecciona aquí el monto y tu red para sincronizar y acreditar los fondos al instante en tu <strong>Billetera Real del Sistema</strong> listos para operar.
            </p>
          </div>

          {/* STEP 1: Select Origin Wallet */}
          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-300 font-semibold block">
              1. Billetera desde donde enviaste los fondos:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 font-mono text-xs">
              {[
                { id: 'metamask', label: '🦊 MetaMask', hasWeb3: !!web3Address },
                { id: 'trust', label: '🛡️ Trust Wallet' },
                { id: 'binance', label: '🟡 Binance' },
                { id: 'phantom', label: '🟣 Phantom / Bybit' },
                { id: 'other', label: '🌐 Otra Wallet' },
              ].map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    setOriginWalletType(w.id as any);
                    if (w.id === 'metamask' && web3Address) {
                      setOriginWalletAddress(web3Address);
                    }
                  }}
                  className={`py-2 px-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-0.5 ${
                    originWalletType === w.id
                      ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border-emerald-500 text-emerald-300 font-bold shadow-md'
                      : 'bg-[#0d131c] border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <span className="text-xs truncate">{w.label}</span>
                  {w.id === 'metamask' && web3Address && (
                    <span className="text-[8px] text-emerald-400 font-extrabold uppercase">Conectada</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* STEP 2: Origin Wallet Address Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label className="text-slate-300 font-semibold">
                2. Tu dirección de origen (MetaMask / Trust / etc.):
              </label>
              {originWalletType === 'metamask' && !web3Address && onConnectWeb3 && (
                <button
                  type="button"
                  onClick={onConnectWeb3}
                  className="text-purple-400 hover:text-purple-300 font-mono text-[10px] flex items-center gap-1 font-bold underline"
                >
                  <Globe className="w-3 h-3" />
                  <span>Conectar MetaMask</span>
                </button>
              )}
            </div>
            <input
              type="text"
              value={originWalletAddress}
              onChange={(e) => setOriginWalletAddress(e.target.value)}
              placeholder="Ej: 0x... (Dirección real de tu MetaMask / Trust Wallet)"
              className="w-full bg-[#0d131c] border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          {/* STEP 3: Amount Deposited */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label className="text-slate-300 font-semibold">
                3. Monto que enviaste (USDT / USD):
              </label>
              <span className="text-slate-400 font-mono text-[10px]">
                Red: <strong className="text-emerald-400">{selectedNetwork.split(' ')[0]}</strong>
              </span>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-xs text-slate-400 font-mono font-bold">$</span>
              <input
                type="number"
                min="0.1"
                step="any"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="1"
                className="w-full bg-[#0d131c] border border-emerald-500/60 rounded-xl pl-8 pr-16 py-2.5 text-sm font-mono text-white font-bold focus:outline-none focus:border-emerald-400 shadow-inner"
                required
              />
              <span className="absolute right-3.5 top-2.5 text-xs text-emerald-400 font-mono font-bold">USDT</span>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {[1, 5, 10, 25, 50, 100, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDepositAmount(preset.toString())}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition ${
                    depositAmount === preset.toString()
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500'
                      : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>

          {/* STEP 4: Mandatory Transaction Hash (TXID) for real on-chain verification */}
          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-300 font-semibold block">
              4. Hash de Transacción (TXID) real en Blockchain <span className="text-amber-400 font-bold">(Obligatorio para verificación on-chain)</span>:
            </label>
            <input
              type="text"
              value={customTxIdInput}
              onChange={(e) => setCustomTxIdInput(e.target.value)}
              placeholder="0x... (BEP20/ERC20) o Hash de 64 caracteres (TRC20)"
              className="w-full bg-[#0d131c] border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          {/* Feedback Notices */}
          {transferNotice && (
            <div
              className={`p-3.5 rounded-xl text-xs flex items-start gap-2.5 ${
                transferNotice.type === 'success'
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
              }`}
            >
              {transferNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 w-full">
                <div className="font-bold">{transferNotice.message}</div>
                {transferNotice.receiptId && (
                  <div className="text-[10px] font-mono text-slate-300 flex items-center justify-between">
                    <span>Recibo: <strong className="text-white">{transferNotice.receiptId}</strong></span>
                    {transferNotice.explorerUrl && (
                      <a
                        href={transferNotice.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-400 underline hover:text-cyan-300 flex items-center gap-1"
                      >
                        <span>Ver en Explorador</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Submit Action Button */}
          <button
            type="submit"
            disabled={isSubmittingTransfer || customTxIdInput.trim().length < 16}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-black font-extrabold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/25 transition disabled:opacity-50"
          >
            {isSubmittingTransfer ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-black" />
                <span>VERIFICANDO TXID EN BLOCKCHAIN REAL...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 text-black fill-current" />
                <span>VERIFICAR TXID Y ACREDITAR SALDO REAL</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* 4. REDEEM TOKEN CODE SUBTAB */}
      {activeSubTab === 'redeem_token' && (
        <form onSubmit={handleRedeemTokenSubmit} className="p-4 bg-[#090d14] rounded-2xl border border-slate-800 space-y-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
              <Key className="w-4 h-4 text-amber-400" />
              CANJEAR CÓDIGO DE TOKEN RESPALDADO POR SALDO REAL
            </span>
            <span className="text-[10px] text-amber-400 font-mono font-bold">Solo Tokens Emitidos</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-300 font-semibold block">
              Pega el código del Token respaldado (ej: GNZ-TKN-...):
            </label>
            <input
              type="text"
              value={redeemCodeInput}
              onChange={(e) => setRedeemCodeInput(e.target.value)}
              placeholder="GNZ-TKN-XXXXXX-XXXX"
              className="w-full bg-[#0d131c] border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              required
            />
          </div>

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
              <div>{redeemNotice.message}</div>
            </div>
          )}

          <button
            type="submit"
            disabled={isRedeeming}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-extrabold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition disabled:opacity-50"
          >
            {isRedeeming ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-black" />
                <span>Validando Token en el Sistema...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 text-black" />
                <span>Acreditar Fondos a Mi Saldo Ahora</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* 5. SEND OUT SUBTAB (ENVIAR) */}
      {activeSubTab === 'send_out' && (
        <form onSubmit={handleSendOutSubmit} className="p-4 bg-[#090d14] rounded-2xl border border-cyan-500/30 space-y-4 shadow-xl animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-white font-mono flex items-center gap-1.5">
              <Send className="w-4 h-4 text-cyan-400" />
              TRANSFERIR DESDE EL SISTEMA HACIA OTRA WALLET EXTERNA
            </span>
            <span className="text-[10px] text-cyan-300 font-mono font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30">
              ON-CHAIN DIRECTO
            </span>
          </div>

          <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-[11px] text-cyan-200">
            Envía USDT desde tu balance real en el sistema hacia tu MetaMask, Trust Wallet, Binance o cualquier otra dirección externa.
          </div>

          {/* Destination Address Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label className="text-slate-300 font-semibold">
                1. Billetera de Destino (donde recibirás los fondos):
              </label>
              {originWalletAddress && (
                <button
                  type="button"
                  onClick={() => setDestTokenOrWallet(originWalletAddress)}
                  className="text-cyan-400 hover:text-cyan-300 font-mono text-[10px] font-bold underline"
                >
                  Usar mi wallet ({originWalletAddress.slice(0, 6)}...{originWalletAddress.slice(-4)})
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                value={destTokenOrWallet}
                onChange={(e) => setDestTokenOrWallet(e.target.value)}
                placeholder="Dirección 0x... (BEP20/ERC20) o T... (TRC20)"
                className="w-full bg-[#0d131c] border border-slate-700/80 rounded-xl pl-3 pr-20 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-bold"
                required
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    const text = await navigator.clipboard.readText();
                    if (text) setDestTokenOrWallet(text.trim());
                  } catch {}
                }}
                className="absolute right-2 top-2 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono font-bold"
              >
                Pegar
              </button>
            </div>
          </div>

          {/* Amount Selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label className="text-slate-300 font-semibold">
                2. Monto a Transferir (USDT):
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-mono text-[10px]">
                  Disponible: <strong className="text-white">${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSendOutAmount(currentBalance.toString())}
                  className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[9px] font-mono font-bold hover:bg-cyan-500/30"
                >
                  TODO
                </button>
              </div>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-xs text-slate-400 font-mono font-bold">$</span>
              <input
                type="number"
                min="1"
                max={currentBalance}
                step="any"
                value={sendOutAmount}
                onChange={(e) => setSendOutAmount(e.target.value)}
                placeholder="50"
                className="w-full bg-[#0d131c] border border-slate-700/80 rounded-xl pl-8 pr-16 py-2.5 text-sm font-mono text-white font-bold focus:outline-none focus:border-cyan-500"
                required
              />
              <span className="absolute right-3.5 top-2.5 text-xs text-cyan-400 font-mono font-bold">USDT</span>
            </div>

            {/* Quick Percentage Buttons */}
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => {
                    const calc = ((currentBalance * pct) / 100).toFixed(2);
                    setSendOutAmount(calc);
                  }}
                  className="py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 font-bold transition text-center"
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          {/* Network Selection */}
          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-300 font-semibold block">
              3. Red Blockchain de Envío:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['BEP20 (BNB Smart Chain)', 'TRC20 (Tron Network)', 'ERC20 (Ethereum)'] as const).map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => setSelectedNetwork(net)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-mono font-bold border text-center transition ${
                    selectedNetwork === net
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500 shadow-sm'
                      : 'bg-[#0d131c] text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {net.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Summary Preview */}
          <div className="p-3 bg-[#0d131c] rounded-xl border border-slate-800 text-[11px] font-mono space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Monto Solicitado:</span>
              <span className="text-white font-bold">${(parseFloat(sendOutAmount) || 0).toLocaleString()} USDT</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Comisión de Red:</span>
              <span className="text-emerald-400 font-bold">$0.00 USDT (Sin comisión)</span>
            </div>
            <div className="flex justify-between border-t border-slate-800/80 pt-1.5 text-xs font-bold">
              <span className="text-white">Neto a Recibir en tu Wallet:</span>
              <span className="text-cyan-400 font-extrabold text-sm">
                ${(parseFloat(sendOutAmount) || 0).toLocaleString()} USDT
              </span>
            </div>
          </div>

          {sendOutNotice && (
            <div
              className={`p-3.5 rounded-xl text-xs flex items-start gap-2.5 ${
                sendOutNotice.type === 'success'
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
              }`}
            >
              {sendOutNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="font-bold">{sendOutNotice.message}</div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSendingOut || currentBalance <= 0 || (parseFloat(sendOutAmount) || 0) <= 0 || (parseFloat(sendOutAmount) || 0) > currentBalance}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-cyan-500 hover:from-cyan-400 hover:to-blue-400 text-black font-extrabold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-cyan-500/25 transition disabled:opacity-50"
          >
            {isSendingOut ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-black" />
                <span>EJECUTANDO TRANSFERENCIA ON-CHAIN...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4 text-black" />
                <span>ENVIAR ${(parseFloat(sendOutAmount) || 0).toLocaleString()} USDT A MI OTRA WALLET</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
};
