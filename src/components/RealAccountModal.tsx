import React, { useState, useEffect } from 'react';
import {
  X,
  KeyRound,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Wifi,
  ExternalLink,
  Wallet,
  ArrowUpRight,
  RefreshCw,
  Globe,
  Copy,
  Check,
  Star,
  ChevronLeft,
  Lock,
  Search,
} from 'lucide-react';
import { RealAccountConfig } from '../types';
import { apiFetch } from '../utils/apiClient';

interface RealAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: RealAccountConfig;
  onSaveConfig: (updated: Partial<RealAccountConfig>) => void;
  onSwitchToReal?: () => void;
  onOpenWallet?: () => void;
}

const EU_RELAY_SNIPPET = `// Vercel Edge Function fijada en Europa (Frankfurt - fra1)
export const config = { runtime: 'edge', regions: ['fra1'] };

export default async function handler(request) {
  const url = new URL(request.url);
  url.hostname = "api.binance.com";
  const headers = new Headers(request.headers);
  headers.delete("host");
  return fetch(url.toString(), {
    method: request.method,
    headers,
    body: request.method === "GET" ? undefined : request.body,
  });
}`;

interface BrokerDescriptor {
  id: RealAccountConfig['exchange'];
  name: string;
  badge: string;
  badgeColor: string;
  rating: string;
  endpoint: string;
  note: string;
  accent: string;
  docsUrl: string;
}

const BROKERS: BrokerDescriptor[] = [
  {
    id: 'binance',
    name: 'Binance',
    badge: 'PLATINUM',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    rating: '4.2',
    endpoint: 'api.binance.com',
    note: 'Global Spot & API Relay EU',
    accent: 'from-amber-400 to-yellow-500 text-black',
    docsUrl: 'https://www.binance.com/es/my/settings/api-management',
  },
  {
    id: 'mexc',
    name: 'MEXC Global',
    badge: 'DIRECTO',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    rating: '4.7',
    endpoint: 'api.mexc.com',
    note: 'Sin bloqueo regional desde servidor',
    accent: 'from-cyan-400 to-emerald-400 text-black',
    docsUrl: 'https://www.mexc.com/user/openapi',
  },
  {
    id: 'gateio',
    name: 'Gate.io',
    badge: 'DIRECTO',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    rating: '4.5',
    endpoint: 'api.gateio.ws',
    note: 'Sin bloqueo regional desde servidor',
    accent: 'from-indigo-400 to-cyan-400 text-black',
    docsUrl: 'https://www.gate.io/myaccount/api_key_manage',
  },
  {
    id: 'binance_us',
    name: 'Binance.US',
    badge: 'US DIRECT',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    rating: '4.3',
    endpoint: 'api.binance.us',
    note: 'Cuentas verificadas en EE. UU.',
    accent: 'from-yellow-400 to-amber-500 text-black',
    docsUrl: 'https://www.binance.us/en/usercenter/settings/api-management',
  },
];

