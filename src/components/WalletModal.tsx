import React, { useState, useEffect } from 'react';
import { 
  X, 
  Wallet, 
  ArrowDownLeft, 
  ArrowUpRight, 
  CheckCircle2, 
  Copy, 
  ShieldCheck, 
  DollarSign, 
  AlertCircle,
  ExternalLink,
  History,
  RefreshCw,
  Clock,
  Sparkles,
  Zap,
  Download,
  BookmarkPlus,
  QrCode,
  Check,
  Trash2,
  Bookmark,
  Key,
  Code2,
  Terminal,
  Cpu,
  Coins,
  CheckCheck,
  Send,
  ArrowRight,
  Share2,
  HelpCircle,
  Info,
  Globe,
  Link2,
  Landmark,
  Building2,
  BadgeCheck
} from 'lucide-react';
import { AccountMode, WalletTransaction, RealAccountConfig, SystemTokenItem, ReceivingWallets } from '../types';
import { TokenHubSection } from './TokenHubSection';
import { BankDepositSection } from './BankDepositSection';
import { EasyTokenTransferSection } from './EasyTokenTransferSection';
import { ReceivingWalletSetupCard } from './ReceivingWalletSetupCard';
import { apiFetch } from '../utils/apiClient';

export interface SavedAddress {
  id: string;
  name: string;
  network: 'USDT (TRC20)' | 'USDT (BEP20)' | 'USDT (ERC20)' | 'Bitcoin (BTC)' | 'Solana (SOL)';
  address: string;
}

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountMode: AccountMode;
  currentBalance: number;
  onUpdateBalance: (newBalance: number) => void;
  initialTab?: 'deposit' | 'withdraw' | 'tokens' | 'history';
  initialAmount?: string;
  onOpenRealModal?: () => void;
  realConfig?: RealAccountConfig;
  isEmbedded?: boolean;
}

// Authentic styled SVG QR Code component
const SvgQrCode: React.FC<{ value: string; network: string }> = ({ value, network }) => {
  return (
    <div className="flex flex-col items-center justify-center p-3 bg-white rounded-2xl shadow-md border border-slate-200 select-none">
      <svg
        viewBox="0 0 100 100"
        className="w-32 h-32"
        shapeRendering="crispEdges"
      >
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

        {/* Timing and data matrix blocks */}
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
        <rect x="28" y="46" width="5" height="5" fill="#0f172a" />
        <rect x="8" y="56" width="25" height="4" fill="#0f172a" />

        <rect x="69" y="36" width="5" height="5" fill="#0f172a" />
        <rect x="79" y="36" width="5" height="5" fill="#0f172a" />
        <rect x="89" y="36" width="5" height="5" fill="#0f172a" />
        <rect x="69" y="46" width="5" height="5" fill="#0f172a" />
        <rect x="89" y="46" width="5" height="5" fill="#0f172a" />
        <rect x="69" y="56" width="25" height="4" fill="#0f172a" />

        <rect x="36" y="69" width="5" height="5" fill="#0f172a" />
        <rect x="46" y="69" width="5" height="5" fill="#0f172a" />
        <rect x="56" y="69" width="5" height="5" fill="#0f172a" />
        <rect x="36" y="79" width="5" height="5" fill="#0f172a" />
        <rect x="56" y="79" width="5" height="5" fill="#0f172a" />
        <rect x="36" y="89" width="25" height="4" fill="#0f172a" />

        <rect x="69" y="69" width="5" height="5" fill="#0f172a" />
        <rect x="79" y="69" width="5" height="5" fill="#0f172a" />
        <rect x="89" y="69" width="5" height="5" fill="#0f172a" />
        <rect x="79" y="79" width="5" height="5" fill="#0f172a" />
        <rect x="69" y="89" width="15" height="5" fill="#0f172a" />

        {/* Center Logo badge */}
        <circle cx="50" cy="50" r="11" fill="#00e676" />
        <text
          x="50"
          y="54"
          textAnchor="middle"
          fontSize="11"
          fontWeight="bold"
          fill="#000000"
          fontFamily="monospace"
        >
          ₮
        </text>
      </svg>
      <span className="text-[10px] font-mono font-black text-slate-800 mt-1.5 uppercase">
        {network}
      </span>
    </div>
  );
};

const EMPTY_WALLETS: ReceivingWallets = {
  trc20: '',
  bep20: '',
  erc20: '',
  sol: '',
};

