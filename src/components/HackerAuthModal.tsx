import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldCheck,
  Terminal,
  Lock,
  Fingerprint,
  Cpu,
  CheckCircle2,
  ArrowRight,
  Globe2,
  KeyRound,
  Eye,
  EyeOff,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

interface HackerAuthModalProps {
  isOpen: boolean;
  isInitialized: boolean;
  hasEnvOverride?: boolean;
  onSuccess: (userData: { username: string; clearanceLevel: string; node: string }) => void;
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: 'Sin contraseña', color: 'bg-slate-700' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: 'Débil (mín. 8 caracteres)', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Aceptable', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Fuerte', color: 'bg-cyan-400' };
  return { score: 4, label: 'Blindada (Nivel Bóveda)', color: 'bg-[#00e676]' };
}

export const HackerAuthModal: React.FC<HackerAuthModalProps> = ({
  isOpen,
  isInitialized,
  hasEnvOverride = false,
  onSuccess,
}) => {
  const [step, setStep] = useState<'form' | 'verifying' | 'success'>('form');
  const [traderName, setTraderName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedNode, setSelectedNode] = useState('FRANKFURT_FR2_INSTITUTIONAL');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [showSecret, setShowSecret] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState<number>(0);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setInterval(() => {
      setCooldownSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldownSec]);

  useEffect(() => {
    if (isOpen) {
      setStep('form');
      setErrorMsg(null);
    }
  }, [isOpen, isInitialized]);

  if (!isOpen) return null;

  const isSetupMode = !isInitialized && !hasEnvOverride;
  const strength = getPasswordStrength(password);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (cooldownSec > 0) return;

    const cleanUser = traderName.trim();
    if (isSetupMode) {
      if (cleanUser.length < 3) {
        setErrorMsg('El alias de trader debe tener al menos 3 caracteres.');
        return;
      }
      if (password.length < 8) {
        setErrorMsg('La contraseña maestra debe tener mínimo 8 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Las contraseñas no coinciden.');
        return;
      }
    } else if (!password) {
      setErrorMsg('Ingresa tu contraseña maestra para desbloquear la sesión.');
      return;
    }

    setStep('verifying');

    try {
      const endpoint = isSetupMode ? '/api/auth/setup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'GainzAlgo',
        },
        body: JSON.stringify({
          username: cleanUser || undefined,
          password,
          node: selectedNode,
          keepLoggedIn,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.user) {
        if (typeof data.retryAfterSec === 'number' && data.retryAfterSec > 0) {
          setCooldownSec(data.retryAfterSec);
        }
        setStep('form');
        setErrorMsg(data.message || 'Autenticación rechazada por el servidor.');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      setStep('success');

      setTimeout(() => {
        onSuccess({
          username: data.user.username,
          clearanceLevel: data.user.clearanceLevel,
          node: data.user.node || selectedNode,
        });
      }, 700);
    } catch {
      setStep('form');
      setErrorMsg('Error de conexión con el servidor de seguridad.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/92 backdrop-blur-xl select-none overflow-y-auto">
      <div className="relative z-10 w-full max-w-lg bg-[#070a0f] border-2 border-[#00e676]/40 rounded-2xl shadow-[0_0_50px_rgba(0,230,118,0.18)] overflow-hidden my-auto">
        {/* Top Header Bar */}
        <div className="bg-[#090d14] px-5 py-4 border-b border-[#00e676]/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-[#00e676] animate-pulse" />
            <Terminal className="w-4 h-4 text-[#00e676]" />
            <span className="font-mono font-extrabold text-xs sm:text-sm text-[#00e676] tracking-wider">
              GAINZALGO V2 // BÓVEDA SEGURA
            </span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#00e676]/10 text-[#00e676] border border-[#00e676]/30 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            SCRYPT + HTTPONLY
          </span>
        </div>

        <div className="p-6 space-y-5">
          {step === 'form' && (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div className="text-center space-y-1.5">
                <div className="inline-flex p-3 rounded-2xl bg-[#00e676]/10 text-[#00e676] border border-[#00e676]/30 mb-1">
                  {isSetupMode ? <Cpu className="w-7 h-7" /> : <Lock className="w-7 h-7" />}
                </div>
                <h2 className="text-base sm:text-lg font-black font-mono text-white tracking-wide">
                  {isSetupMode
                    ? 'CREAR CONTRASEÑA MAESTRA (PRIMER ACCESO)'
                    : 'AUTENTICACIÓN PROTEGIDA DE BÓVEDA REAL'}
                </h2>
                <p className="text-xs text-slate-400 font-mono leading-relaxed">
                  {isSetupMode
                    ? 'Configura tu usuario y contraseña maestra cifrada con Scrypt. Tu sesión quedará guardada de forma segura hasta que decidas cerrar sesión.'
                    : 'Verifica tu identidad para desbloquear tu saldo, wallets y ejecución en tiempo real.'}
                </p>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-mono flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div>{errorMsg}</div>
                    {cooldownSec > 0 && (
                      <div className="text-[11px] text-rose-300 mt-1 font-bold">
                        Bloqueo temporal activo: {cooldownSec}s restantes
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Trader Alias */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-slate-300 uppercase flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#00e676]" />
                  <span>
                    {isSetupMode
                      ? 'Identificador de Trader (Alias)'
                      : 'Identificador de Trader (Opcional si usas clave de entorno)'}
                  </span>
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  value={traderName}
                  onChange={(e) => setTraderName(e.target.value)}
                  placeholder="Ej. Erick_TraderPro"
                  className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-[#00e676] placeholder-slate-600 focus:outline-none focus:border-[#00e676]"
                  required={isSetupMode}
                />
              </div>

              {/* Master Password */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-slate-300 uppercase flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#00e676]" />
                  <span>Contraseña Maestra Cifrada</span>
                </label>
                <div className="relative">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSetupMode ? 'Mínimo 8 caracteres (letras + números + símbolos)' : 'Ingresa tu contraseña maestra'}
                    className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 pr-10 focus:outline-none focus:border-[#00e676]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {isSetupMode && password.length > 0 && (
                  <div className="space-y-1 pt-0.5">
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((lvl) => (
                        <div
                          key={lvl}
                          className={`h-1 rounded-full transition-all ${
                            strength.score >= lvl ? strength.color : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      Seguridad: <strong className="text-slate-200">{strength.label}</strong>
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password on Setup */}
              {isSetupMode && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-slate-300 uppercase flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#00e676]" />
                    <span>Confirmar Contraseña Maestra</span>
                  </label>
                  <input
                    type={showSecret ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite la contraseña maestra"
                    className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-[#00e676]"
                    required
                  />
                </div>
              )}

              {/* Execution Node selector */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-slate-300 uppercase flex items-center gap-1.5">
                  <Globe2 className="w-3.5 h-3.5 text-[#00e676]" />
                  <span>Nodo de Ejecución en Tiempo Real</span>
                </label>
                <select
                  value={selectedNode}
                  onChange={(e) => setSelectedNode(e.target.value)}
                  className="w-full bg-[#090d14] border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-[#00e676]"
                >
                  <option value="FRANKFURT_FR2_INSTITUTIONAL">Frankfurt (FR2) - Europe Low Latency</option>
                  <option value="NEW_YORK_NY4_INSTITUTIONAL">New York (NY4) - US East Direct</option>
                  <option value="LONDON_LD4_INSTITUTIONAL">London (LD4) - Global Bridge</option>
                  <option value="TOKYO_TY3_INSTITUTIONAL">Tokyo (TY3) - APAC Direct</option>
                </select>
              </div>

              {/* Persistent Session Checkbox */}
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#090d14] border border-slate-800/90 text-xs text-slate-300 cursor-pointer hover:border-[#00e676]/40 transition">
                <input
                  type="checkbox"
                  checked={keepLoggedIn}
                  onChange={(e) => setKeepLoggedIn(e.target.checked)}
                  className="accent-[#00e676] rounded w-4 h-4 shrink-0"
                />
                <span className="leading-snug font-mono text-[11px]">
                  Mantener sesión segura guardada hasta que yo pulse <strong>Cerrar Sesión</strong>
                </span>
              </label>

              {/* Submit Button */}
              <button
                type="submit"
                id="hacker-login-submit"
                disabled={cooldownSec > 0}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#00e676] to-emerald-500 hover:from-[#00c853] hover:to-emerald-400 text-black font-extrabold text-xs font-mono tracking-widest shadow-[0_0_25px_rgba(0,230,118,0.25)] transition flex items-center justify-center gap-2 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>
                  {isSetupMode ? 'BLINDAR BÓVEDA Y ENTRAR' : 'DESBLOQUEAR TERMINAL EN VIVO'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {step === 'verifying' && (
            <div className="py-12 text-center space-y-4">
              <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-[#00e676] animate-ping opacity-75" />
                <RefreshCw className="w-10 h-10 text-[#00e676] animate-spin" />
              </div>
              <div className="space-y-1 font-mono">
                <div className="text-sm font-bold text-white tracking-widest">
                  VERIFICANDO HASH SCRYPT EN SERVIDOR...
                </div>
                <div className="text-xs text-[#00e676]">
                  Emitiendo cookie HttpOnly segura y canal WebSocket en tiempo real
                </div>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="py-12 text-center space-y-4 font-mono">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#00e676]/20 border border-[#00e676] flex items-center justify-center text-[#00e676]">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <div className="text-base font-extrabold text-[#00e676]">
                  SESIÓN SEGURA ACTIVA
                </div>
                <div className="text-xs text-slate-400">
                  Sincronizando saldo real, posiciones y mercado en vivo...
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#090d14] px-5 py-3 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Fingerprint className="w-3.5 h-3.5 text-[#00e676]" />
            <span>Anti-CSRF · Anti-BruteForce · AES-256-GCM</span>
          </span>
          <span className="text-[#00e676]">LIVE WSS</span>
        </div>
      </div>
    </div>
  );
};