export const RealAccountModal: React.FC<RealAccountModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  onSwitchToReal,
  onOpenWallet,
}) => {
  const [view, setView] = useState<'hub' | 'connect'>(config.isConnected ? 'connect' : 'hub');
  const [brokerFilter, setBrokerFilter] = useState('');
  const [exchange, setExchange] = useState<RealAccountConfig['exchange']>(config.exchange || 'binance');
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [apiBaseUrl, setApiBaseUrl] = useState(config.apiBaseUrl || '');
  const [rememberInVault, setRememberInVault] = useState(true);
  const [showRelayHelp, setShowRelayHelp] = useState(false);
  const [copiedWorker, setCopiedWorker] = useState(false);

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    geoRestricted?: boolean;
    latency?: number;
    balance?: number;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setExchange(config.exchange || 'binance');
      setApiBaseUrl(config.apiBaseUrl || '');
      setView(config.isConnected || config.hasApiKey ? 'connect' : 'hub');
      setTestResult(null);
    }
  }, [isOpen, config.exchange, config.apiBaseUrl, config.isConnected, config.hasApiKey]);

  if (!isOpen) return null;

  const activeBroker = BROKERS.find((b) => b.id === exchange) || BROKERS[0];
  const filteredBrokers = BROKERS.filter(
    (b) =>
      b.name.toLowerCase().includes(brokerFilter.trim().toLowerCase()) ||
      b.endpoint.toLowerCase().includes(brokerFilter.trim().toLowerCase())
  );

  const handleTestConnection = async () => {
    const trimmedKey = apiKey.trim();
    const trimmedSec = apiSecret.trim();
    const canUseStoredVault = Boolean(config.hasApiKey && config.hasApiSecret && config.exchange === exchange);

    if ((!trimmedKey || !trimmedSec) && !canUseStoredVault) {
      setTestResult({
        success: false,
        message: 'Ingresa tu API Key y API Secret reales para autenticar y sincronizar tu saldo en vivo.',
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const res = await apiFetch('/api/test-exchange-api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exchange,
          apiKey: trimmedKey || undefined,
          apiSecret: trimmedSec || undefined,
          apiBaseUrl: exchange === 'binance' ? apiBaseUrl.trim() : '',
          persistInVault: rememberInVault,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        const verifiedBalance = typeof data.accountBalanceUsdt === 'number' ? data.accountBalanceUsdt : 0;
        setTestResult({
          success: true,
          message: data.message,
          latency: data.pingLatencyMs,
          balance: verifiedBalance,
        });

        onSaveConfig({
          exchange,
          apiKey: '',
          apiSecret: '',
          maskedApiKey: trimmedKey
            ? trimmedKey.length > 10
              ? `${trimmedKey.slice(0, 6)}...${trimmedKey.slice(-4)}`
              : `${trimmedKey.slice(0, 3)}***`
            : config.maskedApiKey || '',
          hasApiKey: true,
          hasApiSecret: true,
          apiBaseUrl: exchange === 'binance' ? apiBaseUrl.trim() : '',
          isTestnet: false,
          isConnected: true,
          balanceUsdt: verifiedBalance,
          lastSyncTime: new Date().toLocaleTimeString(),
        });

        setApiKey('');
        setApiSecret('');

        if (onSwitchToReal) {
          onSwitchToReal();
        }
      } else {
        if (data.geoRestricted) {
          setShowRelayHelp(true);
        }
        setTestResult({
          success: false,
          geoRestricted: Boolean(data.geoRestricted),
          message: data.message || 'No se pudo verificar la API Key con el broker. Revisa tus credenciales y permisos.',
        });
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err?.message || 'Error de red al verificar credenciales con el broker.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await apiFetch('/api/save-account-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: '', apiSecret: '', apiBaseUrl: '', isConnected: false }),
      });
    } catch {}
    onSaveConfig({
      apiKey: '',
      apiSecret: '',
      maskedApiKey: '',
      hasApiKey: false,
      hasApiSecret: false,
      apiBaseUrl: '',
      isConnected: false,
      isTestnet: false,
    });
    setApiKey('');
    setApiSecret('');
    setApiBaseUrl('');
    setTestResult(null);
    setView('hub');
  };

  const handleCopyWorker = () => {
    navigator.clipboard.writeText(EU_RELAY_SNIPPET).catch(() => {});
    setCopiedWorker(true);
    setTimeout(() => setCopiedWorker(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none overflow-y-auto">
      <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl w-full max-w-2xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.75)] animate-fadeIn my-auto">
        {view === 'hub' ? (
          <>
            {/* TradingView-style Broker Selector Hub */}
            <div className="px-6 py-4 border-b border-[#2a2e39] flex items-center justify-between bg-[#131722]">
              <div className="flex items-center gap-2.5">
                <Wifi className="w-4 h-4 text-[#00e676]" />
                <h3 className="font-bold text-base text-white">
                  Operar con su Broker Real
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-[#00e676] border border-emerald-500/30">
                  100% MAINNET REAL
                </span>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#2a2e39] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Search & Direct Wallet Option */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={brokerFilter}
                    onChange={(e) => setBrokerFilter(e.target.value)}
                    placeholder="Buscar broker (Binance, MEXC, Gate.io...)"
                    className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                  />
                </div>
                {onOpenWallet && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWallet();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-[#00e676] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>Depositar On-Chain (TXID)</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Broker Grid matching TradingView layout */}
              <div>
                <div className="text-xs font-bold text-slate-300 mb-3">
                  Selecciona tu Broker para sincronizar saldo y ejecutar en tiempo real
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredBrokers.map((broker) => {
                    const isCurrentlyConnected = config.isConnected && config.exchange === broker.id;
                    return (
                      <button
                        key={broker.id}
                        type="button"
                        onClick={() => {
                          setExchange(broker.id);
                          setTestResult(null);
                          setView('connect');
                        }}
                        className={`group relative p-4 rounded-xl border text-left transition flex flex-col justify-between gap-3 bg-[#1e222d] hover:bg-[#242938] ${
                          isCurrentlyConnected
                            ? 'border-[#00e676]/60 ring-1 ring-[#00e676]/30'
                            : 'border-[#2a2e39] hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-11 h-11 rounded-xl bg-gradient-to-br ${broker.accent} font-black text-sm flex items-center justify-center shadow-md`}
                            >
                              {broker.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-sm text-white group-hover:text-sky-300 transition">
                                  {broker.name}
                                </span>
                                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${broker.badgeColor}`}>
                                  {broker.badge}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5">{broker.endpoint}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 text-xs font-bold text-amber-400">
                            <Star className="w-3.5 h-3.5 fill-amber-400" />
                            <span>{broker.rating}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#2a2e39]">
                          <span className="text-slate-400">{broker.note}</span>
                          <span className="font-bold text-sky-400 group-hover:translate-x-0.5 transition">
                            {isCurrentlyConnected ? 'Conectado ✓' : 'Conectar →'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0b0e14] border border-[#2a2e39] flex items-center gap-2.5 text-xs text-slate-400">
                <Lock className="w-4 h-4 text-[#00e676] shrink-0" />
                <span>
                  Tus llaves API nunca se guardan en el navegador: el servidor cifra tu <strong className="text-slate-200">API Secret</strong> en bóveda protegida y firma cada orden en vivo con HMAC SHA-256.
                </span>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Sleek TradingView-style Connect Broker Card */}
            <div className="px-6 py-4 border-b border-[#2a2e39] flex items-center justify-between bg-[#131722]">
              <button
                type="button"
                onClick={() => {
                  setTestResult(null);
                  setView('hub');
                }}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white transition"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Cambiar Broker</span>
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#2a2e39] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Broker Identity Header matching screenshot */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#2a2e39]">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${activeBroker.accent} font-black text-base flex items-center justify-center shadow-lg`}
                  >
                    {activeBroker.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-extrabold text-white">{activeBroker.name}</h3>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${activeBroker.badgeColor}`}>
                        {activeBroker.badge}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                      <span className="flex items-center gap-1 text-amber-400 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        {activeBroker.rating}
                      </span>
                      <a
                        href={activeBroker.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:underline flex items-center gap-1"
                      >
                        <span>Crear o gestionar API Key</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Live Verified Balance Pill */}
                <div className="text-right">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Saldo Verificado</div>
                  <div className="text-sm font-mono font-extrabold text-[#00e676]">
                    ${config.balanceUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
                  </div>
                </div>
              </div>

              {/* Existing Encrypted Vault Notice if keys are stored */}
              {config.hasApiKey && config.hasApiSecret && config.exchange === exchange && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#00e676] shrink-0" />
                    <span>
                      Credenciales guardadas en bóveda del servidor:{' '}
                      <strong className="font-mono text-white">{config.maskedApiKey}</strong>
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-[#00e676]">
                    {config.isConnected ? 'ACTIVA' : 'GUARDADA'}
                  </span>
                </div>
              )}

              {/* API Key & Secret Inputs */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    API Key de {activeBroker.name}
                  </label>
                  <input
                    type="text"
                    placeholder={config.maskedApiKey ? `Actual: ${config.maskedApiKey} (pega nueva si deseas reemplazar)` : 'Pega tu API Key oficial...'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    API Secret (Cifrado en Bóveda del Servidor)
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••••••••••••••••••••••••••"
                    value={apiSecret}
                    onChange={(e) => setApiSecret(e.target.value)}
                    className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                {exchange === 'binance' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-sky-400" />
                        <span>URL Relay HTTPS para Binance Global (Opcional)</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowRelayHelp(!showRelayHelp)}
                        className="text-[11px] text-sky-400 hover:underline font-mono"
                      >
                        {showRelayHelp ? 'Ocultar guía' : '¿Error regional 451?'}
                      </button>
                    </div>
                    <input
                      type="url"
                      placeholder="https://tu-relay-europa.workers.dev"
                      value={apiBaseUrl}
                      onChange={(e) => setApiBaseUrl(e.target.value)}
                      className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                )}
              </div>

              {exchange === 'binance' && showRelayHelp && (
                <div className="p-3.5 bg-sky-950/30 border border-sky-500/30 rounded-xl space-y-2 text-[11px] text-slate-300">
                  <div className="font-bold text-sky-300 flex items-center justify-between">
                    <span>Bloqueo geográfico de Binance.com en EE. UU. (HTTP 451)</span>
                    <button
                      type="button"
                      onClick={handleCopyWorker}
                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/30 font-mono text-[10px] flex items-center gap-1"
                    >
                      {copiedWorker ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedWorker ? 'Copiado' : 'Copiar Relay EU'}</span>
                    </button>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Tu API de Binance funciona bien; la restricción es por la región de este servidor (us-west2). Puedes usar <strong className="text-emerald-300">MEXC Global / Gate.io</strong> directamente desde "Cambiar Broker", depositar por <strong className="text-amber-300">TXID en Billetera</strong>, o pegar un relay fijado en Europa (fra1):
                  </p>
                  <pre className="p-2 rounded-lg bg-[#0b0e14] border border-[#2a2e39] text-[10px] font-mono text-sky-300 overflow-x-auto">
                    {EU_RELAY_SNIPPET}
                  </pre>
                </div>
              )}

              {/* Remember Connection Toggle */}
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#1e222d] border border-[#2a2e39] text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberInVault}
                  onChange={(e) => setRememberInVault(e.target.checked)}
                  className="accent-sky-500 rounded w-4 h-4 shrink-0"
                />
                <span>Mantener conexión del broker guardada en la bóveda del servidor</span>
              </label>

              {/* Primary CTA like TradingView Conectar Button */}
              <button
                id="test-api-btn"
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="w-full py-3 rounded-xl bg-white hover:bg-slate-100 text-[#131722] font-extrabold text-sm transition flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
              >
                {testing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Wifi className="w-4 h-4" />
                )}
                <span>{testing ? 'Verificando y sincronizando en vivo...' : `Conectar ${activeBroker.name}`}</span>
              </button>

              {testResult && (
                <div
                  className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 animate-fadeIn ${
                    testResult.success
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {testResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 space-y-1.5">
                    <p className="font-bold text-white leading-tight">{testResult.message}</p>
                    {testResult.latency !== undefined && (
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 border-t border-slate-800/60 pt-1.5">
                        <span>Latencia: <strong className="text-emerald-400">{testResult.latency}ms</strong></span>
                        <span>Balance Real: <strong className="text-amber-400">${(testResult.balance ?? 0).toLocaleString()} USDT</strong></span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#2a2e39] text-xs">
                {config.isConnected ? (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="text-rose-400 hover:underline font-bold"
                  >
                    Desconectar Broker
                  </button>
                ) : (
                  <span className="text-slate-500">Al conectar aceptas operar bajo responsabilidad de cuenta real.</span>
                )}
                {onOpenWallet && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWallet();
                    }}
                    className="text-[#00e676] hover:underline font-bold flex items-center gap-1"
                  >
                    <span>Depositar TXID</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