export const WalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  onClose,
  accountMode,
  currentBalance,
  onUpdateBalance,
  initialTab = 'withdraw',
  initialAmount,
  onOpenRealModal,
  realConfig,
  isEmbedded = false,
}) => {
  if (!isOpen && !isEmbedded) return null;
  const [activeTab, setActiveTab] = useState<'withdraw' | 'deposit' | 'tokens' | 'history'>(initialTab);
  const [amount, setAmount] = useState(initialAmount || '1000');
  const [network, setNetwork] = useState<'USDT (TRC20)' | 'USDT (BEP20)' | 'USDT (ERC20)' | 'Bitcoin (BTC)' | 'Solana (SOL)'>('USDT (TRC20)');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState<string>('');
  const [completedTx, setCompletedTx] = useState<WalletTransaction | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Withdrawal Mode: 'binance_official' | 'binance_profits' | 'token_direct' | 'web3_direct'
  const [withdrawMethod, setWithdrawMethod] = useState<'binance_official' | 'binance_profits' | 'token_direct' | 'web3_direct'>('binance_official');

  // Web3 Direct Wallet states (MetaMask / Trust Wallet / Binance Web3)
  const [web3Address, setWeb3Address] = useState<string | null>(null);
  const [web3ChainId, setWeb3ChainId] = useState<string | null>(null);
  const [isConnectingWeb3, setIsConnectingWeb3] = useState(false);
  const [isSendingWeb3, setIsSendingWeb3] = useState(false);
  const [web3Error, setWeb3Error] = useState<string | null>(null);
  const [web3Success, setWeb3Success] = useState<string | null>(null);
  const [isManualLinkingWeb3, setIsManualLinkingWeb3] = useState(false);
  const [manualWeb3AddressInput, setManualWeb3AddressInput] = useState('');

  // Binance API Feedback & Direct Portal
  const [binanceNoticeMsg, setBinanceNoticeMsg] = useState<string | null>(null);
  const [binanceWithdrawId, setBinanceWithdrawId] = useState<string | null>(null);

  // Update amount if initialAmount is passed or changes
  useEffect(() => {
    if (initialAmount) {
      setAmount(initialAmount);
    }
  }, [initialAmount]);

  // User-configured real receiving wallets (synced with backend account_state)
  const [receivingWallets, setReceivingWallets] = useState<ReceivingWallets>(EMPTY_WALLETS);

  // Saved Address Book (Real user-saved addresses only)
  const [savedWallets, setSavedWallets] = useState<SavedAddress[]>([]);

  const [isSavingWallet, setIsSavingWallet] = useState(false);
  const [newWalletLabel, setNewWalletLabel] = useState('');
  const [walletSavedNotice, setWalletSavedNotice] = useState('');

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const savedWeb3 = localStorage.getItem('gainz_connected_web3_wallet');
      if (savedWeb3) setWeb3Address(savedWeb3);

      const savedBook = localStorage.getItem('gainz_saved_address_book');
      if (savedBook) {
        const parsed = JSON.parse(savedBook);
        if (Array.isArray(parsed) && parsed.length > 0) setSavedWallets(parsed);
      }

      const savedTx = localStorage.getItem('gainz_wallet_transactions');
      if (savedTx) {
        const parsedTx = JSON.parse(savedTx);
        if (Array.isArray(parsedTx) && parsedTx.length > 0) setTransactions(parsedTx);
      }

      const savedToken = localStorage.getItem('gainz_user_deposit_token');
      if (savedToken) {
        setUserDepositToken(savedToken);
      } else {
        const newToken = `gnz_wtoken_${Math.random().toString(36).substring(2, 10)}${Math.random().toString(36).substring(2, 10)}`;
        localStorage.setItem('gainz_user_deposit_token', newToken);
        setUserDepositToken(newToken);
      }
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem('gainz_saved_address_book', JSON.stringify(savedWallets));
  }, [savedWallets]);

  // Real transactions list saved in localStorage (starts empty until real verified transfers)
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);

  useEffect(() => {
    localStorage.setItem('gainz_wallet_transactions', JSON.stringify(transactions));
  }, [transactions]);

  // Deposit Methods: 'token_transfer' | 'bank_transfer' | 'external_wallet' | 'binance' | 'token_webhook' | 'blockchain' | 'web3'
  const [depositMethod, setDepositMethod] = useState<'token_transfer' | 'bank_transfer' | 'external_wallet' | 'binance' | 'token_webhook' | 'blockchain' | 'web3'>('binance');

  const TOKEN_CONTRACT_BEP20 = '0x55d398326f99059fF775485246999027B3197955';
  const [copiedContract, setCopiedContract] = useState(false);
  const [isDepositingBinanceToken, setIsDepositingBinanceToken] = useState(false);
  const [binanceTokenNotice, setBinanceTokenNotice] = useState<{
    type: 'success' | 'error';
    message: string;
    receiptId?: string;
    txHash?: string;
    explorerUrl?: string;
  } | null>(null);

  // External Wallet Deposit states (Trust Wallet, MetaMask, Binance, Phantom, Ledger, etc.)
  const [extSenderWallet, setExtSenderWallet] = useState(web3Address || '');
  const [extAmount, setExtAmount] = useState('100');
  const [extNetwork, setExtNetwork] = useState<'USDT (TRC20)' | 'USDT (BEP20)' | 'USDT (ERC20)' | 'Bitcoin (BTC)' | 'Solana (SOL)'>('USDT (BEP20)');
  const [extTxHash, setExtTxHash] = useState('');
  const [extNote, setExtNote] = useState('');
  const [isReceivingExternal, setIsReceivingExternal] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const getDepositAddress = (net: string) => {
    if (net.includes('TRC20')) return receivingWallets.trc20 || '';
    if (net.includes('SOL')) return receivingWallets.sol || '';
    if (net.includes('ERC20')) return receivingWallets.erc20 || '';
    if (net.includes('BTC')) return '';
    return receivingWallets.bep20 || '';
  };

  const [externalNotice, setExternalNotice] = useState<{
    type: 'success' | 'error';
    message: string;
    receiptId?: string;
    txHash?: string;
    explorerUrl?: string;
    creditedAmount?: number;
  } | null>(null);

  // Reset Real Balance states
  const [isResettingBalance, setIsResettingBalance] = useState(false);
  const [resetNotice, setResetNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // User Deposit Wallet Token (Stored in localStorage or generated)
  const [userDepositToken, setUserDepositToken] = useState<string>('');

  // Binance TXID verification states
  const [binanceTxidInput, setBinanceTxidInput] = useState('');
  const [isVerifyingTxid, setIsVerifyingTxid] = useState(false);
  const [txidNotice, setTxidNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Deposit TXID states for Binance Pay / General Blockchain & Token Webhook
  const [codeSnippetTab, setCodeSnippetTab] = useState<'curl' | 'json' | 'python'>('curl');
  const [depositTxHash, setDepositTxHash] = useState('');
  const [externalSimNotice, setExternalSimNotice] = useState('');

  // Binance Quick Transfer state
  const [isQuickTransferring, setIsQuickTransferring] = useState(false);
  const [quickTransferNotice, setQuickTransferNotice] = useState<{ type: 'success' | 'error'; message: string; receiptId?: string } | null>(null);

  // Binance Send Profits state
  const [profitSendAmount, setProfitSendAmount] = useState<string>('500');
  const [isSendingProfits, setIsSendingProfits] = useState(false);
  const [profitSendNotice, setProfitSendNotice] = useState<{ type: 'success' | 'error'; message: string; receiptId?: string } | null>(null);

  // ==========================================
  // TOKEN SYSTEM & WALLET BRIDGE STATES
  // ==========================================
  const [tokenHubTab, setTokenHubTab] = useState<'from_wallet' | 'to_wallet' | 'create_token' | 'redeem' | 'tokens_list'>('from_wallet');
  const [tokenDepositSubTab, setTokenDepositSubTab] = useState<'redeem_token' | 'send_from_wallet' | 'api_webhook'>('redeem_token');
  const [systemTokens, setSystemTokens] = useState<SystemTokenItem[]>([]);

  // 1. Send from external wallet to system with token
  const [tokenDepSourceWallet, setTokenDepSourceWallet] = useState(web3Address || '');
  const [tokenDepAmount, setTokenDepAmount] = useState('500');
  const [tokenDepNetwork, setTokenDepNetwork] = useState('BEP20 (BNB Smart Chain)');
  const [tokenDepTxHash, setTokenDepTxHash] = useState('');
  const [isSendingFromWallet, setIsSendingFromWallet] = useState(false);
  const [tokenFromWalletNotice, setTokenFromWalletNotice] = useState<{ type: 'success' | 'error'; message: string; txHash?: string; explorerUrl?: string } | null>(null);

  // 2. Send to external wallet via token
  const [tokenSendTargetWallet, setTokenSendTargetWallet] = useState('');
  const [tokenSendAmount, setTokenSendAmount] = useState('250');
  const [tokenSendNetwork, setTokenSendNetwork] = useState('BEP20 (BNB Smart Chain)');
  const [isSendingToWallet, setIsSendingToWallet] = useState(false);
  const [tokenToWalletNotice, setTokenToWalletNotice] = useState<{ type: 'success' | 'error'; message: string; txHash?: string; explorerUrl?: string } | null>(null);

  // 3. Create transfer token voucher
  const [createTokenAmount, setCreateTokenAmount] = useState('100');
  const [createTokenNote, setCreateTokenNote] = useState('');
  const [createTokenTarget, setCreateTokenTarget] = useState('');
  const [isCreatingToken, setIsCreatingToken] = useState(false);
  const [createTokenNotice, setCreateTokenNotice] = useState<{ type: 'success' | 'error'; message: string; token?: any } | null>(null);

  // 4. Redeem token
  const [redeemTokenCode, setRedeemTokenCode] = useState('');
  const [redeemDestination, setRedeemDestination] = useState<'system_balance' | 'external_wallet'>('system_balance');
  const [redeemTargetWallet, setRedeemTargetWallet] = useState('');
  const [isRedeemingToken, setIsRedeemingToken] = useState(false);
  const [redeemNotice, setRedeemNotice] = useState<{ type: 'success' | 'error'; message: string; txHash?: string; explorerUrl?: string } | null>(null);

  // Refresh active system tokens list
  const fetchSystemTokens = () => {
    apiFetch('/api/token-system/active-tokens')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.tokens)) {
          setSystemTokens(data.tokens);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchSystemTokens();
    apiFetch('/api/receiving-wallets')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.receivingWallets) {
          setReceivingWallets(data.receivingWallets);
        }
      })
      .catch(() => {});
  }, []);

  // Sync web3Address with tokenDepSourceWallet and extSenderWallet if user connects Web3
  useEffect(() => {
    if (web3Address) {
      setTokenDepSourceWallet(web3Address);
      setExtSenderWallet(web3Address);
    }
  }, [web3Address]);

  // Handler 1: Transfer from external wallet to system via Token (Requires real on-chain TXID)
  const handleSendFromWalletWithToken = async () => {
    const numAmount = parseFloat(tokenDepAmount);
    if (!numAmount || numAmount <= 0) {
      setTokenFromWalletNotice({ type: 'error', message: 'Por favor introduce un monto válido en USDT.' });
      return;
    }
    const cleanTx = tokenDepTxHash.trim();
    if (!cleanTx || cleanTx.length < 16) {
      setTokenFromWalletNotice({ type: 'error', message: 'Debes ingresar el Hash / TXID real de la transacción en blockchain (mínimo 16 caracteres) para validar el depósito.' });
      return;
    }
    const source = tokenDepSourceWallet.trim();
    if (!source || source.length < 10) {
      setTokenFromWalletNotice({ type: 'error', message: 'Ingresa la dirección pública real de tu billetera de origen.' });
      return;
    }

    setIsSendingFromWallet(true);
    setTokenFromWalletNotice(null);

    try {
      const res = await apiFetch('/api/token-system/send-from-wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numAmount,
          sourceWallet: source,
          token: userDepositToken,
          network: tokenDepNetwork,
          txHash: cleanTx,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.error || data.message || 'No se pudo verificar el TXID en la blockchain.');
      }

      const credited = Number(data.creditedAmount || data.amount || numAmount);
      onUpdateBalance(data.newBalanceUsdt);
      const newTx: WalletTransaction = {
        id: data.receiptId || `tx-tokendep-${Date.now()}`,
        type: 'deposit',
        amount: credited,
        network: data.network || tokenDepNetwork,
        destinationAddress: receivingWallets.bep20 || receivingWallets.trc20 || source,
        txHash: data.txHash,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        explorerUrl: data.explorerUrl,
        source: 'blockchain_transfer',
        note: `Depósito real verificado on-chain desde ${source.slice(0, 8)}...`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      setCompletedTx(newTx);
      setTokenFromWalletNotice({
        type: 'success',
        message: `¡Depósito real verificado! +$${credited.toLocaleString()} USDT acreditados a tu cuenta.`,
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
      });
      setTokenDepTxHash('');
      fetchSystemTokens();
    } catch (err: any) {
      setTokenFromWalletNotice({ type: 'error', message: err.message || 'Fallo al verificar la transacción en blockchain.' });
    } finally {
      setIsSendingFromWallet(false);
    }
  };

  // Handler 2: Send directly to external wallet via Binance SAPI
  const handleSendToWalletDirect = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const numAmount = parseFloat(tokenSendAmount);
    if (!numAmount || numAmount <= 0) {
      setTokenToWalletNotice({ type: 'error', message: 'Por favor introduce un monto válido en USDT.' });
      return;
    }
    if (numAmount > currentBalance) {
      setTokenToWalletNotice({ type: 'error', message: `Saldo insuficiente. Tu saldo disponible es de $${currentBalance.toLocaleString()} USDT.` });
      return;
    }
    const target = tokenSendTargetWallet.trim();
    if (!target || target.length < 10) {
      setTokenToWalletNotice({ type: 'error', message: 'Por favor ingresa la dirección de wallet de destino válida.' });
      return;
    }

    setIsSendingToWallet(true);
    setTokenToWalletNotice(null);

    try {
      const res = await apiFetch('/api/token-system/send-to-wallet-direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numAmount,
          destinationWallet: target,
          network: tokenSendNetwork,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.error || data.message || 'Error al procesar envío real a wallet.');
      }

      onUpdateBalance(data.newBalanceUsdt);
      const newTx: WalletTransaction = {
        id: data.receiptId || `tx-tokensend-${Date.now()}`,
        type: 'withdraw',
        amount: numAmount,
        network: tokenSendNetwork,
        destinationAddress: target,
        txHash: data.txHash,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: data.fee || 1.0,
        explorerUrl: data.explorerUrl,
        source: 'blockchain_transfer',
        note: `Retiro real emitido a Wallet ${target.slice(0, 8)}...`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      setCompletedTx(newTx);
      setTokenToWalletNotice({
        type: 'success',
        message: `¡Envío real completado! -$${numAmount.toLocaleString()} USDT transmitidos a tu wallet externa.`,
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
      });
      fetchSystemTokens();
    } catch (err: any) {
      setTokenToWalletNotice({ type: 'error', message: err.message || 'Fallo al procesar envío a wallet.' });
    } finally {
      setIsSendingToWallet(false);
    }
  };

  // Handler 3: Create System Token Voucher
  const handleCreateSystemToken = async () => {
    const numAmount = parseFloat(createTokenAmount);
    if (!numAmount || numAmount <= 0) {
      setCreateTokenNotice({ type: 'error', message: 'Por favor introduce un monto válido en USDT.' });
      return;
    }
    if (numAmount > currentBalance) {
      setCreateTokenNotice({ type: 'error', message: `Saldo insuficiente para generar este token. Disponible: $${currentBalance.toLocaleString()} USDT.` });
      return;
    }

    setIsCreatingToken(true);
    setCreateTokenNotice(null);

    try {
      const res = await apiFetch('/api/token-system/create-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numAmount,
          note: createTokenNote,
          targetWallet: createTokenTarget,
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
        amount: numAmount,
        network: 'GNZ-TOKEN PROTOCOL',
        destinationAddress: data.token.tokenId,
        txHash: `TOKEN-${data.token.tokenId}`,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        source: 'blockchain_transfer',
        note: `Token de Transferencia generado [${data.token.tokenId}]`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      setCreateTokenNotice({
        type: 'success',
        message: `¡Token creado exitosamente! Código: ${data.token.tokenId}`,
        token: data.token,
      });
      fetchSystemTokens();
    } catch (err: any) {
      setCreateTokenNotice({ type: 'error', message: err.message || 'Error al crear Token del sistema.' });
    } finally {
      setIsCreatingToken(false);
    }
  };

  // Handler 4: Redeem Token to system balance or external wallet
  const handleRedeemSystemToken = async () => {
    const code = redeemTokenCode.trim();
    if (!code) {
      setRedeemNotice({ type: 'error', message: 'Por favor ingresa el código del Token a canjear.' });
      return;
    }
    if (redeemDestination === 'external_wallet' && !redeemTargetWallet.trim()) {
      setRedeemNotice({ type: 'error', message: 'Por favor ingresa la dirección de wallet de destino para enviar los fondos.' });
      return;
    }

    setIsRedeemingToken(true);
    setRedeemNotice(null);

    try {
      const res = await apiFetch('/api/token-system/redeem-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokenId: code,
          destination: redeemDestination,
          walletAddress: redeemTargetWallet.trim(),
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
        destinationAddress: data.destination === 'system_balance' ? 'Saldo Institucional GainzAlgo' : redeemTargetWallet.trim(),
        txHash: data.txHash || `REDEEM-${code}`,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        explorerUrl: data.explorerUrl,
        source: 'blockchain_transfer',
        note: `Token ${code} canjeado a ${data.destination === 'system_balance' ? 'Saldo del Sistema' : 'Wallet Externa'}`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      if (data.destination === 'system_balance') {
        setCompletedTx(newTx);
      }
      setRedeemNotice({
        type: 'success',
        message: data.message || `¡Token ${code} canjeado con éxito por $${data.amount} USDT!`,
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
      });
      setRedeemTokenCode('');
      fetchSystemTokens();
    } catch (err: any) {
      setRedeemNotice({ type: 'error', message: err.message || 'Fallo al canjear Token.' });
    } finally {
      setIsRedeemingToken(false);
    }
  };

  // Load persistent transfers from server
  useEffect(() => {
    apiFetch('/api/account-state')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.transfersHistory) && data.transfersHistory.length > 0) {
          setTransactions((prev) => {
            const seen = new Set(prev.map((p) => p.id || p.txHash));
            const toAdd: WalletTransaction[] = [];
            data.transfersHistory.forEach((item: any) => {
              if (!seen.has(item.id) && !seen.has(item.txHash)) {
                toAdd.push({
                  id: item.id || `tx-${item.timestamp}`,
                  type: item.type === 'deposit' || item.type === 'binance_transfer' ? 'deposit' : 'withdraw',
                  amount: item.amount,
                  network: item.network || 'USDT',
                  destinationAddress: item.destinationAddress || (item.type === 'profit_to_binance' ? 'Cuenta Binance Spot (Interno)' : 'Billetera Externa'),
                  txHash: item.txHash || item.receiptId || `BNB-${item.id}`,
                  status: item.status || 'COMPLETED',
                  timestamp: item.timestamp,
                  fee: item.fee || 0,
                  explorerUrl: item.explorerUrl,
                  source: item.type === 'binance_transfer' || item.type === 'profit_to_binance' ? 'binance_direct' : 'blockchain_transfer',
                  note: item.note,
                });
              }
            });
            return [...toAdd, ...prev];
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleBinanceQuickTransfer = async () => {
    setIsQuickTransferring(true);
    setQuickTransferNotice(null);
    try {
      const res = await apiFetch('/api/binance-quick-transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok || !data.success || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.message || 'No se pudo sincronizar el saldo real desde Binance API.');
      }
      const syncedAmount = Number(data.liveSpotUsdt ?? data.newBalanceUsdt);
      onUpdateBalance(data.newBalanceUsdt);
      const newTx: WalletTransaction = {
        id: data.receiptId || `tx-binance-${Date.now()}`,
        type: 'deposit',
        amount: syncedAmount,
        network: 'Binance Spot API (Real)',
        destinationAddress: 'Cuenta Real GainzAlgo',
        txHash: data.receiptId,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        source: 'binance_direct',
        note: `Saldo real sincronizado desde Binance Spot (${data.account || 'API'})`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      setCompletedTx(newTx);
      setQuickTransferNotice({
        type: 'success',
        message: data.message || `Saldo real sincronizado desde Binance Spot: $${data.newBalanceUsdt.toLocaleString()} USDT.`,
        receiptId: data.receiptId,
      });
    } catch (err: any) {
      setQuickTransferNotice({ type: 'error', message: err?.message || 'No se pudo sincronizar el saldo real con Binance.' });
    } finally {
      setIsQuickTransferring(false);
    }
  };

  const handleSendProfitsToBinance = async () => {
    const profitNum = parseFloat(profitSendAmount);
    if (!profitNum || profitNum <= 0) {
      setProfitSendNotice({ type: 'error', message: 'Por favor introduce un monto válido para enviar a Binance.' });
      return;
    }
    if (profitNum > currentBalance) {
      setProfitSendNotice({ type: 'error', message: `Saldo insuficiente. Tu saldo disponible es de $${currentBalance.toLocaleString()} USDT.` });
      return;
    }
    setIsSendingProfits(true);
    setProfitSendNotice(null);
    try {
      const res = await apiFetch('/api/binance-send-profits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: profitNum,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.message || 'Error al enviar ganancias a Binance.');
      }
      onUpdateBalance(data.newBalanceUsdt);
      const newTx: WalletTransaction = {
        id: data.receiptId || `tx-profit-${Date.now()}`,
        type: 'withdraw',
        amount: profitNum,
        network: 'Binance SAPI (Real)',
        destinationAddress: `Cuenta Binance Spot (${data.account || 'API'})`,
        txHash: data.txHash || data.receiptId,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        source: 'binance_direct',
        note: `Fondos enviados a tu cuenta real de Binance Spot. ID: ${data.receiptId || data.txHash}`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      setCompletedTx(newTx);
      setProfitSendNotice({
        type: 'success',
        message: data.message || `¡$${profitNum.toLocaleString()} USDT de ganancias enviados con éxito a tu cuenta de Binance!`,
        receiptId: data.receiptId,
      });
    } catch (err: any) {
      setProfitSendNotice({ type: 'error', message: err?.message || 'Error al enviar ganancias a Binance.' });
    } finally {
      setIsSendingProfits(false);
    }
  };

  const handleRegenerateDepositToken = () => {
    const newToken = `gnz_wtoken_${Math.random().toString(36).substring(2, 10)}${Math.random().toString(36).substring(2, 10)}`;
    setUserDepositToken(newToken);
    localStorage.setItem('gainz_user_deposit_token', newToken);
    setExternalSimNotice('¡Nuevo Token de Billetera generado y actualizado!');
    setTimeout(() => setExternalSimNotice(''), 3000);
  };

  const handleCopyAddress = (addr: string) => {
    if (!addr) return;
    copyToClipboard(addr);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2500);
  };

  const handleCopyContract = () => {
    navigator.clipboard.writeText(TOKEN_CONTRACT_BEP20);
    setCopiedContract(true);
    setTimeout(() => setCopiedContract(false), 2500);
  };

  const handleDepositWithRealBinanceToken = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanTx = binanceTxidInput.trim();
    if (!cleanTx || cleanTx.length < 16) {
      setBinanceTokenNotice({ type: 'error', message: 'Debes ingresar el TXID / Hash real generado por Binance en la blockchain (mínimo 16 caracteres).' });
      return;
    }

    setIsDepositingBinanceToken(true);
    setBinanceTokenNotice(null);

    try {
      const res = await apiFetch('/api/binance-token-deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderWallet: 'Billetera Binance Spot',
          network: network,
          txHash: cleanTx,
          note: `Depósito real desde Binance verificado on-chain en red ${network}`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.message || 'No se pudo verificar el TXID en la red blockchain.');
      }

      const credited = Number(data.creditedAmount || data.amount || 0);
      onUpdateBalance(data.newBalanceUsdt);

      const newTx: WalletTransaction = {
        id: data.receiptId || `tx-binance-tkn-${Date.now()}`,
        type: 'deposit',
        amount: credited,
        network: data.network || network,
        destinationAddress: getDepositAddressForNetwork(network),
        txHash: data.txHash,
        status: 'COMPLETED',
        timestamp: data.timestamp || Date.now(),
        fee: 0,
        explorerUrl: data.explorerUrl,
        source: 'binance_direct',
        note: `Depósito real verificado en blockchain desde Binance`,
      };

      setTransactions((prev) => [newTx, ...prev]);
      setCompletedTx(newTx);
      setBinanceTokenNotice({
        type: 'success',
        message: data.message || `¡Depósito real de +$${credited.toLocaleString()} USDT verificado y acreditado!`,
        receiptId: data.receiptId,
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
      });
      setBinanceTxidInput('');
    } catch (err: any) {
      setBinanceTokenNotice({ type: 'error', message: err?.message || 'Error al verificar el depósito real con TXID.' });
    } finally {
      setIsDepositingBinanceToken(false);
    }
  };

  const handleVerifyBinanceTxid = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTx = binanceTxidInput.trim();
    if (!cleanTx || cleanTx.length < 16) {
      setTxidNotice({ type: 'error', message: 'Por favor introduce un TXID (Hash de transacción) real válido (mínimo 16 caracteres).' });
      return;
    }

    setIsVerifyingTxid(true);
    setTxidNotice(null);

    try {
      const res = await apiFetch('/api/verify-binance-txid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          txHash: cleanTx,
          network,
          depositToken: userDepositToken,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.message || 'No se pudo verificar el TXID en la blockchain.');
      }

      const credited = Number(data.creditedAmount || data.amount || 0);
      const newTx: WalletTransaction = {
        id: data.receiptId || `tx-dep-binance-${Date.now()}`,
        type: 'deposit',
        amount: credited,
        network: data.network || network,
        destinationAddress: getDepositAddressForNetwork(network),
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        source: 'binance_direct',
        note: `Verificado on-chain con ${data.confirmations || 1} confirmaciones blockchain`,
      };

      onUpdateBalance(data.newBalanceUsdt);
      setTransactions(prev => [newTx, ...prev]);
      setCompletedTx(newTx);
      setTxidNotice({ type: 'success', message: `¡Depósito real verificado! Se acreditaron +$${credited.toFixed(2)} USDT a tu saldo.` });
      setBinanceTxidInput('');
    } catch (err: any) {
      setTxidNotice({ type: 'error', message: err?.message || 'Error al verificar TXID.' });
    } finally {
      setIsVerifyingTxid(false);
    }
  };

  // Handler 5: Receive Real Funds from External Wallet (MetaMask, Trust Wallet, Binance, etc.)
  const handleReceiveExternalDeposit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const num = parseFloat(extAmount);
    const cleanTx = extTxHash.trim();
    if (!cleanTx || cleanTx.length < 16) {
      setExternalNotice({ type: 'error', message: 'Debes ingresar el Hash / TXID real de la transacción en blockchain (mínimo 16 caracteres) para verificar y acreditar los fondos.' });
      return;
    }

    setIsReceivingExternal(true);
    setExternalNotice(null);

    try {
      const res = await apiFetch('/api/receive-external-wallet-deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: num || 0,
          senderWallet: extSenderWallet.trim(),
          network: extNetwork,
          txHash: cleanTx,
          note: extNote.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.message || 'No se pudo verificar la transacción en blockchain.');
      }

      const credited = Number(data.creditedAmount || data.amount || 0);
      onUpdateBalance(data.newBalanceUsdt);

      const newTx: WalletTransaction = {
        id: data.receiptId || `tx-ext-${Date.now()}`,
        type: 'deposit',
        amount: credited,
        network: data.network || extNetwork,
        destinationAddress: 'Cuenta Real Trading GainzAlgo',
        txHash: data.txHash,
        status: 'COMPLETED',
        timestamp: data.timestamp || Date.now(),
        fee: 0,
        explorerUrl: data.explorerUrl,
        source: 'blockchain_transfer',
        note: `Fondos reales verificados on-chain desde [${data.senderWallet || extSenderWallet}]`,
      };

      setTransactions((prev) => [newTx, ...prev]);
      setCompletedTx(newTx);
      setExternalNotice({
        type: 'success',
        message: data.message || `¡Fondos reales verificados! Se acreditaron +$${credited.toLocaleString()} USDT a tu cuenta real.`,
        receiptId: data.receiptId,
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
        creditedAmount: credited,
      });
      setExtTxHash('');
    } catch (err: any) {
      setExternalNotice({
        type: 'error',
        message: err.message || 'Fallo al verificar el depósito on-chain desde la wallet externa.',
      });
    } finally {
      setIsReceivingExternal(false);
    }
  };

  // Handler 6: Reset Real Balance to clean $0.00 state
  const handleResetRealAccountBalance = async () => {
    if (!window.confirm('¿Confirmas que deseas reiniciar tu cuenta real a $0.00 USDT? Tu saldo permanecerá en $0.00 hasta que recibas una transferencia desde otra wallet.')) {
      return;
    }

    setIsResettingBalance(true);
    setResetNotice(null);

    try {
      const res = await apiFetch('/api/reset-real-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Error al reiniciar saldo.');
      }

      onUpdateBalance(0);
      setResetNotice({
        type: 'success',
        message: 'Saldo real reiniciado exitosamente a $0.00 USDT. Tu cuenta está lista para recibir fondos desde otra wallet.',
      });
      setTimeout(() => setResetNotice(null), 5000);
    } catch (err: any) {
      setResetNotice({
        type: 'error',
        message: err.message || 'Error al reiniciar saldo.',
      });
    } finally {
      setIsResettingBalance(false);
    }
  };

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  const handleConnectWeb3 = async () => {
    setWeb3Error(null);
    setWeb3Success(null);

    const anyWin = typeof window !== 'undefined' ? (window as any) : {};
    let provider = anyWin.ethereum;

    if (provider?.providers?.length) {
      provider = provider.providers.find((p: any) => p.isMetaMask) || provider.providers[0];
    } else if (!provider && anyWin.web3?.currentProvider) {
      provider = anyWin.web3.currentProvider;
    }

    if (!provider) {
      if (isInIframe) {
        setWeb3Error('Por políticas de seguridad del navegador, las extensiones Web3 como MetaMask no pueden inyectarse dentro de una vista previa en marco (iframe). Puedes hacer clic en "Abrir en Pestaña Completa" para conectar tu extensión directamente, o usar "Vincular Wallet Manualmente" aquí.');
      } else {
        setWeb3Error('No se detectó extensión Web3 (MetaMask / Trust Wallet / Binance Web3) instalada en este navegador. Abre la app en un navegador compatible o usa la opción "Vincular Wallet Manualmente".');
      }
      return;
    }

    setIsConnectingWeb3(true);
    try {
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      if (accounts && accounts.length > 0) {
        const addr = accounts[0];
        setWeb3Address(addr);
        try {
          localStorage.setItem('gainz_connected_web3_wallet', addr);
        } catch (_) {}

        try {
          const chain = await provider.request({ method: 'eth_chainId' });
          setWeb3ChainId(chain);
        } catch (_) {}

        if (provider.on) {
          provider.on('accountsChanged', (newAccounts: string[]) => {
            if (newAccounts.length > 0) {
              setWeb3Address(newAccounts[0]);
              try { localStorage.setItem('gainz_connected_web3_wallet', newAccounts[0]); } catch (_) {}
            } else {
              setWeb3Address(null);
              try { localStorage.removeItem('gainz_connected_web3_wallet'); } catch (_) {}
            }
          });
          provider.on('chainChanged', (newChainId: string) => {
            setWeb3ChainId(newChainId);
          });
        }

        setWeb3Success(`¡Billetera Web3 Conectada (${addr.slice(0, 6)}...${addr.slice(-4)})!`);
        setTimeout(() => setWeb3Success(null), 4000);
      }
    } catch (err: any) {
      if (err?.code === 4001) {
        setWeb3Error('Cancelaste la solicitud de conexión en MetaMask.');
      } else if (err?.code === -32002) {
        setWeb3Error('Ya hay una ventana de MetaMask esperando tu confirmación. Haz clic en el icono de MetaMask en tu barra de extensiones.');
      } else {
        setWeb3Error(err?.message || 'Error al conectar con la billetera Web3.');
      }
    } finally {
      setIsConnectingWeb3(false);
    }
  };

  const handleSyncOnChainBalance = async () => {
    setWeb3Error(null);
    setWeb3Success(null);
    const anyWin = typeof window !== 'undefined' ? (window as any) : {};
    let provider = anyWin.ethereum;
    if (!provider) {
      setWeb3Error('Conecta tu extensión Web3 (MetaMask) en una pestaña completa para consultar tu saldo on-chain.');
      return;
    }
    try {
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      const addr = accounts[0] || web3Address;
      if (!addr) {
        setWeb3Error('Conecta tu MetaMask primero.');
        return;
      }

      const balanceHex = await provider.request({
        method: 'eth_getBalance',
        params: [addr, 'latest']
      });
      const wei = parseInt(balanceHex, 16);
      const nativeBalance = wei / 1e18;

      const cleanAddr = addr.toLowerCase().replace(/^0x/, '');
      const data = `0x70a08231000000000000000000000000${cleanAddr}`;
      const tokenContract = '0x55d398326f99059fF775485246999027B3197955'; // USDT BEP20
      const tokenRes = await provider.request({
        method: 'eth_call',
        params: [{ to: tokenContract, data }, 'latest']
      });
      const tokenUnits = tokenRes && tokenRes !== '0x' ? parseInt(tokenRes, 16) / 1e18 : 0;

      setWeb3Success(`Saldo leído en tu billetera externa (${addr.slice(0, 6)}...${addr.slice(-4)}): ${tokenUnits.toFixed(2)} USDT BEP20 | ${nativeBalance.toFixed(4)} BNB. Para acreditar fondos en el sistema, deposita mediante MetaMask o verifica un TXID real.`);
      setTimeout(() => setWeb3Success(null), 7000);
    } catch (err: any) {
      setWeb3Error('Error al consultar saldo de la blockchain: ' + (err?.message || 'Fallo RPC'));
    }
  };

  const handleDisconnectWeb3 = () => {
    setWeb3Address(null);
    setWeb3ChainId(null);
    try {
      localStorage.removeItem('gainz_connected_web3_wallet');
    } catch (_) {}
    setWeb3Success('Billetera Web3 desconectada.');
    setTimeout(() => setWeb3Success(null), 3000);
  };

  const handleManualLinkWalletSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = manualWeb3AddressInput.trim();
    if (!clean || clean.length < 10) {
      setWeb3Error('Por favor ingresa una dirección de wallet válida (ej: 0x... o T...).');
      return;
    }
    setWeb3Address(clean);
    try {
      localStorage.setItem('gainz_connected_web3_wallet', clean);
    } catch (_) {}
    setIsManualLinkingWeb3(false);
    setWeb3Success(`¡Wallet vinculada correctamente (${clean.slice(0, 6)}...${clean.slice(-4)})!`);
    setTimeout(() => setWeb3Success(null), 4000);
  };

  const handleOpenFullTab = () => {
    if (typeof window !== 'undefined') {
      window.open(window.location.href, '_blank');
    }
  };

  const handleOpenMetaMaskMobile = () => {
    if (typeof window !== 'undefined') {
      const cleanUrl = window.location.href.replace(/^https?:\/\//, '');
      window.open(`https://metamask.app.link/dapp/${cleanUrl}`, '_blank');
    }
  };

  const waitForEvmReceipt = async (provider: any, txHash: string) => {
    for (let i = 0; i < 10; i++) {
      try {
        const receipt = await provider.request({
          method: 'eth_getTransactionReceipt',
          params: [txHash],
        });
        if (receipt && receipt.blockNumber) {
          return receipt;
        }
      } catch (_) {}
      await new Promise((r) => setTimeout(r, 1500));
    }
    return null;
  };

  const handleSendWeb3OnChain = async () => {
    setWeb3Error(null);
    setWeb3Success(null);

    if (!web3Address) {
      await handleConnectWeb3();
      return;
    }

    const anyWin = typeof window !== 'undefined' ? (window as any) : {};
    const provider = anyWin.ethereum;
    if (!provider) {
      setWeb3Error('Extensión Web3 (MetaMask) no detectada. Abre en pestaña completa para firmar transacciones reales on-chain.');
      return;
    }

    if (!destinationAddress.trim()) {
      setWeb3Error('Ingresa la dirección de la wallet de destino para enviar tus fondos.');
      return;
    }

    if (numAmount <= 0 || numAmount > currentBalance) {
      setWeb3Error(numAmount <= 0 ? 'Introduce un monto válido a transferir.' : `Saldo insuficiente ($${currentBalance.toFixed(2)} USDT disponibles).`);
      return;
    }

    setIsSendingWeb3(true);
    try {
      const cleanTo = destinationAddress.trim().toLowerCase().replace(/^0x/, '').padStart(64, '0');
      const isEth = web3ChainId === '0x1';
      const decimals = isEth ? 6 : 18;
      const factor = BigInt(10) ** BigInt(decimals);
      const integerUnits = BigInt(Math.floor(numAmount)) * factor;
      const fractionUnits = BigInt(Math.floor((numAmount % 1) * Math.pow(10, decimals)));
      const hexAmount = (integerUnits + fractionUnits).toString(16).padStart(64, '0');
      const transferData = `0xa9059cbb${cleanTo}${hexAmount}`;

      const tokenContract = isEth
        ? '0xdAC17F958D2ee523a2206206994597C13D831ec7'
        : '0x55d398326f99059fF775485246999027B3197955';

      const txHash = await provider.request({
        method: 'eth_sendTransaction',
        params: [{
          from: web3Address,
          to: tokenContract,
          data: transferData,
        }],
      });

      await waitForEvmReceipt(provider, txHash);

      const res = await apiFetch('/api/wallet-withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numAmount,
          network: isEth ? 'USDT (ERC20)' : 'USDT (BEP20)',
          destinationAddress: destinationAddress.trim(),
          signedTxHash: txHash,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.message || `Transacción enviada (${txHash.slice(0, 10)}...), esperando confirmación en red.`);
      }

      const explorer = data.explorerUrl || (isEth ? `https://etherscan.io/tx/${txHash}` : `https://bscscan.com/tx/${txHash}`);

      const newTx: WalletTransaction = {
        id: `tx-web3-${Date.now()}`,
        type: 'withdraw',
        amount: numAmount,
        network: isEth ? 'USDT (ERC20)' : 'USDT (BEP20)',
        destinationAddress: destinationAddress.trim(),
        txHash,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0.20,
        explorerUrl: explorer,
        source: 'blockchain_transfer',
        note: 'Transferencia REAL On-Chain verificada en Web3 (MetaMask)',
      };

      setTransactions(prev => [newTx, ...prev]);
      setCompletedTx(newTx);
      onUpdateBalance(data.newBalanceUsdt);
      setWeb3Success(`¡Transacción confirmada en la blockchain! Hash: ${txHash.slice(0, 10)}...`);
    } catch (err: any) {
      setWeb3Error(err?.message || 'La transferencia fue cancelada o rechazada en tu billetera Web3.');
    } finally {
      setIsSendingWeb3(false);
    }
  };

  const handleDepositWeb3OnChain = async () => {
    setWeb3Error(null);
    setWeb3Success(null);

    if (!web3Address) {
      await handleConnectWeb3();
      return;
    }

    const anyWin = typeof window !== 'undefined' ? (window as any) : {};
    const provider = anyWin.ethereum;

    if (!provider) {
      setWeb3Error('No se detectó extensión Web3 (MetaMask / Trust Wallet) en esta vista. Abre en Pestaña Completa o envía USDT desde tu app móvil y valida el TXID en "Otra Wallet Cripto".');
      return;
    }

    const depAmount = parseFloat(amount);
    if (!depAmount || depAmount <= 0) {
      setWeb3Error('Introduce un monto válido mayor a 0 USDT.');
      return;
    }

    setIsSendingWeb3(true);
    try {
      const isEth = web3ChainId === '0x1';
      const targetAddr = (isEth ? receivingWallets.erc20 : receivingWallets.bep20).trim();
      if (!/^0x[0-9a-fA-F]{40}$/.test(targetAddr)) {
        setIsSendingWeb3(false);
        setWeb3Error(`Primero configura tu propia dirección receptora real (${isEth ? 'ERC20' : 'BEP20'}) en Billetera antes de enviar fondos on-chain.`);
        return;
      }
      const vaultAddress = targetAddr.toLowerCase().replace(/^0x/, '').padStart(64, '0');
      const decimals = isEth ? 6 : 18;
      const factor = BigInt(10) ** BigInt(decimals);
      const integerUnits = BigInt(Math.floor(depAmount)) * factor;
      const fractionUnits = BigInt(Math.floor((depAmount % 1) * Math.pow(10, decimals)));
      const hexAmount = (integerUnits + fractionUnits).toString(16).padStart(64, '0');
      const transferData = `0xa9059cbb${vaultAddress}${hexAmount}`;

      const tokenContract = isEth
        ? '0xdAC17F958D2ee523a2206206994597C13D831ec7'
        : '0x55d398326f99059fF775485246999027B3197955';

      const txHash = await provider.request({
        method: 'eth_sendTransaction',
        params: [{
          from: web3Address,
          to: tokenContract,
          data: transferData,
        }],
      });

      await waitForEvmReceipt(provider, txHash);

      const depRes = await apiFetch('/api/token-system/send-from-wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: depAmount,
          sourceWallet: web3Address,
          token: userDepositToken,
          network: isEth ? 'USDT (ERC20)' : 'USDT (BEP20)',
          txHash,
          note: `Depósito on-chain firmado en MetaMask (${txHash.slice(0, 10)}...)`,
        }),
      });
      const depData = await depRes.json();
      if (!depRes.ok || !depData.success || typeof depData.newBalanceUsdt !== 'number') {
        throw new Error(depData.message || `Tu TXID (${txHash}) fue enviado. Si aún se está minando en blockchain, valídalo en unos segundos en "Otra Wallet Cripto".`);
      }

      const credited = Number(depData.creditedAmount || depData.amount || depAmount);
      const explorer = depData.explorerUrl || (isEth ? `https://etherscan.io/tx/${txHash}` : `https://bscscan.com/tx/${txHash}`);
      onUpdateBalance(depData.newBalanceUsdt);

      const newTx: WalletTransaction = {
        id: depData.receiptId || `tx-web3-dep-${Date.now()}`,
        type: 'deposit',
        amount: credited,
        network: isEth ? 'USDT (ERC20)' : 'USDT (BEP20)',
        destinationAddress: targetAddr,
        txHash,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        explorerUrl: explorer,
        source: 'blockchain_transfer',
        note: 'Depósito REAL On-Chain confirmado con MetaMask',
      };

      setTransactions(prev => [newTx, ...prev]);
      setCompletedTx(newTx);
      setWeb3Success(`¡Depósito REAL confirmado en la blockchain! +$${credited.toLocaleString()} USDT | Hash: ${txHash.slice(0, 10)}...`);
    } catch (err: any) {
      setWeb3Error(err?.message || 'MetaMask canceló o rechazó la transacción. Verifica tu saldo de USDT y gas (BNB/ETH).');
    } finally {
      setIsSendingWeb3(false);
    }
  };

  if (!isOpen && !isEmbedded) return null;

  // Calculate fees
  const fee = network.includes('TRC20') ? 1.0 : network.includes('BEP20') ? 0.3 : network.includes('ERC20') ? 4.5 : 2.0;
  const numAmount = parseFloat(amount) || 0;
  const netAmount = Math.max(0, numAmount - fee);

  const handleSetMax = () => {
    const maxSafe = Math.max(0, currentBalance);
    setAmount(maxSafe.toFixed(2));
  };

  const handleSetPercent = (pct: number) => {
    const val = (currentBalance * (pct / 100));
    setAmount(val.toFixed(2));
  };

  const handleSelectSavedWallet = (wallet: SavedAddress) => {
    setNetwork(wallet.network);
    setDestinationAddress(wallet.address);
    setWalletSavedNotice(`Wallet "${wallet.name}" seleccionada`);
    setTimeout(() => setWalletSavedNotice(''), 2500);
  };

  const handleSaveCurrentAddress = () => {
    if (!destinationAddress.trim() || !newWalletLabel.trim()) return;
    const newEntry: SavedAddress = {
      id: `sw-${Date.now()}`,
      name: newWalletLabel.trim(),
      network,
      address: destinationAddress.trim(),
    };
    setSavedWallets(prev => [newEntry, ...prev]);
    setIsSavingWallet(false);
    setNewWalletLabel('');
    setWalletSavedNotice(`¡"${newEntry.name}" guardada en tu libreta!`);
    setTimeout(() => setWalletSavedNotice(''), 3000);
  };

  const handleDeleteSavedWallet = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedWallets(prev => prev.filter(w => w.id !== id));
  };

  const handleExportCSV = () => {
    if (transactions.length === 0) return;
    const headers = ['ID', 'Tipo', 'Monto_USDT', 'Fee_USDT', 'Neto_USDT', 'Red', 'Direccion_Destino', 'TXID_Hash', 'Fecha', 'Estado'];
    const rows = transactions.map(t => [
      t.id,
      t.type,
      t.amount,
      t.fee,
      (t.amount - (t.fee || 0)).toFixed(2),
      `"${t.network}"`,
      `"${t.destinationAddress}"`,
      t.txHash,
      new Date(t.timestamp).toISOString(),
      t.status,
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `gainzalgo_transacciones_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Validate destination address format according to selected network
  const getAddressValidation = (addr: string, net: string) => {
    if (!addr || !addr.trim()) return null;
    const clean = addr.trim();
    if (net.includes('TRC20')) {
      if (clean.startsWith('T') && clean.length >= 33 && clean.length <= 35) {
        return { isValid: true, msg: 'Dirección TRC20 válida (Red TRON)' };
      }
      return { isValid: false, msg: 'La dirección TRC20 debe comenzar con "T" y tener 34 caracteres.' };
    }
    if (net.includes('BEP20')) {
      if (clean.startsWith('0x') && clean.length === 42) {
        return { isValid: true, msg: 'Dirección BEP20 válida (BNB Smart Chain)' };
      }
      return { isValid: false, msg: 'La dirección BEP20 debe comenzar con "0x" y tener 42 caracteres.' };
    }
    if (net.includes('ERC20')) {
      if (clean.startsWith('0x') && clean.length === 42) {
        return { isValid: true, msg: 'Dirección ERC20 válida (Ethereum Mainnet)' };
      }
      return { isValid: false, msg: 'La dirección ERC20 debe comenzar con "0x" y tener 42 caracteres.' };
    }
    if (net.includes('SOL')) {
      if (clean.length >= 32 && clean.length <= 44) {
        return { isValid: true, msg: 'Dirección Solana válida' };
      }
      return { isValid: false, msg: 'La dirección Solana debe tener entre 32 y 44 caracteres.' };
    }
    return { isValid: true, msg: 'Formato de dirección aceptado' };
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (numAmount <= 0) {
      setErrorMsg('Por favor introduce un monto válido para retirar.');
      return;
    }

    if (numAmount > currentBalance) {
      setErrorMsg(`Saldo insuficiente. Tu saldo disponible es de $${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT.`);
      return;
    }

    if (!destinationAddress || destinationAddress.trim().length < 8) {
      setErrorMsg('Por favor ingresa la dirección de tu billetera de destino.');
      return;
    }

    const validation = getAddressValidation(destinationAddress, network);
    if (validation && !validation.isValid) {
      setErrorMsg(validation.msg);
      return;
    }

    setIsProcessing(true);
    setProcessStep('1/3 Validando permisos de seguridad y saldo disponible...');

    try {
      await new Promise((r) => setTimeout(r, 450));
      setProcessStep('2/3 Generando firma de transacción en la blockchain...');

      const res = await apiFetch('/api/wallet-withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numAmount,
          network,
          destinationAddress: destinationAddress.trim(),
          accountMode,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.txHash || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.message || 'Error al procesar la transferencia en Binance SAPI.');
      }

      if (data.binanceWithdrawId) {
        setBinanceWithdrawId(data.binanceWithdrawId);
      }
      if (data.binanceNotice) {
        setBinanceNoticeMsg(String(data.binanceNotice));
      }

      setProcessStep('3/3 Confirmando orden real en la red...');
      await new Promise((r) => setTimeout(r, 350));

      const newTx: WalletTransaction = {
        id: data.binanceWithdrawId ? `tx-binance-${data.binanceWithdrawId}` : `tx-${Date.now()}`,
        type: 'withdraw',
        amount: numAmount,
        network,
        destinationAddress: destinationAddress.trim(),
        txHash: data.txHash,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: data.fee !== undefined ? data.fee : fee,
        explorerUrl: data.explorerUrl || (network.includes('TRC20') ? `https://tronscan.org/#/transaction/${data.txHash}` : `https://bscscan.com/tx/${data.txHash}`),
        source: data.isBinanceDirect ? 'binance_direct' : 'blockchain_transfer',
        note: data.binanceNotice || `Retiro real a ${destinationAddress.slice(0, 6)}...${destinationAddress.slice(-4)}`,
      };

      onUpdateBalance(data.newBalanceUsdt);
      setTransactions((prev) => [newTx, ...prev]);
      setCompletedTx(newTx);
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo procesar el retiro real en Binance SAPI. Verifica permisos de retiro e IP en tu API Key.');
    } finally {
      setIsProcessing(false);
      setProcessStep('');
    }
  };

  const getDepositAddressForNetwork = (net: string) => {
    if (net.includes('TRC20')) return receivingWallets.trc20 || '';
    if (net.includes('BEP20')) return receivingWallets.bep20 || '';
    if (net.includes('ERC20')) return receivingWallets.erc20 || '';
    if (net.includes('SOL')) return receivingWallets.sol || '';
    if (net.includes('BTC')) return '';
    return receivingWallets.bep20 || '';
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTx = depositTxHash.trim();
    if (!cleanTx || cleanTx.length < 16) {
      setErrorMsg('Debes ingresar el TXID / Hash real de la transacción en blockchain (mínimo 16 caracteres) para verificar el depósito.');
      return;
    }

    setIsProcessing(true);
    setErrorMsg('');

    try {
      setProcessStep(`1/2 Verificando TXID en la red ${network}...`);
      const res = await apiFetch('/api/wallet-deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numAmount || 0,
          network,
          accountMode,
          txHash: cleanTx,
          depositAddress: getDepositAddressForNetwork(network),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || typeof data.newBalanceUsdt !== 'number') {
        throw new Error(data.message || 'No se pudo verificar el TXID en la blockchain.');
      }

      const credited = Number(data.creditedAmount || data.amount || 0);
      setProcessStep(`2/2 Acreditando +$${credited.toLocaleString()} USDT verificados on-chain...`);
      await new Promise((r) => setTimeout(r, 300));

      const newTx: WalletTransaction = {
        id: data.receiptId || `tx-dep-${Date.now()}`,
        type: 'deposit',
        amount: credited,
        network: data.network || network,
        destinationAddress: getDepositAddressForNetwork(network),
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
        status: 'COMPLETED',
        timestamp: Date.now(),
        fee: 0,
        source: 'blockchain_transfer',
        note: `Depósito real verificado on-chain (${data.confirmations || 1} confs)`,
      };

      onUpdateBalance(data.newBalanceUsdt);
      setTransactions((prev) => [newTx, ...prev]);
      setCompletedTx(newTx);
      setDepositTxHash('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al verificar el depósito en blockchain.');
    } finally {
      setIsProcessing(false);
      setProcessStep('');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const content = (
    <div className="bg-[#0b0f17] border border-slate-800/80 rounded-3xl w-full max-w-5xl overflow-hidden shadow-2xl animate-fadeIn">
      {/* MetaMask Pro Web3 Style Hero Header */}
      <div className="bg-gradient-to-r from-[#0f172a] via-[#131b2c] to-[#0f172a] px-6 py-6 border-b border-slate-800/80">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-mono font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
                Account 1 • GainzWallet PRO
              </span>
              <span className="text-[10px] bg-emerald-500/15 text-emerald-300 px-2 py-0.5 rounded-full font-bold border border-emerald-500/30 font-mono">
                AI Trading Linked
              </span>
            </div>
            <div className="flex items-baseline gap-3 pt-1">
              <h2 className="text-3xl sm:text-4xl font-black text-white font-['JetBrains_Mono'] tracking-tight">
                ${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-emerald-400 text-lg font-bold">USDT</span>
              </h2>
              <span className="text-xs text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                +4.82% APY Staked
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono">
              Balance Multi-Token: <strong className="text-amber-300">{(currentBalance * 100).toLocaleString('en-US')} $GAINZ</strong> • IA Bot 24/7 Activo
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyToClipboard(userDepositToken)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-mono transition shadow-lg"
              title="Copiar Token de Acceso"
            >
              <Key className="w-3.5 h-3.5 text-amber-400" />
              <span>Token: {userDepositToken.slice(0, 8)}...</span>
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition shadow-md"
              title="Cerrar y volver al panel principal"
            >
              <X className="w-4 h-4" />
              <span>Cerrar</span>
            </button>
          </div>
        </div>

        {/* 4 Major Action Buttons (MetaMask Pro Style: Comprar, Canjear, Enviar, Recibir) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6">
          <button
            onClick={() => {
              setActiveTab('deposit');
              setCompletedTx(null);
            }}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gradient-to-b from-emerald-500/20 to-emerald-600/10 border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 hover:text-emerald-200 transition shadow-lg shadow-emerald-500/10 group"
          >
            <div className="p-2.5 rounded-xl bg-emerald-500 text-black shadow-md shadow-emerald-500/30 group-hover:scale-110 transition mb-1.5">
              <ArrowDownLeft className="w-5 h-5 font-bold" />
            </div>
            <span className="text-xs font-bold font-mono">Comprar / Depositar</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('tokens');
              setCompletedTx(null);
            }}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gradient-to-b from-amber-500/20 to-amber-600/10 border border-amber-500/40 hover:border-amber-400 text-amber-300 hover:text-amber-200 transition shadow-lg shadow-amber-500/10 group"
          >
            <div className="p-2.5 rounded-xl bg-amber-500 text-black shadow-md shadow-amber-500/30 group-hover:scale-110 transition mb-1.5">
              <Coins className="w-5 h-5 font-bold" />
            </div>
            <span className="text-xs font-bold font-mono">Canjear / Swap</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('withdraw');
              setCompletedTx(null);
            }}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gradient-to-b from-cyan-500/20 to-cyan-600/10 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 hover:text-cyan-200 transition shadow-lg shadow-cyan-500/10 group"
          >
            <div className="p-2.5 rounded-xl bg-cyan-500 text-black shadow-md shadow-cyan-500/30 group-hover:scale-110 transition mb-1.5">
              <ArrowUpRight className="w-5 h-5 font-bold" />
            </div>
            <span className="text-xs font-bold font-mono">Enviar / Retirar</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('history');
              setCompletedTx(null);
            }}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gradient-to-b from-purple-500/20 to-purple-600/10 border border-purple-500/40 hover:border-purple-400 text-purple-300 hover:text-purple-200 transition shadow-lg shadow-purple-500/10 group"
          >
            <div className="p-2.5 rounded-xl bg-purple-500 text-white shadow-md shadow-purple-500/30 group-hover:scale-110 transition mb-1.5">
              <History className="w-5 h-5 font-bold" />
            </div>
            <span className="text-xs font-bold font-mono">Historial Pro</span>
          </button>
        </div>
      </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 p-2 bg-[#090d14] border-b border-slate-800 gap-1.5 text-xs font-bold font-mono">
          <button
            id="wallet-tab-deposit"
            onClick={() => {
              setActiveTab('deposit');
              setCompletedTx(null);
            }}
            className={`py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition ${
              activeTab === 'deposit'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black shadow-md shadow-emerald-500/20 font-extrabold'
                : 'text-slate-400 hover:text-white bg-slate-900/60'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>Depositar</span>
          </button>

          <button
            id="wallet-tab-tokens"
            onClick={() => {
              setActiveTab('tokens');
              setCompletedTx(null);
            }}
            className={`py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition ${
              activeTab === 'tokens'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-md shadow-amber-500/20 font-extrabold'
                : 'text-slate-400 hover:text-white bg-slate-900/60'
            }`}
          >
            <Key className="w-4 h-4 text-amber-400" />
            <span>Token Wallet (Enviar / Recibir)</span>
          </button>

          <button
            id="wallet-tab-withdraw"
            onClick={() => {
              setActiveTab('withdraw');
              setCompletedTx(null);
            }}
            className={`py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition ${
              activeTab === 'withdraw'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-black shadow-md shadow-cyan-500/20 font-extrabold'
                : 'text-slate-400 hover:text-white bg-slate-900/60'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Retirar / Enviar</span>
          </button>

          <button
            id="wallet-tab-history"
            onClick={() => {
              setActiveTab('history');
              setCompletedTx(null);
            }}
            className={`py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition ${
              activeTab === 'history'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/20 font-extrabold'
                : 'text-slate-400 hover:text-white bg-slate-900/60'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Historial Transacciones</span>
          </button>
        </div>



        {/* Content Area */}
        <div className="p-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* SUCCESS MODAL VIEW */}
          {completedTx && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs space-y-3 animate-fadeIn">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-full bg-emerald-500/20 text-[#00e676]">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-white">
                    ¡{completedTx.type === 'withdraw' ? 'Retiro Confirmado con Éxito' : 'Depósito Acreditado'}!
                  </h4>
                  <p className="text-emerald-300 font-medium">
                    {completedTx.type === 'withdraw'
                      ? 'Los fondos han sido transmitidos a la red blockchain y enviados a tu wallet.'
                      : 'El saldo se ha actualizado en tiempo real en tu cuenta.'}
                  </p>
                </div>
              </div>

              <div className="bg-[#090d14] p-3 rounded-xl border border-slate-800 space-y-2 font-mono text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Monto Solicitado:</span>
                  <strong className="text-white">${completedTx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT</strong>
                </div>
                {completedTx.fee !== undefined && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Comisión de Red (Gas):</span>
                    <span className="text-rose-400 font-bold">-${completedTx.fee.toFixed(2)} USDT</span>
                  </div>
                )}
                <div className="flex justify-between text-sm border-t border-slate-800 pt-1.5">
                  <span className="text-slate-300 font-bold">Monto Neto en tu Wallet:</span>
                  <span className="text-emerald-400 font-black text-sm">
                    ${((completedTx.amount || 0) - (completedTx.fee || 0)).toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT
                  </span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-slate-400">Red Blockchain:</span>
                  <span className="text-amber-400 font-bold">{completedTx.network}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Tu Dirección:</span>
                  <div className="flex items-center gap-1">
                    <span className="text-white truncate max-w-[180px] text-[11px]">{completedTx.destinationAddress}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(completedTx.destinationAddress || '')}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Copiar Dirección"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-800 pt-2">
                  <span className="text-slate-400">TXID Hash:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#38bdf8] text-[11px] truncate max-w-[150px]">{completedTx.txHash}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(completedTx.txHash)}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Copiar Hash"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    {completedTx.explorerUrl && (
                      <a
                        href={completedTx.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/30 flex items-center gap-1 text-[10px] font-bold px-1.5 transition"
                        title="Ver en explorador blockchain"
                      >
                        <span>Explorador</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => setCompletedTx(null)}
                  className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-[#00e676] text-black hover:bg-[#00c853] transition"
                >
                  Realizar otra Operación
                </button>
                <button
                  onClick={onClose}
                  className="py-2 px-4 rounded-xl text-xs font-bold bg-slate-800 text-white hover:bg-slate-700 transition"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}

          { !completedTx && activeTab === 'withdraw' && (
            <div className="space-y-4">
              {/* Channel Selector for Withdrawal */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#090d14] rounded-xl border border-slate-800 text-xs font-bold font-mono">
                <button
                  type="button"
                  onClick={() => setWithdrawMethod('binance_official')}
                  className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition text-center ${
                    withdrawMethod === 'binance_official'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-white bg-slate-900/40'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">A Otra Wallet Cripto</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWithdrawMethod('token_direct')}
                  className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition text-center ${
                    withdrawMethod === 'token_direct'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-white bg-slate-900/40'
                  }`}
                >
                  <Key className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">Enviar por Token</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWithdrawMethod('binance_profits')}
                  className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition text-center ${
                    withdrawMethod === 'binance_profits'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-white bg-slate-900/40'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">A Binance Spot</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWithdrawMethod('web3_direct')}
                  className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition text-center ${
                    withdrawMethod === 'web3_direct'
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-white bg-slate-900/40'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="truncate">Directo Web3</span>
                </button>
              </div>

              {withdrawMethod === 'binance_official' ? (
                <form onSubmit={handleWithdrawSubmit} className="space-y-4">
                  {/* Withdrawal Information Banner */}
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-amber-300 font-bold font-mono">
                        <ShieldCheck className="w-4 h-4 text-amber-400" />
                        <span>RETIRO DESDE TU CUENTA DE BINANCE A TU WALLET</span>
                      </div>
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono font-bold">
                        0% RETENCIONES
                      </span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      Para que los USDT caigan <strong>físicamente en tu wallet externa</strong> (Trust Wallet, MetaMask, Ledger), la orden se emite desde tu cuenta oficial de Binance. Puedes solicitarla vía API o abrir directamente el portal oficial con 2FA.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (destinationAddress.trim()) {
                            navigator.clipboard.writeText(destinationAddress.trim());
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }
                          window.open('https://www.binance.com/es/my/wallet/account/main/withdrawal/crypto/USDT', '_blank');
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 transition"
                      >
                        <ExternalLink className="w-3 h-3 text-amber-400" />
                        <span>{copied ? '¡Dirección Copiada! Abriendo Binance...' : 'Portal Oficial de Retiro Binance (1-Clic)'}</span>
                      </button>
                    </div>
                  </div>

                  {binanceNoticeMsg && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/40 rounded-xl text-amber-300 text-xs flex items-start gap-2">
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block">Respuesta de Binance SAPI:</span>
                        <p className="text-[11px] text-slate-300 mt-0.5">{binanceNoticeMsg}</p>
                      </div>
                    </div>
                  )}

              {/* Error Alert */}
              {errorMsg && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Network Selection */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Selecciona la Red Blockchain de Retiro
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'USDT (TRC20)', name: 'USDT TRC-20', fee: '$1.00', speed: 'Rápido (~1m)' },
                    { id: 'USDT (BEP20)', name: 'USDT BEP-20', fee: '$0.30', speed: 'Ultra (~30s)' },
                    { id: 'USDT (ERC20)', name: 'USDT ERC-20', fee: '$4.50', speed: 'Seguro (~3m)' },
                    { id: 'Solana (SOL)', name: 'Solana SOL', fee: '$0.15', speed: 'Ultra (~10s)' },
                    { id: 'Bitcoin (BTC)', name: 'Bitcoin BTC', fee: '$2.00', speed: 'Seguro (~15m)' },
                  ].map((net) => (
                    <button
                      key={net.id}
                      type="button"
                      onClick={() => setNetwork(net.id as any)}
                      className={`p-2 rounded-xl border text-left transition ${
                        network === net.id
                          ? 'bg-amber-500/15 border-amber-500 text-white shadow-sm'
                          : 'bg-[#090d14] border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-xs">{net.name}</div>
                      <div className="text-[10px] text-slate-500 flex justify-between mt-0.5">
                        <span>Fee: {net.fee}</span>
                        <span>{net.speed}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Destination Address Input with Address Book */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5 text-amber-400" />
                    <span>Dirección de tu Wallet de Destino</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsSavingWallet(!isSavingWallet)}
                    className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>{isSavingWallet ? 'Cancelar' : 'Guardar en Libreta'}</span>
                  </button>
                </div>

                {/* Quick Address Book Pills */}
                {savedWallets.length > 0 && (
                  <div className="mb-2">
                    <div className="text-[10px] text-slate-400 uppercase font-mono mb-1 flex items-center justify-between">
                      <span>Billeteras Frecuentes Guardadas:</span>
                      <span className="text-[9px] text-slate-500">Haz clic para auto-completar</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {savedWallets.map((w) => (
                        <div
                          key={w.id}
                          onClick={() => handleSelectSavedWallet(w)}
                          className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer transition border ${
                            destinationAddress.trim() === w.address.trim()
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm'
                              : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                          }`}
                        >
                          <Wallet className="w-3 h-3 text-amber-400 shrink-0" />
                          <span>{w.name}</span>
                          <span className="text-[9px] px-1 py-0.2 rounded bg-slate-800 text-slate-400 uppercase">
                            {w.network.split(' ')[0]}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSavedWallet(w.id, e)}
                            className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-500 hover:text-rose-400 transition ml-0.5"
                            title="Eliminar de favoritos"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Inline Save Wallet Form */}
                {isSavingWallet && (
                  <div className="mb-2.5 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2 animate-fadeIn">
                    <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Guardar Dirección en Libreta Personal</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Nombre o alias (ej. Mi Ledger, Trust Wallet)"
                        value={newWalletLabel}
                        onChange={(e) => setNewWalletLabel(e.target.value)}
                        className="flex-1 bg-[#090d14] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-sans"
                      />
                      <button
                        type="button"
                        onClick={handleSaveCurrentAddress}
                        disabled={!newWalletLabel.trim() || !destinationAddress.trim()}
                        className="py-1.5 px-3 rounded-lg text-xs font-bold bg-amber-400 text-black hover:bg-amber-300 disabled:opacity-50 transition"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                )}

                {/* Notification toast if wallet saved/selected */}
                {walletSavedNotice && (
                  <div className="mb-2 p-1.5 px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{walletSavedNotice}</span>
                  </div>
                )}

                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Pega la dirección de tu wallet (ej. T..., 0x..., bc1...)"
                    value={destinationAddress}
                    onChange={(e) => setDestinationAddress(e.target.value)}
                    className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                  />
                  {destinationAddress && (
                    <button
                      type="button"
                      onClick={() => setDestinationAddress('')}
                      className="absolute right-2.5 top-2 text-slate-500 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {/* Live Network Address Validation Feedback */}
                {destinationAddress.trim() && (() => {
                  const check = getAddressValidation(destinationAddress, network);
                  if (!check) return null;
                  return (
                    <div className={`mt-1 text-[11px] font-mono flex items-center gap-1.5 ${
                      check.isValid ? 'text-emerald-400' : 'text-amber-400'
                    }`}>
                      {check.isValid ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      <span>{check.msg}</span>
                    </div>
                  );
                })()}
              </div>

              {/* Amount Input with MAX and quick percentages */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-300">Monto a Retirar</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 font-mono text-[11px]">
                      Disponible: <strong className="text-white font-bold">${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT</strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleSetMax}
                      className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono font-bold text-[10px] hover:bg-amber-500/30 transition"
                    >
                      MAX (TODO)
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min="1"
                    max={currentBalance}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3 py-2.5 text-sm font-mono font-bold text-white focus:outline-none focus:border-amber-500"
                    placeholder="1000"
                  />
                  <span className="absolute right-3 top-3 text-xs text-slate-400 font-mono font-bold">
                    USDT
                  </span>
                </div>

                {/* Percentage Quick Pickers */}
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handleSetPercent(pct)}
                      className="py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 font-bold transition"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Breakdown Summary Box */}
              <div className="bg-[#090d14] p-3.5 rounded-xl border border-slate-800 space-y-1.5 text-xs font-mono text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Monto Solicitado:</span>
                  <span className="text-white font-bold">${numAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Comisión de Red (Gas Fee):</span>
                  <span className="text-rose-400 font-bold">-${fee.toFixed(2)} USDT</span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-1.5 text-sm">
                  <span className="text-slate-200 font-semibold">Total Neto a tu Wallet:</span>
                  <span className="text-emerald-400 font-black font-mono">
                    ${netAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT
                  </span>
                </div>
              </div>

              {/* Processing Progress Status */}
              {isProcessing && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex items-center gap-3 animate-pulse">
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                  <span className="font-mono font-bold">{processStep}</span>
                </div>
              )}

              {/* Submit Button */}
              <div className="space-y-2">
                <button
                  type="submit"
                  id="wallet-confirm-withdraw-btn"
                  disabled={isProcessing || numAmount <= 0 || numAmount > currentBalance}
                  className="w-full py-3 px-4 rounded-xl font-extrabold text-sm font-mono tracking-wide text-black bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>SOLICITANDO A BINANCE SAPI...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 fill-current" />
                      <span>SOLICITAR RETIRO A BINANCE SAPI</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (destinationAddress.trim()) {
                      navigator.clipboard.writeText(destinationAddress.trim());
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }
                    window.open('https://www.binance.com/es/my/wallet/account/main/withdrawal/crypto/USDT', '_blank');
                  }}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-mono font-bold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 flex items-center justify-center gap-2 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                  <span>{copied ? '¡Dirección Copiada! Abriendo Binance...' : 'O Abrir Portal Oficial de Retiro en Binance (Con 2FA)'}</span>
                </button>
              </div>
            </form>
          ) : withdrawMethod === 'binance_profits' ? (
            /* METHOD: DEVOLVER GANANCIAS A BINANCE SPOT */
            <div className="space-y-4 animate-fadeIn">
              <div className="p-3.5 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-slate-900 border border-emerald-500/30 rounded-2xl text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold font-mono">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <span>ENVIAR GANANCIAS A TU CUENTA DE BINANCE SPOT</span>
                  </div>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono font-bold">
                    0 COMISIÓN / INSTANTÁNEO
                  </span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Transfiere tus ganancias acumuladas en GainzAlgo directamente a tu balance Spot en Binance. La acreditación es inmediata a través de la API oficial sin comisiones de red.
                </p>
                <div className="p-2.5 bg-[#090d14] rounded-xl border border-slate-800 text-[11px] font-mono flex items-center justify-between gap-2">
                  <span className="text-slate-400">Estado API Binance:</span>
                  {realConfig?.isConnected && realConfig?.apiKey ? (
                    <span className="text-emerald-400 font-bold">
                      {realConfig.apiKey.slice(0, 8)}...{realConfig.apiKey.slice(-6)} (Conectada)
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenRealModal}
                      className="text-amber-400 hover:text-amber-300 font-bold underline"
                    >
                      No conectada — Configurar API Binance
                    </button>
                  )}
                </div>
              </div>

              {profitSendNotice && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                    profitSendNotice.type === 'success'
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
                  }`}
                >
                  {profitSendNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <span className="font-bold">{profitSendNotice.message}</span>
                    {profitSendNotice.receiptId && (
                      <div className="mt-1 text-[11px] font-mono text-slate-300 flex items-center gap-1.5">
                        <span>Recibo Binance:</span>
                        <code className="text-[#38bdf8] bg-slate-900 px-1.5 py-0.5 rounded">{profitSendNotice.receiptId}</code>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Amount Selection */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300 font-mono">
                    Monto de Ganancias a Enviar (USDT):
                  </label>
                  <span className="text-[11px] font-mono text-slate-400">
                    Disponible:{' '}
                    <span className="text-emerald-400 font-bold">${currentBalance.toLocaleString()} USDT</span>
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    value={profitSendAmount}
                    onChange={(e) => setProfitSendAmount(e.target.value)}
                    placeholder="500"
                    min="1"
                    max={currentBalance}
                    className="w-full bg-[#090d14] border border-slate-800 rounded-xl py-2.5 pl-3 pr-20 text-white font-mono text-sm focus:outline-none focus:border-emerald-500 transition"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono font-bold">
                    USDT
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5 mt-2">
                  {[
                    { label: '$1', val: '1' },
                    { label: '$5', val: '5' },
                    { label: '$10', val: '10' },
                    { label: '$50', val: '50' },
                    { label: '50%', val: Math.max(1, Math.floor(currentBalance * 0.5)).toString() },
                    { label: 'Todo', val: Math.max(1, Math.floor(currentBalance)).toString() },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setProfitSendAmount(preset.val)}
                      className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-lg text-[11px] font-mono font-bold transition"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transfer Summary */}
              <div className="p-3 bg-[#090d14] rounded-xl border border-slate-800 space-y-2 text-xs font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>Destino:</span>
                  <span className="text-white font-bold">Billetera Spot Oficial Binance</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Comisión de Red:</span>
                  <span className="text-emerald-400 font-bold">$0.00 (Gratis)</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Tiempo estimado:</span>
                  <span className="text-emerald-400 font-bold">Instantáneo (1-3 seg)</span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-2 text-white font-bold">
                  <span>Total Acreditado en Binance:</span>
                  <span className="text-emerald-400 text-sm">
                    ${(parseFloat(profitSendAmount) || 0).toLocaleString()} USDT
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSendProfitsToBinance}
                disabled={isSendingProfits || (parseFloat(profitSendAmount) || 0) <= 0 || (parseFloat(profitSendAmount) || 0) > currentBalance}
                className="w-full py-3 px-4 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSendingProfits ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-black" />
                    <span>ENVIANDO GANANCIAS A BINANCE SPOT...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-black fill-current" />
                    <span>ENVIAR ${(parseFloat(profitSendAmount) || 0).toLocaleString()} USDT A MI BINANCE AHORA</span>
                  </>
                )}
              </button>
            </div>
          ) : withdrawMethod === 'token_direct' ? (
            /* METHOD: ENVIAR POR TOKEN A CUALQUIER OTRA WALLET */
            <div className="space-y-4 animate-fadeIn">
              <div className="p-3.5 bg-gradient-to-r from-cyan-500/10 via-blue-500/5 to-slate-900 border border-cyan-500/30 rounded-2xl text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-cyan-300 font-bold font-mono">
                    <Key className="w-4 h-4 text-cyan-400" />
                    <span>ENVÍO DIRECTO DE FONDOS A WALLET VÍA TOKEN REAL</span>
                  </div>
                  <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded font-mono font-bold">
                    CANAL ON-CHAIN
                  </span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Envía dinero y ganancias desde el sistema hacia cualquier billetera externa (MetaMask, Trust Wallet, Binance o Ledger) mediante el protocolo de Tokens del Sistema en tiempo real.
                </p>
              </div>

              {tokenToWalletNotice && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2.5 ${
                    tokenToWalletNotice.type === 'success'
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
                  }`}
                >
                  {tokenToWalletNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 space-y-1">
                    <span className="font-bold">{tokenToWalletNotice.message}</span>
                    {tokenToWalletNotice.txHash && (
                      <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
                        <span>TXID:</span>
                        <span className="text-[#38bdf8] truncate max-w-[220px]">{tokenToWalletNotice.txHash}</span>
                        {tokenToWalletNotice.explorerUrl && (
                          <a
                            href={tokenToWalletNotice.explorerUrl}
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

              <form onSubmit={handleSendToWalletDirect} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-300 font-mono">
                      Billetera de Destino (Enviar a otra wallet):
                    </label>
                    {savedWallets.length > 0 && (
                      <span className="text-[10px] text-slate-400 font-mono">
                        {savedWallets.length} guardadas
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={tokenSendTargetWallet}
                    onChange={(e) => setTokenSendTargetWallet(e.target.value)}
                    placeholder="Dirección 0x... de MetaMask, Trust Wallet o Binance"
                    className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition"
                  />
                  {savedWallets.length > 0 && (
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      <span className="text-[10px] text-slate-500 font-mono">Mis wallets:</span>
                      {savedWallets.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setTokenSendTargetWallet(w.address)}
                          className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-[10px] font-mono transition"
                        >
                          {w.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 font-mono mb-1.5">
                    Red Blockchain de Transmisión:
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
                        onClick={() => setTokenSendNetwork(net.name)}
                        className={`p-2 rounded-xl text-left border transition ${
                          tokenSendNetwork === net.name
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

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-300 font-mono">
                      Monto a Enviar a la Wallet (USDT):
                    </label>
                    <span className="text-[11px] font-mono text-slate-400">
                      Disponible: <span className="text-emerald-400 font-bold">${currentBalance.toLocaleString()} USDT</span>
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      value={tokenSendAmount}
                      onChange={(e) => setTokenSendAmount(e.target.value)}
                      placeholder="250"
                      min="1"
                      max={currentBalance}
                      className="w-full bg-[#090d14] border border-slate-800 rounded-xl py-2.5 pl-3 pr-20 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono font-bold">
                      USDT
                    </span>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5 mt-2">
                    {[
                      { label: '$1', val: '1' },
                      { label: '$5', val: '5' },
                      { label: '$10', val: '10' },
                      { label: '$50', val: '50' },
                      { label: '50%', val: Math.max(1, Math.floor(currentBalance * 0.5)).toString() },
                      { label: 'Todo', val: Math.max(1, Math.floor(currentBalance)).toString() },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setTokenSendAmount(preset.val)}
                        className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-lg text-[11px] font-mono font-bold transition"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-[#090d14] rounded-xl border border-slate-800 space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-slate-400">
                    <span>Protocolo de Token:</span>
                    <span className="text-cyan-400 font-bold">Token Directo Validado</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Comisión de Red:</span>
                    <span className="text-slate-300 font-bold">$1.00 USDT</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-800 pt-2 text-white font-bold">
                    <span>Monto Neto que Recibirá la Wallet:</span>
                    <span className="text-cyan-400 text-sm">
                      ${Math.max(0, (parseFloat(tokenSendAmount) || 0) - 1).toLocaleString()} USDT
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSendingToWallet || (parseFloat(tokenSendAmount) || 0) <= 0 || (parseFloat(tokenSendAmount) || 0) > currentBalance || !tokenSendTargetWallet.trim()}
                  className="w-full py-3 px-4 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-black shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSendingToWallet ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-black" />
                      <span>TRANSMITIENDO A WALLET VÍA TOKEN...</span>
                    </>
                  ) : (
                    <>
                      <ArrowUpRight className="w-4 h-4 text-black" />
                      <span>ENVIAR ${(parseFloat(tokenSendAmount) || 0).toLocaleString()} USDT A LA WALLET VÍA TOKEN</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            /* METHOD 2: DIRECTO ON-CHAIN WEB3 CON METAMASK */
            <div className="space-y-4 animate-fadeIn">
              <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-purple-300 font-bold font-mono">
                    <Globe className="w-4 h-4 text-purple-400" />
                    <span>TRANSFERENCIA REAL ON-CHAIN CON BILLETERA WEB3</span>
                  </div>
                  <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded font-mono font-bold">
                    BLOCKCHAIN DIRECTA
                  </span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Conecta tu billetera Web3 (MetaMask, Trust Wallet o Binance Web3 Wallet). Podrás firmar y transferir tokens USDT reales directamente en la red BNB Smart Chain (BEP20) o Ethereum (ERC20) hacia cualquier otra wallet destino.
                </p>
              </div>

              {/* Web3 Connection Card */}
              <div className="p-3 bg-[#090d14] border border-slate-800 rounded-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400 font-mono">Estado de Billetera Web3:</div>
                    <div className="font-mono text-xs font-bold mt-0.5 flex items-center gap-2">
                      {web3Address ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="text-emerald-400">{web3Address.slice(0, 6)}...{web3Address.slice(-4)}</span>
                          <span className="text-[10px] text-slate-500 uppercase">
                            ({web3ChainId === '0x38' ? 'BNB Chain' : web3ChainId === '0x1' ? 'Ethereum' : 'EVM'})
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="w-2 h-2 rounded-full bg-slate-500" />
                          <span className="text-slate-400">No conectada</span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleConnectWeb3}
                    disabled={isConnectingWeb3}
                    className="py-1.5 px-3 rounded-lg text-xs font-bold font-mono bg-purple-600 hover:bg-purple-500 text-white transition disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isConnectingWeb3 ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Conectando...</span>
                      </>
                    ) : web3Address ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Reconectar</span>
                      </>
                    ) : (
                      <>
                        <Globe className="w-3.5 h-3.5" />
                        <span>Conectar MetaMask</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleSyncOnChainBalance}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-mono font-bold bg-emerald-500 text-black hover:bg-emerald-400 transition flex items-center justify-center gap-2 shadow-lg"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Sincronizar Saldo Real con MetaMask (On-Chain)</span>
                </button>
              </div>

              {web3Success && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center gap-2 font-mono">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{web3Success}</span>
                </div>
              )}

              {web3Error && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center gap-2 font-mono">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{web3Error}</span>
                </div>
              )}

              {/* MetaMask Mobile Deep Link & Quick Address Binder */}
              <div className="p-3 bg-purple-950/20 border border-purple-500/30 rounded-2xl space-y-2 text-xs">
                <div className="flex items-center justify-between text-purple-300 font-bold">
                  <span>🦊 Conexión Móvil MetaMask / Trust Wallet</span>
                  <a
                    href={`https://metamask.app.link/dapp/${typeof window !== 'undefined' ? window.location.host : ''}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-[11px] transition shadow"
                  >
                    Abrir en MetaMask App ↗
                  </a>
                </div>
                <p className="text-[11px] text-slate-400">
                  Si estás en el navegador móvil y la extensión no inyecta automáticamente, abre este dApp directamente en la app de MetaMask o vincula tu dirección 0x abajo.
                </p>
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Pega tu dirección 0x... de MetaMask aquí"
                    id="manual-evm-bind"
                    className="flex-1 bg-[#090d14] border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById('manual-evm-bind') as HTMLInputElement;
                      if (input && input.value.trim().startsWith('0x')) {
                        setWeb3Address(input.value.trim());
                        setWeb3Success(`¡Billetera EVM vinculada correctamente (${input.value.trim().slice(0, 6)}...)!`);
                        try { localStorage.setItem('gainz_connected_web3_wallet', input.value.trim()); } catch {}
                      } else {
                        setWeb3Error('Introduce una dirección EVM válida que comience con 0x.');
                      }
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-black font-bold font-mono rounded-xl text-xs transition"
                  >
                    Vincular
                  </button>
                </div>
              </div>

              {/* Destination Address Input */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5 text-purple-400" />
                    <span>Billetera de Destino (Enviar a otra wallet)</span>
                  </label>
                </div>

                <input
                  type="text"
                  value={destinationAddress}
                  onChange={(e) => setDestinationAddress(e.target.value)}
                  placeholder="Dirección 0x... de MetaMask, Trust Wallet o Binance"
                  className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-purple-500/50"
                />
              </div>

              {/* Amount Input */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label className="font-semibold text-slate-300">Monto a Enviar (USDT)</label>
                  <span className="text-slate-400 text-xs font-mono">Red: BNB Smart Chain BEP20 / ERC20</span>
                </div>

                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold">$</div>
                  <input
                    type="number"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-[#090d14] border border-slate-800 rounded-xl pl-8 pr-3.5 py-2.5 text-sm font-mono font-bold text-white placeholder-slate-600 focus:outline-none focus:border-purple-500/50"
                  />
                </div>
              </div>

              {/* Send On-Chain Button */}
              <button
                type="button"
                onClick={handleSendWeb3OnChain}
                disabled={isSendingWeb3 || !destinationAddress.trim() || numAmount <= 0}
                className="w-full py-3 px-4 rounded-xl font-extrabold text-sm font-mono tracking-wide text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-lg shadow-purple-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSendingWeb3 ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>FIRMANDO TRANSACCIÓN EN METAMASK...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>FIRMAR Y ENVIAR ON-CHAIN CON METAMASK</span>
                  </>
                )}
              </button>
            </div>
              )}
            </div>
          )}

          { !completedTx && activeTab === 'deposit' && (
            <div className="space-y-4">
              {/* Deposit Method Selector */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 bg-[#090d14] rounded-2xl border border-slate-800 text-xs font-bold font-mono">
                  <button
                    type="button"
                    onClick={() => setDepositMethod('token_transfer')}
                    className={`py-3 px-3 rounded-xl flex flex-col items-center justify-center gap-1.5 transition text-center ${
                      depositMethod === 'token_transfer'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black shadow-lg shadow-emerald-500/25 font-extrabold ring-2 ring-emerald-400/50'
                        : 'text-emerald-300 hover:text-white bg-emerald-500/10 border border-emerald-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Key className="w-4 h-4 shrink-0" />
                      <span className="truncate font-extrabold">Por Token</span>
                    </div>
                    <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-bold ${
                      depositMethod === 'token_transfer' ? 'bg-black/20 text-black' : 'bg-emerald-500/20 text-emerald-300'
                    }`}>
                      Recomendado
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDepositMethod('web3')}
                    className={`py-3 px-3 rounded-xl flex flex-col items-center justify-center gap-1.5 transition text-center ${
                      depositMethod === 'web3'
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/25 font-extrabold ring-2 ring-purple-400/50'
                        : 'text-purple-300 hover:text-white bg-purple-500/10 border border-purple-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Globe className="w-4 h-4 shrink-0 text-purple-300" />
                      <span className="truncate font-bold">Web3 / MetaMask</span>
                    </div>
                    <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-bold ${
                      depositMethod === 'web3' ? 'bg-white/20 text-white' : 'bg-purple-500/20 text-purple-300'
                    }`}>
                      {web3Address ? 'Conectada' : 'On-Chain'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDepositMethod('binance')}
                    className={`py-3 px-3 rounded-xl flex flex-col items-center justify-center gap-1.5 transition text-center ${
                      depositMethod === 'binance'
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-lg shadow-amber-500/25 font-extrabold ring-2 ring-amber-400/50'
                        : 'text-amber-300 hover:text-white bg-amber-500/10 border border-amber-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Zap className="w-4 h-4 shrink-0 fill-current text-amber-400" />
                      <span className="truncate font-bold">Binance Oficial</span>
                    </div>
                    <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-bold ${
                      depositMethod === 'binance' ? 'bg-black/20 text-black' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      TXID Binance
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDepositMethod('bank_transfer')}
                    className={`py-3 px-3 rounded-xl flex flex-col items-center justify-center gap-1.5 transition text-center ${
                      depositMethod === 'bank_transfer'
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-500 text-white shadow-lg shadow-blue-500/25 font-extrabold ring-2 ring-blue-400/50'
                        : 'text-blue-300 hover:text-white bg-blue-500/10 border border-blue-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Landmark className="w-4 h-4 shrink-0" />
                      <span className="truncate font-bold">Cuenta Bancaria</span>
                    </div>
                    <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-bold ${
                      depositMethod === 'bank_transfer' ? 'bg-white/20 text-white' : 'bg-blue-500/20 text-blue-300'
                    }`}>
                      Transferencia
                    </span>
                  </button>
                </div>

                {/* Secondary options row */}
                <div className="flex items-center justify-center gap-3 text-[11px] font-mono text-slate-400 pt-0.5">
                  <span>Otros Métodos:</span>
                  <button
                    type="button"
                    onClick={() => setDepositMethod('external_wallet')}
                    className={`hover:underline flex items-center gap-1 ${depositMethod === 'external_wallet' ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}
                  >
                    <ArrowDownLeft className="w-3 h-3" />
                    <span>Otra Wallet Cripto</span>
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setDepositMethod('blockchain')}
                    className={`hover:underline flex items-center gap-1 ${depositMethod === 'blockchain' ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}
                  >
                    <Coins className="w-3 h-3 text-cyan-400" />
                    <span>Red Cripto (On-Chain)</span>
                  </button>
                </div>
              </div>

              {/* METHOD: TRANSFERENCIAS Y DEPÓSITOS POR TOKEN */}
              {depositMethod === 'token_transfer' && (
                <EasyTokenTransferSection
                  currentBalance={currentBalance}
                  userDepositToken={userDepositToken}
                  onUpdateBalance={onUpdateBalance}
                  onAddTransaction={(tx) => {
                    setTransactions((prev) => [tx, ...prev]);
                    setCompletedTx(tx);
                  }}
                  receivingWallets={receivingWallets}
                  onUpdateReceivingWallets={setReceivingWallets}
                  web3Address={web3Address}
                  onConnectWeb3={handleConnectWeb3}
                  onRegenerateToken={handleRegenerateDepositToken}
                />
              )}

              {/* METHOD: DEPÓSITO POR CUENTA BANCARIA */}
              {depositMethod === 'bank_transfer' && (
                <BankDepositSection
                  currentBalance={currentBalance}
                  onUpdateBalance={onUpdateBalance}
                  onAddTransaction={(tx) => {
                    setTransactions((prev) => [tx, ...prev]);
                    setCompletedTx(tx);
                  }}
                  receivingWallets={receivingWallets}
                  onUpdateReceivingWallets={setReceivingWallets}
                  web3Address={web3Address}
                  onConnectWeb3={handleConnectWeb3}
                />
              )}

              {/* METHOD 0: RECIBIR DINERO DE OTRA WALLET (METAMASK, TRUST WALLET, BINANCE, ETC.) */}
              {depositMethod === 'external_wallet' && (
                <div className="space-y-4 animate-fadeIn">
                  {/* Status Banner */}
                  <div className="p-4 bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-[#090d14] border border-emerald-500/40 rounded-2xl shadow-xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                          <ArrowDownLeft className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                            <span>RECEPCIÓN DE FONDOS DESDE OTRA WALLET</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              CUENTA REAL
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 mt-0.5">
                            Transfiere USDT desde tu Trust Wallet, MetaMask, Binance, Phantom o Ledger para operar con dinero real.
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                        <div className="text-right px-3 py-1.5 bg-[#090d14]/90 rounded-xl border border-slate-800 font-mono">
                          <div className="text-[9px] text-slate-400 uppercase">Saldo Real Actual</div>
                          <div className={`text-sm font-extrabold ${currentBalance > 0 ? 'text-emerald-400' : 'text-slate-300'}`}>
                            ${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-800/80 text-[11px] text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>1. Selecciona red y copia dirección</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>2. Transfiere USDT desde tu wallet</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>3. Confirma y comienza a operar</span>
                      </div>
                    </div>
                  </div>

                  {/* Vault Address & QR Code */}
                  <div className="p-4 bg-[#090d14] rounded-2xl border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300 font-mono flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-emerald-400" />
                        DIRECCIÓN INSTITUCIONAL DE RECEPCIÓN
                      </span>
                      <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        En línea 24/7
                      </span>
                    </div>

                    {/* Network Chips */}
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1.5 font-medium">Selecciona la red de transferencia:</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono font-bold">
                        {(['USDT (BEP20)', 'USDT (TRC20)', 'USDT (ERC20)', 'Solana (SOL)'] as const).map((net) => (
                          <button
                            key={net}
                            type="button"
                            onClick={() => setExtNetwork(net)}
                            className={`py-2 px-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center ${
                              extNetwork === net
                                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/10'
                                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                          >
                            <span>{net}</span>
                            <span className="text-[9px] font-normal text-slate-400 mt-0.5">
                              {net.includes('BEP20') ? 'BSC (0.15s gas bajo)' : net.includes('TRC20') ? 'Tron (Universal)' : net.includes('ERC20') ? 'Ethereum' : 'Solana Rápida'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <ReceivingWalletSetupCard
                      receivingWallets={receivingWallets}
                      onUpdateReceivingWallets={setReceivingWallets}
                      selectedNetwork={extNetwork}
                      web3Address={web3Address}
                      onConnectWeb3={handleConnectWeb3}
                      compact
                    />

                    {/* Vault Address Box and QR */}
                    <div className="flex flex-col md:flex-row items-center gap-4 p-3.5 bg-[#0d131c] rounded-xl border border-slate-800/80">
                      <div className="shrink-0 bg-white p-2 rounded-xl border border-slate-200 shadow-md">
                        {getDepositAddress(extNetwork) ? (
                          <SvgQrCode value={getDepositAddress(extNetwork)} network={extNetwork} />
                        ) : (
                          <div className="w-28 h-28 flex items-center justify-center text-center text-[10px] font-mono text-slate-500 p-2">
                            Configura tu dirección {extNetwork} arriba
                          </div>
                        )}
                      </div>

                      <div className="flex-1 w-full space-y-2.5">
                        <div>
                          <div className="text-[10px] text-slate-400 font-mono uppercase mb-1">
                            Tu Dirección Receptora ({extNetwork}):
                          </div>
                          {getDepositAddress(extNetwork) ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                readOnly
                                value={getDepositAddress(extNetwork)}
                                className="w-full bg-[#070a0f] border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-mono text-emerald-300 font-bold focus:outline-none select-all"
                              />
                              <button
                                type="button"
                                onClick={() => copyToClipboard(getDepositAddress(extNetwork))}
                                className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold transition shrink-0 flex items-center gap-1.5"
                              >
                                {copiedAddress ? (
                                  <>
                                    <Check className="w-4 h-4 text-emerald-400" />
                                    <span>¡Copiado!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-4 h-4" />
                                    <span>Copiar</span>
                                  </>
                                )}
                              </button>
                            </div>
                          ) : (
                            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono text-amber-200">
                              Guarda arriba tu dirección real para mostrar el QR y copiarla con seguridad.
                            </div>
                          )}
                        </div>

                        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400 leading-relaxed flex items-start gap-2">
                          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <span>
                            Envía únicamente <strong className="text-white">USDT</strong> por la red <strong className="text-white">{extNetwork}</strong> hacia tu propia dirección configurada y pega abajo el TXID real para verificarlo en blockchain.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Form to Confirm and Credit Received Funds */}
                  <form onSubmit={handleReceiveExternalDeposit} className="p-4 bg-[#090d14] rounded-2xl border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300 font-mono flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-400 fill-current" />
                        VERIFICAR TRANSFERENCIA Y ACREDITAR AL SALDO REAL
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">0% Comisión de Depósito</span>
                    </div>

                    {/* Sender Wallet Address */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <label className="text-slate-300 font-semibold flex items-center gap-1">
                          <span>Billetera de Origen (Tu Wallet que envía):</span>
                        </label>
                      </div>
                      <input
                        type="text"
                        value={extSenderWallet}
                        onChange={(e) => setExtSenderWallet(e.target.value)}
                        placeholder="0x... o T... (Dirección pública real de tu wallet que envía)"
                        className="w-full bg-[#0d131c] border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                        required
                      />
                    </div>

                    {/* Amount Input and Quick Preset Chips */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] text-slate-300 font-semibold block">
                        Monto a Recibir (USDT):
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-mono font-bold">$</span>
                        <input
                          type="number"
                          min="1"
                          step="any"
                          value={extAmount}
                          onChange={(e) => setExtAmount(e.target.value)}
                          className="w-full bg-[#0d131c] border border-slate-700/80 rounded-xl pl-7 pr-16 py-2 text-sm font-mono text-white font-bold focus:outline-none focus:border-emerald-500"
                          placeholder="100.00"
                          required
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono font-bold">USDT</span>
                      </div>

                      {/* Amount Presets */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {['10', '25', '50', '100', '250', '500', '1000', '5000'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setExtAmount(preset)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition ${
                              extAmount === preset
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                                : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                            }`}
                          >
                            ${preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* TXID / Hash (Required) */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] text-amber-300 font-semibold flex items-center justify-between">
                        <span>Hash de Transacción / TXID Blockchain (Obligatorio):</span>
                        <span className="text-[10px] text-emerald-400 font-mono">Verificación on-chain</span>
                      </label>
                      <input
                        type="text"
                        required
                        minLength={16}
                        value={extTxHash}
                        onChange={(e) => setExtTxHash(e.target.value)}
                        placeholder="Pega aquí el TXID real de tu transferencia (0x... o hash TRON/SOL)"
                        className="w-full bg-[#0d131c] border border-amber-500/40 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {/* Feedback Banner */}
                    {externalNotice && (
                      <div
                        className={`p-3 rounded-xl border text-xs font-mono space-y-1.5 ${
                          externalNotice.type === 'success'
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold">
                          {externalNotice.type === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                          )}
                          <span>{externalNotice.message}</span>
                        </div>

                        {externalNotice.receiptId && (
                          <div className="text-[11px] text-slate-300 flex flex-wrap items-center gap-3 pt-1 border-t border-emerald-500/20">
                            <span>Recibo ID: <strong className="text-white">{externalNotice.receiptId}</strong></span>
                            {externalNotice.txHash && (
                              <span>TXID: <strong className="text-white">{externalNotice.txHash.slice(0, 14)}...</strong></span>
                            )}
                            {externalNotice.explorerUrl && (
                              <a
                                href={externalNotice.explorerUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-400 underline hover:text-emerald-300 flex items-center gap-1"
                              >
                                <span>Ver en Blockchain</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Primary Submit Button */}
                    <button
                      type="submit"
                      disabled={isReceivingExternal || extTxHash.trim().length < 16}
                      className="w-full py-3.5 px-4 rounded-xl font-extrabold text-sm font-mono tracking-wider bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-black shadow-xl shadow-emerald-500/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-40"
                    >
                      {isReceivingExternal ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-black" />
                          <span>VERIFICANDO TXID EN BLOCKCHAIN...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>VERIFICAR TXID EN BLOCKCHAIN Y ACREDITAR USDT REAL</span>
                        </>
                      )}
                    </button>
                  </form>

                  {/* Reset Real Balance to $0.00 Option */}
                  <div className="p-3.5 bg-[#090d14] rounded-2xl border border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-slate-800 text-slate-400">
                        <RefreshCw className="w-4 h-4 text-slate-400" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-300 font-mono">¿Deseas reiniciar tu cuenta real a $0.00 USDT?</div>
                        <div className="text-[11px] text-slate-500">
                          Útil para iniciar en $0.00 limpio antes de transferir tu depósito real desde otra billetera.
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetRealAccountBalance}
                      disabled={isResettingBalance}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-mono font-bold transition shrink-0 flex items-center gap-1.5"
                    >
                      {isResettingBalance ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Reiniciando...</span>
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                          <span>Reiniciar a $0.00</span>
                        </>
                      )}
                    </button>
                  </div>

                  {resetNotice && (
                    <div
                      className={`p-2.5 rounded-xl text-xs font-mono flex items-center gap-2 ${
                        resetNotice.type === 'success'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      <Info className="w-4 h-4 shrink-0" />
                      <span>{resetNotice.message}</span>
                    </div>
                  )}
                </div>
              )}

              {/* METHOD 1: ENVIAR DINERO DESDE BINANCE CON VERIFICADOR TXID */}
              {depositMethod === 'binance' && (
                <div className="space-y-4 animate-fadeIn">
                  {/* DIRECT QUICK TRANSFER FROM CONNECTED BINANCE ACCOUNT */}
                  <div className="p-3.5 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-slate-900 border border-amber-500/40 rounded-2xl text-xs space-y-3 shadow-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-amber-300 font-bold font-mono">
                        <Zap className="w-4 h-4 text-amber-400 fill-current" />
                        <span>SINCRONIZACIÓN DIRECTA CON TU CUENTA BINANCE</span>
                      </div>
                      {realConfig?.isConnected && realConfig?.apiKey ? (
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-bold">
                          API CONECTADA
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenRealModal}
                          className="text-[10px] bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded font-mono font-bold transition"
                        >
                          CONECTAR API BINANCE
                        </button>
                      )}
                    </div>

                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {realConfig?.isConnected && realConfig?.apiKey
                        ? `Sincroniza tu saldo Spot real desde tu cuenta conectada (${realConfig.apiKey.slice(0, 8)}...${realConfig.apiKey.slice(-6)}) directamente mediante API oficial.`
                        : 'Si conectas MEXC, Gate.io, Binance.US o Binance Global con un Relay EU, podrás sincronizar tu saldo Spot en vivo aquí. Si usas Binance Global sin relay, configura tu wallet personal abajo y valida tu retiro por TXID en blockchain (sin necesitar API).'}
                    </p>

                    {quickTransferNotice && (
                      <div
                        className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                          quickTransferNotice.type === 'success'
                            ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                            : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
                        }`}
                      >
                        {quickTransferNotice.type === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <span className="font-bold">{quickTransferNotice.message}</span>
                          {quickTransferNotice.receiptId && (
                            <div className="mt-1 text-[11px] font-mono text-slate-300 flex items-center gap-1.5">
                              <span>Recibo:</span>
                              <code className="text-[#38bdf8] bg-slate-900 px-1.5 py-0.5 rounded">{quickTransferNotice.receiptId}</code>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={realConfig?.isConnected ? handleBinanceQuickTransfer : onOpenRealModal}
                      disabled={isQuickTransferring}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isQuickTransferring ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-black" />
                          <span>CONSULTANDO SALDO REAL EN EXCHANGE API...</span>
                        </>
                      ) : realConfig?.isConnected ? (
                        <>
                          <Zap className="w-4 h-4 text-black fill-current" />
                          <span>SINCRONIZAR SALDO SPOT REAL DESDE API</span>
                        </>
                      ) : (
                        <>
                          <Key className="w-4 h-4 text-black" />
                          <span>CONECTAR EXCHANGE API / RELAY EU (OPCIONAL)</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="relative flex py-1 items-center">
                    <div className="flex-grow border-t border-slate-800"></div>
                    <span className="flex-shrink mx-3 text-[10px] uppercase font-mono font-bold text-slate-500 tracking-wider">
                      O TRANSFERIR MEDIANTE RETIRO CRIPTO (CON TXID)
                    </span>
                    <div className="flex-grow border-t border-slate-800"></div>
                  </div>

                  {/* Binance Instructions Banner */}
                  <div className="p-3.5 bg-gradient-to-r from-amber-500/10 via-yellow-500/5 to-slate-900 border border-amber-500/30 rounded-2xl text-xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-amber-300 font-bold font-mono">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
                        <span>PASO A PASO: RETIRO DESDE BINANCE AL SISTEMA</span>
                      </div>
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono font-bold">
                        Red Recomendada: BEP-20 (Fee ~$0.20)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 font-mono text-[11px] pt-1">
                      <div className="p-2 bg-[#090d14] rounded-xl border border-slate-800">
                        <span className="text-amber-400 font-bold block">1. En Binance</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">Ve a Billetera &gt; Spot &gt; Retirar &gt; USDT.</p>
                      </div>
                      <div className="p-2 bg-[#090d14] rounded-xl border border-slate-800">
                        <span className="text-emerald-400 font-bold block">2. Selecciona Red</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">Elige BNB Smart Chain (BEP20) o TRON (TRC20).</p>
                      </div>
                      <div className="p-2 bg-[#090d14] rounded-xl border border-slate-800">
                        <span className="text-cyan-400 font-bold block">3. Pega Dirección</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">Pega la dirección de abajo o escanea el QR.</p>
                      </div>
                      <div className="p-2 bg-[#090d14] rounded-xl border border-slate-800">
                        <span className="text-purple-400 font-bold block">4. Valida TXID</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">Pega el hash de Binance abajo para acreditar.</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      <a
                        href="https://www.binance.com/es/my/wallet/account/main/withdrawal/crypto/USDT"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-1.5 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold font-mono flex items-center gap-1.5 transition"
                      >
                        <span>Abrir Portal de Retiro de Binance</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  {/* Network Selector for Binance */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1.5">
                      Selecciona la Red que usarás en Binance:
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'USDT (BEP20)', name: 'BNB Smart Chain (BEP20)', fee: '~$0.25', speed: 'Rápido (15 conf)' },
                        { id: 'USDT (TRC20)', name: 'Tron (TRC20)', fee: '~$1.00', speed: 'Rápido (1 conf)' },
                        { id: 'USDT (ERC20)', name: 'Ethereum (ERC20)', fee: '~$4.50', speed: 'Normal (12 conf)' },
                      ].map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => setNetwork(n.id as any)}
                          className={`p-2.5 rounded-xl border text-left transition ${
                            network === n.id
                              ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                              : 'bg-[#090d14] border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <div className="text-xs font-bold">{n.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex justify-between">
                            <span>Fee: {n.fee}</span>
                            <span>{n.speed}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <ReceivingWalletSetupCard
                    receivingWallets={receivingWallets}
                    onUpdateReceivingWallets={setReceivingWallets}
                    selectedNetwork={network}
                    web3Address={web3Address}
                    onConnectWeb3={handleConnectWeb3}
                  />

                  {/* QR & User-Configured Receiving Wallet */}
                  <div className="bg-[#090d14] p-4 rounded-2xl border border-slate-800 space-y-3.5 shadow-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Key className="w-4 h-4 text-amber-400" />
                        <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                          DIRECCIÓN PARA RETIRAR DESDE BINANCE ({network})
                        </span>
                      </div>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded font-mono font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        VERIFICACIÓN ON-CHAIN
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
                      <div className="shrink-0 flex flex-col items-center">
                        {getDepositAddressForNetwork(network) ? (
                          <>
                            <SvgQrCode value={getDepositAddressForNetwork(network)} network={network} />
                            <span className="text-[9px] text-slate-500 font-mono mt-1">Escanear con Binance</span>
                          </>
                        ) : (
                          <div className="w-28 h-28 rounded-xl border border-dashed border-slate-700 bg-slate-950 flex items-center justify-center p-2 text-center text-[10px] text-slate-500 font-mono">
                            Configura tu dirección {network} arriba
                          </div>
                        )}
                      </div>

                      <div className="flex-1 w-full space-y-2.5">
                        {/* 1. Wallet Address */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                              <span>1. Tu Dirección Receptora Real ({network})</span>
                            </span>
                            {copiedAddress && (
                              <span className="text-[10px] text-emerald-400 font-mono font-bold">¡Dirección Copiada!</span>
                            )}
                          </div>
                          {getDepositAddressForNetwork(network) ? (
                            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-[11px] font-mono text-white break-all flex items-center justify-between gap-2">
                              <span className="text-amber-400 font-bold">{getDepositAddressForNetwork(network)}</span>
                              <button
                                type="button"
                                onClick={() => handleCopyAddress(getDepositAddressForNetwork(network))}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold font-mono shrink-0 transition flex items-center gap-1"
                                title="Copiar dirección de billetera"
                              >
                                {copiedAddress ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{copiedAddress ? 'COPIADA' : 'COPIAR WALLET'}</span>
                              </button>
                            </div>
                          ) : (
                            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono text-amber-200">
                              Guarda arriba tu dirección real de Trust Wallet / MetaMask / Ledger ({network}) antes de retirar desde Binance.
                            </div>
                          )}
                        </div>

                        {/* 2. Official BEP-20 Contract */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                              <span>Contrato Oficial Token USDT (BNB Smart Chain BEP-20)</span>
                            </span>
                            {copiedContract && (
                              <span className="text-[10px] text-cyan-400 font-mono font-bold">¡Contrato Copiado!</span>
                            )}
                          </div>
                          <div className="bg-slate-950/80 p-2 rounded-xl border border-slate-800 text-[10px] font-mono text-slate-400 break-all flex items-center justify-between gap-2">
                            <span className="text-cyan-400 truncate">{TOKEN_CONTRACT_BEP20}</span>
                            <button
                              type="button"
                              onClick={handleCopyContract}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9px] font-bold font-mono shrink-0 transition flex items-center gap-1"
                              title="Copiar contrato de token"
                            >
                              {copiedContract ? <Check className="w-3 h-3 text-cyan-400" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedContract ? 'COPIADO' : 'COPIAR'}</span>
                            </button>
                          </div>
                        </div>

                        <p className="text-[10px] text-slate-400 leading-tight pt-1">
                          💡 En Binance ve a Retirar &gt; USDT, selecciona la red <strong className="text-amber-300">{network}</strong>, pega tu dirección configurada arriba y confirma el retiro. Luego valida el TXID abajo.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Binance TXID Verification & Crediting Form */}
                  <form onSubmit={handleDepositWithRealBinanceToken} className="p-4 bg-slate-900/80 border border-amber-500/40 rounded-2xl space-y-3 shadow-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-400 fill-current" />
                        <span className="text-xs font-bold text-white font-mono">
                          VERIFICAR TXID DE RETIRO EN BINANCE Y ACREDITAR USDT REAL
                        </span>
                      </div>
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono font-bold">
                        Blockchain RPC en Vivo
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Pega el TXID real que genera Binance cuando el retiro se completa para verificar el monto exacto en blockchain y reflejarlo en tu balance:
                    </p>

                    <div className="space-y-2.5">
                      <div>
                        <label className="text-[11px] text-amber-300 font-semibold block mb-1">
                          TXID / Hash de Binance (Obligatorio para verificación en blockchain)
                        </label>
                        <input
                          type="text"
                          required
                          minLength={16}
                          value={binanceTxidInput}
                          onChange={(e) => setBinanceTxidInput(e.target.value)}
                          placeholder="Pega aquí el TXID real de tu retiro en Binance (0x... o hash TRON)"
                          className="w-full bg-[#090d14] border border-amber-500/40 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    {binanceTokenNotice && (
                      <div className={`p-3 rounded-xl text-xs space-y-1.5 ${
                        binanceTokenNotice.type === 'success'
                          ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                          : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
                      }`}>
                        <div className="flex items-center gap-2 font-bold">
                          {binanceTokenNotice.type === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                          )}
                          <span>{binanceTokenNotice.message}</span>
                        </div>
                        {binanceTokenNotice.receiptId && (
                          <div className="text-[11px] font-mono text-slate-300 flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-500/20">
                            <span>Recibo: <strong className="text-white">{binanceTokenNotice.receiptId}</strong></span>
                            {binanceTokenNotice.explorerUrl && (
                              <a
                                href={binanceTokenNotice.explorerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-cyan-400 underline hover:text-cyan-300 flex items-center gap-1 ml-auto"
                              >
                                <span>Ver en Explorador</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isDepositingBinanceToken || binanceTxidInput.trim().length < 16}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 text-black font-extrabold text-xs font-mono shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                      {isDepositingBinanceToken ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-black" />
                          <span>VERIFICANDO TXID EN BLOCKCHAIN...</span>
                        </>
                      ) : (
                        <>
                          <CheckCheck className="w-4 h-4 text-black" />
                          <span>VERIFICAR TXID DE BINANCE Y ACREDITAR USDT REAL</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}

              {/* METHOD 2: DEPOSITAR POR TOKEN CREADO POR EL SISTEMA O ENVIAR DESDE MI WALLET */}
              {depositMethod === 'token_webhook' && (
                <div className="space-y-4 animate-fadeIn">
                  {/* Top Security & Protocol Banner */}
                  <div className="p-3.5 bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-slate-900 border border-emerald-500/40 rounded-2xl text-xs space-y-2.5 shadow-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-emerald-300 font-bold font-mono">
                        <Key className="w-4 h-4 text-emerald-400" />
                        <span>SISTEMA DE DEPÓSITO POR TOKEN & WALLET BRIDGE</span>
                      </div>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono font-bold">
                        BRIDGE v2.4
                      </span>
                    </div>

                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      Deposita saldo a este sistema canjeando un <strong>Token creado por el sistema</strong> o transfiere dinero directamente desde tu <strong>billetera externa</strong> (MetaMask, Trust Wallet, Binance, etc.) con acreditación instantánea.
                    </p>

                    {/* Quick navigation subtabs */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setTokenDepositSubTab('redeem_token')}
                        className={`py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition text-xs font-mono font-bold ${
                          tokenDepositSubTab === 'redeem_token'
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-md shadow-amber-500/20 font-extrabold'
                            : 'bg-slate-900/80 text-slate-300 hover:text-white border border-slate-800'
                        }`}
                      >
                        <Key className="w-3.5 h-3.5" />
                        <span>1. Depositar con Token</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTokenDepositSubTab('send_from_wallet')}
                        className={`py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition text-xs font-mono font-bold ${
                          tokenDepositSubTab === 'send_from_wallet'
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black shadow-md shadow-emerald-500/20 font-extrabold'
                            : 'bg-slate-900/80 text-slate-300 hover:text-white border border-slate-800'
                        }`}
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        <span>2. Desde Mi Wallet</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTokenDepositSubTab('api_webhook')}
                        className={`py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition text-xs font-mono font-bold ${
                          tokenDepositSubTab === 'api_webhook'
                            ? 'bg-slate-700 text-white shadow-md font-extrabold'
                            : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
                        }`}
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>3. API & Webhooks</span>
                      </button>
                    </div>
                  </div>

                  {/* SUB-TAB 1: DEPOSITAR CON TOKEN CREADO POR EL SISTEMA */}
                  {tokenDepositSubTab === 'redeem_token' && (
                    <div className="space-y-4 animate-fadeIn">
                      <div className="p-4 bg-[#090d14] border border-amber-500/30 rounded-2xl space-y-3 shadow-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Key className="w-4 h-4 text-amber-400" />
                            <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                              Canjear Token Creado por el Sistema a Mi Saldo
                            </span>
                          </div>
                          <span className="text-[10px] text-amber-400 font-mono font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            Acreditación Inmediata
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          Pega el código de cualquier Token o Vale generado por el sistema (formato <code className="text-amber-300 bg-black/40 px-1 py-0.5 rounded">GNZ-TKN-...</code>) para acreditar los fondos directamente a tu saldo institucional.
                        </p>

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
                                <div className="font-mono text-[11px] opacity-80 break-all flex items-center gap-1">
                                  <span>Hash: {redeemNotice.txHash}</span>
                                  {redeemNotice.explorerUrl && (
                                    <a
                                      href={redeemNotice.explorerUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-amber-400 hover:underline flex items-center gap-0.5 ml-1"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span>BscScan</span>
                                    </a>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="space-y-2">
                          <label className="text-[11px] text-slate-300 font-mono flex items-center justify-between">
                            <span>Código del Token del Sistema:</span>
                            {systemTokens.some((t) => t.status === 'ACTIVE') && (
                              <span className="text-amber-400 text-[10px]">
                                {systemTokens.filter((t) => t.status === 'ACTIVE').length} token(s) activo(s)
                              </span>
                            )}
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={redeemTokenCode}
                              onChange={(e) => setRedeemTokenCode(e.target.value)}
                              placeholder="ej: GNZ-TKN-979440-I77C"
                              className="flex-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none transition"
                            />
                            <button
                              type="button"
                              onClick={handleRedeemSystemToken}
                              disabled={isRedeemingToken || !redeemTokenCode.trim()}
                              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-extrabold text-xs font-mono shadow-md shadow-amber-500/20 flex items-center gap-1.5 transition disabled:opacity-50 shrink-0"
                            >
                              {isRedeemingToken ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  <span>PROCESANDO...</span>
                                </>
                              ) : (
                                <>
                                  <Zap className="w-3.5 h-3.5" />
                                  <span>DEPOSITAR AL SISTEMA</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* List of active created tokens for 1-click deposit */}
                        <div className="pt-2 border-t border-slate-800/80 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-400 font-mono uppercase">
                              Tus Tokens Creados Disponibles para Acreditar
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveTab('tokens')}
                              className="text-[11px] text-amber-400 hover:text-amber-300 font-mono flex items-center gap-1"
                            >
                              <span>Ver todos en Token Hub</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>

                          {systemTokens.filter((t) => t.status === 'ACTIVE').length > 0 ? (
                            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                              {systemTokens
                                .filter((t) => t.status === 'ACTIVE')
                                .map((t) => (
                                  <div
                                    key={t.tokenId}
                                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 hover:border-amber-500/40 flex items-center justify-between gap-2 transition"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-white font-mono truncate">
                                          {t.tokenId}
                                        </span>
                                        <span className="text-[10px] px-1.5 py-0.2 rounded font-black font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                          ${t.amount} USDT
                                        </span>
                                      </div>
                                      <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                        {t.note || `Creado el ${new Date(t.createdAt).toLocaleDateString()}`}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        setRedeemTokenCode(t.tokenId);
                                        setRedeemDestination('system_balance');
                                        setIsRedeemingToken(true);
                                        try {
                                          const res = await apiFetch('/api/token-system/redeem-token', {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({
                                              tokenId: t.tokenId,
                                              destination: 'system_balance',
                                            }),
                                          });
                                          const data = await res.json();
                                          if (!res.ok || !data.success) {
                                            throw new Error(data.message || 'Error al canjear token.');
                                          }
                                          if (typeof data.newBalanceUsdt === 'number') {
                                            onUpdateBalance(data.newBalanceUsdt);
                                          }
                                          const newTx: WalletTransaction = {
                                            id: `tx-redeem-${Date.now()}`,
                                            type: 'deposit',
                                            amount: t.amount,
                                            network: 'GNZ-TOKEN PROTOCOL',
                                            destinationAddress: 'Saldo Institucional GainzAlgo',
                                            txHash: data.txHash || `REDEEM-${t.tokenId}`,
                                            status: 'COMPLETED',
                                            timestamp: Date.now(),
                                            fee: 0,
                                            source: 'blockchain_transfer',
                                            note: `Token ${t.tokenId} canjeado a saldo institucional`,
                                          };
                                          setTransactions((prev) => [newTx, ...prev]);
                                          setCompletedTx(newTx);
                                          setRedeemNotice({
                                            type: 'success',
                                            message: `¡Token ${t.tokenId} acreditado con éxito! +$${t.amount} USDT a tu saldo.`,
                                            txHash: data.txHash,
                                            explorerUrl: data.explorerUrl,
                                          });
                                          fetchSystemTokens();
                                        } catch (err: any) {
                                          setRedeemNotice({ type: 'error', message: err.message || 'Error al canjear.' });
                                        } finally {
                                          setIsRedeemingToken(false);
                                        }
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-mono font-bold transition flex items-center gap-1 shrink-0"
                                    >
                                      <Zap className="w-3 h-3" />
                                      <span>Depositar</span>
                                    </button>
                                  </div>
                                ))}
                            </div>
                          ) : (
                            <div className="p-3 bg-slate-950 rounded-xl border border-dashed border-slate-800 text-center space-y-1">
                              <p className="text-xs text-slate-400">
                                No tienes tokens pendientes de canjear.
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Puedes escribir un código recibido arriba o crear uno en el Hub de Tokens.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 2: ENVIAR DINERO DESDE MI WALLET A ESTE SISTEMA */}
                  {tokenDepositSubTab === 'send_from_wallet' && (
                    <div className="space-y-4 animate-fadeIn">
                      <div className="p-4 bg-[#090d14] border border-emerald-500/30 rounded-2xl space-y-3.5 shadow-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                            <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                              Enviar Dinero desde Mi Wallet al Sistema
                            </span>
                          </div>
                          <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            Transferencia Directa
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          Ingresa tu dirección de billetera externa (MetaMask, Trust Wallet, Binance, SafePal o Ledger) y transfiere el monto deseado a este sistema institucional.
                        </p>

                        {tokenFromWalletNotice && (
                          <div
                            className={`p-3 rounded-xl text-xs flex items-start gap-2.5 ${
                              tokenFromWalletNotice.type === 'success'
                                ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                                : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
                            }`}
                          >
                            {tokenFromWalletNotice.type === 'success' ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1 space-y-1">
                              <span className="font-bold">{tokenFromWalletNotice.message}</span>
                              {tokenFromWalletNotice.txHash && (
                                <div className="font-mono text-[11px] opacity-80 break-all flex items-center gap-1">
                                  <span>Hash: {tokenFromWalletNotice.txHash}</span>
                                  {tokenFromWalletNotice.explorerUrl && (
                                    <a
                                      href={tokenFromWalletNotice.explorerUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-emerald-400 hover:underline flex items-center gap-0.5 ml-1"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span>Ver Explorer</span>
                                    </a>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Source wallet address */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <label className="text-slate-300 font-mono">Dirección de Tu Billetera de Origen:</label>
                            {savedWallets.length > 0 && (
                              <div className="flex items-center gap-1">
                                {savedWallets.slice(0, 2).map((sw) => (
                                  <button
                                    key={sw.id}
                                    type="button"
                                    onClick={() => {
                                      setTokenDepSourceWallet(sw.address);
                                      if (sw.network.includes('TRC20')) setTokenDepNetwork('TRC20 (Tron)');
                                      else if (sw.network.includes('BEP20')) setTokenDepNetwork('BEP20 (BNB Smart Chain)');
                                    }}
                                    className="text-[10px] text-slate-400 hover:text-emerald-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 transition"
                                  >
                                    {sw.name.split(' ')[0]}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                          <input
                            type="text"
                            value={tokenDepSourceWallet}
                            onChange={(e) => setTokenDepSourceWallet(e.target.value)}
                            placeholder="0x... o T... (Dirección de tu wallet)"
                            className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none transition"
                          />
                        </div>

                        {/* Network selector & Amount */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <label className="text-[11px] text-slate-300 font-mono">Red Blockchain:</label>
                            <select
                              value={tokenDepNetwork}
                              onChange={(e) => setTokenDepNetwork(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none transition"
                            >
                              <option value="BEP20 (BNB Smart Chain)">USDT (BEP20 Binance Smart Chain)</option>
                              <option value="TRC20 (Tron Network)">USDT (TRC20 Tron Network)</option>
                              <option value="ERC20 (Ethereum)">USDT (ERC20 Ethereum)</option>
                              <option value="Solana (SOL Network)">USDT (Solana SPL)</option>
                            </select>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[11px] text-slate-300 font-mono">Monto a Enviar (USDT):</label>
                            <div className="relative">
                              <input
                                type="number"
                                value={tokenDepAmount}
                                onChange={(e) => setTokenDepAmount(e.target.value)}
                                placeholder="500"
                                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl pl-3.5 pr-14 py-2 text-xs font-mono text-white focus:outline-none transition"
                              />
                              <span className="absolute right-3 top-2.5 text-xs font-mono font-bold text-slate-400">
                                USDT
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Quick amount presets */}
                        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                          {['1', '5', '10', '25', '50', '100', '500'].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setTokenDepAmount(preset)}
                              className={`flex-1 py-1 rounded-lg border text-xs font-mono font-bold transition ${
                                tokenDepAmount === preset
                                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              ${preset}
                            </button>
                          ))}
                        </div>

                        {/* Mandatory On-Chain TXID */}
                        <div className="space-y-1.5">
                          <label className="text-[11px] text-amber-300 font-mono font-semibold block">
                            Hash de Transacción / TXID Blockchain (Obligatorio):
                          </label>
                          <input
                            type="text"
                            required
                            minLength={16}
                            value={tokenDepTxHash}
                            onChange={(e) => setTokenDepTxHash(e.target.value)}
                            placeholder="Pega aquí el TXID real de tu envío en blockchain (0x... o hash TRON/SOL)"
                            className="w-full bg-slate-950 border border-amber-500/40 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none transition"
                          />
                        </div>

                        {/* Submit Button */}
                        <button
                          type="button"
                          onClick={handleSendFromWalletWithToken}
                          disabled={isSendingFromWallet || tokenDepTxHash.trim().length < 16 || !tokenDepAmount || parseFloat(tokenDepAmount) <= 0}
                          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-extrabold text-xs font-mono shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
                        >
                          {isSendingFromWallet ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              <span>VERIFICANDO TXID EN BLOCKCHAIN...</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-4 h-4" />
                              <span>VERIFICAR TXID Y ACREDITAR USDT REAL</span>
                            </>
                          )}
                        </button>

                        {/* User-Configured Real Receiving Wallet Box for Manual On-Chain Sending */}
                        <ReceivingWalletSetupCard
                          receivingWallets={receivingWallets}
                          onUpdateReceivingWallets={setReceivingWallets}
                          selectedNetwork={tokenDepNetwork}
                          web3Address={web3Address}
                          onConnectWeb3={handleConnectWeb3}
                          compact
                        />
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 3: WEBHOOKS & API REST PARA BOTS EXTERNOS */}
                  {tokenDepositSubTab === 'api_webhook' && (
                    <div className="space-y-4 animate-fadeIn">
                      {/* User Personal Deposit Token Card */}
                      <div className="p-3.5 bg-[#090d14] rounded-2xl border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                            <Key className="w-3.5 h-3.5 text-amber-400" />
                            <span>Tu Token de Billetera Único (Secret Wallet Token)</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleRegenerateDepositToken}
                            className="text-[11px] text-slate-400 hover:text-amber-400 flex items-center gap-1 font-mono transition"
                            title="Generar un nuevo token por seguridad"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Regenerar</span>
                          </button>
                        </div>

                        <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-xs font-mono text-emerald-400 font-bold flex items-center justify-between gap-2">
                          <span className="break-all">{userDepositToken}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(userDepositToken)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 transition"
                            title="Copiar Token"
                          >
                            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                          <span>Endpoint Webhook para Envíos:</span>
                          <span className="text-slate-300 font-mono text-[10px]">POST /api/wallet-token-deposit</span>
                        </div>
                      </div>

                      {/* Code Snippets for Integration */}
                      <div className="p-3.5 bg-[#090d14] rounded-2xl border border-slate-800 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                            <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Ejemplo de Conexión para otras Webs de Trading</span>
                          </span>
                          <div className="flex items-center gap-1">
                            {(['curl', 'json', 'python'] as const).map((tab) => (
                              <button
                                key={tab}
                                type="button"
                                onClick={() => setCodeSnippetTab(tab)}
                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase transition ${
                                  codeSnippetTab === tab
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : 'text-slate-500 hover:text-slate-300'
                                }`}
                              >
                                {tab}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="relative bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-300 overflow-x-auto">
                          <button
                            type="button"
                            onClick={() => {
                              const snippet =
                                codeSnippetTab === 'curl'
                                  ? `curl -X POST https://${window.location.host}/api/wallet-token-deposit \\\n  -H "Authorization: Bearer ${userDepositToken}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"amount": 500, "source": "TradingBot_01", "currency": "USDT"}'`
                                  : codeSnippetTab === 'json'
                                  ? JSON.stringify(
                                      {
                                        depositToken: userDepositToken,
                                        amount: 500,
                                        currency: "USDT",
                                        source: "TradingView_Alert_Webhook",
                                        action: "CREDIT_WALLET"
                                      },
                                      null,
                                      2
                                    )
                                  : `import requests\n\nurl = "https://${window.location.host}/api/wallet-token-deposit"\nheaders = {"Authorization": "Bearer ${userDepositToken}"}\npayload = {"amount": 500, "source": "Bybit_Arbitrage_Bot", "currency": "USDT"}\n\nres = requests.post(url, json=payload, headers=headers)\nprint(res.json())`;
                              copyToClipboard(snippet);
                            }}
                            className="absolute top-2 right-2 p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1 transition"
                            title="Copiar código"
                          >
                            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span className="text-[10px]">Copiar</span>
                          </button>

                          {codeSnippetTab === 'curl' && (
                            <pre className="text-emerald-400 leading-relaxed">
{`curl -X POST https://${typeof window !== 'undefined' ? window.location.host : 'tu-app'}/api/wallet-token-deposit \\
  -H "Authorization: Bearer ${userDepositToken}" \\
  -H "Content-Type: application/json" \\
  -d '{"txHash": "0x...", "network": "USDT (BEP20)", "currency": "USDT"}'`}
                            </pre>
                          )}

                          {codeSnippetTab === 'json' && (
                            <pre className="text-cyan-300 leading-relaxed">
{JSON.stringify(
  {
    depositToken: userDepositToken,
    txHash: "0x...",
    network: "USDT (BEP20)",
    currency: "USDT",
    action: "VERIFY_AND_CREDIT_REAL_TX"
  },
  null,
  2
)}
                            </pre>
                          )}

                          {codeSnippetTab === 'python' && (
                            <pre className="text-yellow-300 leading-relaxed">
{`import requests

url = "https://${typeof window !== 'undefined' ? window.location.host : 'tu-app'}/api/wallet-token-deposit"
headers = {"Authorization": "Bearer ${userDepositToken}"}
payload = {"txHash": "0x...", "network": "USDT (BEP20)", "currency": "USDT"}

res = requests.post(url, json=payload, headers=headers)
print(res.json())`}
                            </pre>
                          )}
                        </div>
                      </div>

                      {externalSimNotice && (
                        <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{externalSimNotice}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* METHOD 4: BLOCKCHAIN CRIPTO GENERAL */}
              {depositMethod === 'blockchain' && (
                <form onSubmit={handleDepositSubmit} className="space-y-4 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-200">
                      Transferencia Cripto General a la Cuenta ({accountMode.toUpperCase()})
                    </label>
                    <span className="text-[11px] text-emerald-400 font-mono">
                      Verificación On-Chain
                    </span>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                      Red de Depósito
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {['USDT (TRC20)', 'USDT (BEP20)', 'USDT (ERC20)'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setNetwork(m as any)}
                          className={`p-2 rounded-xl border text-xs font-bold transition text-center ${
                            network === m
                              ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                              : 'bg-[#090d14] border-slate-800 text-slate-400'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <ReceivingWalletSetupCard
                    receivingWallets={receivingWallets}
                    onUpdateReceivingWallets={setReceivingWallets}
                    selectedNetwork={network}
                    web3Address={web3Address}
                    onConnectWeb3={handleConnectWeb3}
                    compact
                  />

                  {/* QR Code and Direct Deposit Address Container */}
                  <div className="bg-[#090d14] p-3.5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center gap-4">
                    {getDepositAddressForNetwork(network) ? (
                      <SvgQrCode value={getDepositAddressForNetwork(network)} network={network} />
                    ) : (
                      <div className="w-28 h-28 rounded-xl border border-dashed border-slate-700 bg-slate-950 flex items-center justify-center p-2 text-center text-[10px] text-slate-500 font-mono shrink-0">
                        Sin dirección
                      </div>
                    )}
                    <div className="flex-1 w-full space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-300">Tu Dirección de Depósito ({network})</span>
                        <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded font-mono font-bold">
                          1+ Confirmaciones
                        </span>
                      </div>
                      {getDepositAddressForNetwork(network) ? (
                        <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-[11px] font-mono text-white break-all flex items-center justify-between gap-2">
                          <span className="text-cyan-400 font-bold">{getDepositAddressForNetwork(network)}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(getDepositAddressForNetwork(network))}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 transition"
                            title="Copiar dirección"
                          >
                            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono text-amber-200">
                          Configura arriba tu dirección real ({network}) antes de transferir.
                        </div>
                      )}
                      <p className="text-[10px] text-slate-400 leading-tight">
                        Envía únicamente <strong className="text-white">USDT a través de la red seleccionada ({network})</strong>. Cualquier otro activo enviado por red incorrecta podría perderse.
                      </p>
                    </div>
                  </div>

                  {/* Amount and Quick Presets */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label className="font-semibold text-slate-300">
                        Monto a Acreditar (USDT)
                      </label>
                      <span className="text-slate-400 font-mono text-[11px]">
                        Destino: <strong className={accountMode === 'real' ? 'text-amber-400' : 'text-emerald-400'}>Cuenta {accountMode.toUpperCase()}</strong>
                      </span>
                    </div>

                    <input
                      type="number"
                      step="any"
                      min="1"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3 py-2.5 text-sm font-mono font-bold text-white focus:outline-none focus:border-cyan-500"
                      placeholder="ej: 1, 10 o 500"
                    />

                    {/* Quick Deposit Preset Chips */}
                    <div className="grid grid-cols-6 gap-1.5 mt-2">
                      {[1, 5, 10, 50, 100, 500].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAmount(preset.toString())}
                          className="py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-mono text-cyan-400 font-bold transition text-center"
                        >
                          +${preset >= 1000 ? `${preset / 1000}k` : preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-amber-300 block mb-1">
                      Hash de Transacción / TXID Blockchain (Obligatorio)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={16}
                      value={depositTxHash}
                      onChange={(e) => setDepositTxHash(e.target.value)}
                      placeholder="Pega aquí el TXID real de tu depósito en blockchain"
                      className="w-full bg-[#090d14] border border-amber-500/40 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  {errorMsg && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* Processing Progress Status */}
                  {isProcessing && (
                    <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-300 text-xs flex items-center gap-3 animate-pulse">
                      <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
                      <span className="font-mono font-bold">{processStep}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    id="wallet-confirm-deposit-btn"
                    disabled={isProcessing || depositTxHash.trim().length < 16}
                    className="w-full py-3 px-4 rounded-xl font-extrabold text-sm font-mono tracking-wide text-black bg-gradient-to-r from-cyan-400 to-teal-400 hover:from-cyan-300 hover:to-teal-300 shadow-lg shadow-cyan-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>VERIFICANDO EN BLOCKCHAIN...</span>
                      </>
                    ) : (
                      <>
                        <ArrowDownLeft className="w-4 h-4" />
                        <span>VERIFICAR TXID Y ACREDITAR SALDO REAL</span>
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* METHOD 5: DEPOSITAR DIRECTO DESDE METAMASK / TRUST WALLET */}
              {depositMethod === 'web3' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="p-3.5 bg-gradient-to-r from-purple-500/10 via-indigo-500/5 to-slate-900 border border-purple-500/30 rounded-2xl text-xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-purple-300 font-bold font-mono">
                        <Globe className="w-4 h-4 text-purple-400" />
                        <span>DEPÓSITO DIRECTO ON-CHAIN VÍA METAMASK / WEB3</span>
                      </div>
                      <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded font-mono font-bold">
                        100% REAL EN BLOCKCHAIN
                      </span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      Conecta tu billetera Web3 (MetaMask o Trust Wallet) y transfiere tokens USDT directamente al contrato del sistema. Al confirmarse en el explorador de bloques, tu balance en GainzAlgo se actualiza automáticamente.
                    </p>
                  </div>

                  {/* Web3 Status Card */}
                  <div className="p-3.5 bg-[#090d14] border border-slate-800 rounded-xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div>
                        <div className="text-[11px] text-slate-400 font-mono">Estado de Conexión Web3:</div>
                        <div className="font-mono text-xs font-bold mt-0.5 flex items-center gap-2">
                          {web3Address ? (
                            <>
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              <span className="text-emerald-400 font-extrabold">{web3Address.slice(0, 6)}...{web3Address.slice(-4)}</span>
                              <span className="text-[10px] text-slate-500 uppercase">
                                ({web3ChainId === '0x38' ? 'BNB Chain' : web3ChainId === '0x1' ? 'Ethereum' : 'EVM'})
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="w-2 h-2 rounded-full bg-slate-500" />
                              <span className="text-slate-400">Billetera no conectada</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {web3Address ? (
                          <button
                            type="button"
                            onClick={handleDisconnectWeb3}
                            className="py-1.5 px-3 rounded-lg text-xs font-mono font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                          >
                            Desconectar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleConnectWeb3}
                            disabled={isConnectingWeb3}
                            className="py-1.5 px-3.5 rounded-lg text-xs font-bold font-mono bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-purple-500/20 transition disabled:opacity-50 flex items-center gap-1.5"
                          >
                            {isConnectingWeb3 ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Conectando...</span>
                              </>
                            ) : (
                              <>
                                <Globe className="w-3.5 h-3.5" />
                                <span>🦊 Conectar MetaMask</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Quick Connection helpers when not connected or in iframe */}
                    {!web3Address && (
                      <div className="pt-2 border-t border-slate-800/80 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                          <span className="text-slate-400">¿No se conecta o estás en vista previa?</span>
                          <button
                            type="button"
                            onClick={handleOpenFullTab}
                            className="text-purple-400 hover:text-purple-300 font-bold underline flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Abrir en Pestaña Completa</span>
                          </button>
                          <span className="text-slate-600">•</span>
                          <button
                            type="button"
                            onClick={handleOpenMetaMaskMobile}
                            className="text-cyan-400 hover:text-cyan-300 font-bold underline"
                          >
                            App Móvil
                          </button>
                          <span className="text-slate-600">•</span>
                          <button
                            type="button"
                            onClick={() => setIsManualLinkingWeb3(!isManualLinkingWeb3)}
                            className="text-amber-400 hover:text-amber-300 font-bold underline"
                          >
                            {isManualLinkingWeb3 ? 'Cerrar Vincular' : 'Vincular Manualmente'}
                          </button>
                        </div>

                        {/* Manual Wallet Link Form */}
                        {isManualLinkingWeb3 && (
                          <form onSubmit={handleManualLinkWalletSubmit} className="p-2.5 bg-[#06090e] rounded-xl border border-amber-500/30 space-y-2">
                            <label className="text-[11px] text-slate-300 font-semibold block">
                              Pega la dirección de tu MetaMask / Trust Wallet (0x...):
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={manualWeb3AddressInput}
                                onChange={(e) => setManualWeb3AddressInput(e.target.value)}
                                placeholder="0x..."
                                className="flex-1 bg-[#090d14] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                              />
                              <button
                                type="submit"
                                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-mono font-bold rounded-lg transition shrink-0"
                              >
                                Vincular
                              </button>
                            </div>
                            <p className="text-[10px] text-slate-400">
                              Vincula tu billetera directamente sin depender de la inyección de la extensión en el navegador.
                            </p>
                          </form>
                        )}
                      </div>
                    )}
                  </div>

                  {web3Success && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center gap-2 font-mono">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{web3Success}</span>
                    </div>
                  )}

                  {web3Error && (
                    <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex flex-col gap-1.5 font-mono">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span className="font-bold">{web3Error}</span>
                      </div>
                      <div className="flex items-center gap-2 pt-1 text-[10px]">
                        <button
                          type="button"
                          onClick={handleOpenFullTab}
                          className="px-2 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded border border-rose-500/40 flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Abrir en Pestaña Completa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsManualLinkingWeb3(true)}
                          className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded border border-amber-500/40"
                        >
                          Vincular Dirección Manualmente
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Amount to Deposit */}
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                      Monto a Depositar On-Chain (USDT)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="1"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Monto en USDT (ej. 100, 500)"
                      className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-white placeholder-slate-600 focus:outline-none focus:border-purple-500"
                    />

                    {/* Preset Chips */}
                    <div className="grid grid-cols-6 gap-1.5 mt-2">
                      {['1', '5', '10', '50', '100', '500'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAmount(preset)}
                          className="py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-mono text-purple-300 font-bold transition text-center"
                        >
                          ${preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Submit Web3 Deposit */}
                  <button
                    type="button"
                    onClick={handleDepositWeb3OnChain}
                    disabled={isSendingWeb3 || numAmount <= 0}
                    className="w-full py-3 px-4 rounded-xl font-extrabold text-sm font-mono tracking-wide text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-lg shadow-purple-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSendingWeb3 ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>CONFIRMANDO TRANSACCIÓN EN METAMASK...</span>
                      </>
                    ) : (
                      <>
                        <Coins className="w-4 h-4" />
                        <span>🦊 DEPOSITAR USDT ON-CHAIN CON METAMASK</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          { !completedTx && activeTab === 'tokens' && (
            <TokenHubSection
              currentBalance={currentBalance}
              userDepositToken={userDepositToken}
              web3Address={web3Address}
              systemTokens={systemTokens}
              onUpdateBalance={onUpdateBalance}
              onAddTransaction={(tx) => {
                setTransactions((prev) => [tx, ...prev]);
                setCompletedTx(tx);
              }}
              onRefreshTokens={fetchSystemTokens}
              onCopyText={copyToClipboard}
              copied={copied}
            />
          )}

          { !completedTx && activeTab === 'history' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Registros de Retiros y Depósitos</span>
                <div className="flex items-center gap-2">
                  {transactions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportCSV}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold font-mono flex items-center gap-1.5 transition"
                      title="Descargar historial completo en formato CSV"
                    >
                      <Download className="w-3.5 h-3.5 text-[#00e676]" />
                      <span>Exportar CSV</span>
                    </button>
                  )}
                  <span className="font-mono text-emerald-400 font-bold">100% Sincronizado</span>
                </div>
              </div>

              {transactions.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  No hay transacciones registradas aún.
                </div>
              ) : (
                transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 bg-[#090d14] border border-slate-800 rounded-xl space-y-1.5 text-xs hover:border-slate-700 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase ${
                            tx.type === 'withdraw'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          {tx.type === 'withdraw' ? 'Retiro' : 'Depósito'}
                        </span>
                        {tx.source && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                            {tx.source === 'binance_direct' ? '🟡 Binance TXID' : tx.source === 'webhook_token' ? '⚡ Token Webhook' : tx.source}
                          </span>
                        )}
                        <span className="text-slate-400 text-[11px]">
                          {new Date(tx.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-white text-sm block">
                          {tx.type === 'withdraw' ? '-' : '+'}${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDT
                        </span>
                        {tx.type === 'deposit' && (
                          <span className="text-[10px] text-amber-400 font-mono font-semibold">
                            +{(tx.amount * 100).toLocaleString()} GAINZ
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>Red: <strong className="text-slate-200">{tx.network}</strong></span>
                      <span className="text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        COMPLETADO
                      </span>
                    </div>

                    {tx.note && (
                      <div className="text-[10px] text-slate-400 font-mono bg-slate-950/60 p-1.5 rounded-lg border border-slate-800/40">
                        {tx.note}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 border-t border-slate-800/60 pt-1">
                      <span className="truncate max-w-[200px]">A: {tx.destinationAddress}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(tx.txHash)}
                          className="text-[#38bdf8] hover:underline flex items-center gap-1"
                        >
                          <span>TX: {tx.txHash.slice(0, 8)}...</span>
                          <Copy className="w-2.5 h-2.5" />
                        </button>
                        {tx.explorerUrl && (
                          <a
                            href={tx.explorerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-indigo-300"
                            title="Ver en explorador blockchain"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    );

  if (isEmbedded) {
    return (
      <div className="w-full max-w-5xl mx-auto py-2 animate-fadeIn">
        {content}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none">
      {content}
    </div>
  );
};
