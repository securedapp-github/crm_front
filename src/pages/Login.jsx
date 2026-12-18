import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getGoogleAuthConfig, loginWithGoogle } from '../api/auth'
import { getLandingPath, isAdminUser } from '../hooks/useCurrentUser'
import logo from '../assets/securedapp-logo.png'
import {
  TrendingUp,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Loader2,
  Lock
} from 'lucide-react'

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

export default function Login() {
  const navigate = useNavigate()
  const [mode, setMode] = useState('sales') // 'admin' | 'sales'
  const modeRef = useRef(mode)
  modeRef.current = mode

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
  const [clientId, setClientId] = useState(envClientId)
  const [configLoading, setConfigLoading] = useState(!envClientId)
  const [configChecked, setConfigChecked] = useState(Boolean(envClientId))

  const [gsiReady, setGsiReady] = useState(() => Boolean(typeof window !== 'undefined' && window.google?.accounts?.id))
  const [gsiLoadError, setGsiLoadError] = useState('')

  const buttonContainerRef = useRef(null)

  // Resolve Google Client ID from env or backend /api/auth/google-config
  useEffect(() => {
    if (envClientId) {
      setClientId(envClientId)
      setConfigLoading(false)
      setConfigChecked(true)
      return
    }

    let active = true
    setConfigLoading(true)
    getGoogleAuthConfig()
      .then((res) => {
        if (!active) return
        const resolved = (res.data?.clientId || '').trim()
        const enabled = res.data?.enabled !== false && Boolean(resolved)
        setClientId(enabled ? resolved : '')
      })
      .catch(() => {
        if (!active) return
        setClientId('')
      })
      .finally(() => {
        if (!active) return
        setConfigLoading(false)
        setConfigChecked(true)
      })

    return () => {
      active = false
    }
  }, [envClientId])

  // Wait for / load Google Identity Services script gracefully
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.google?.accounts?.id) {
      setGsiReady(true)
      setGsiLoadError('')
      return
    }

    let active = true
    let pollTimer = null
    let timeoutTimer = null

    const markReady = () => {
      if (!active) return false
      if (window.google?.accounts?.id) {
        setGsiReady(true)
        setGsiLoadError('')
        return true
      }
      return false
    }

    let scriptEl = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`)
    if (!scriptEl) {
      scriptEl = document.createElement('script')
      scriptEl.src = GSI_SCRIPT_SRC
      scriptEl.async = true
      scriptEl.defer = true
      document.head.appendChild(scriptEl)
    }

    const handleLoad = () => {
      markReady()
    }

    const handleError = () => {
      if (!active) return
      setGsiLoadError('Unable to load Google Sign-In script. Please check your network or browser privacy settings.')
    }

    scriptEl.addEventListener('load', handleLoad)
    scriptEl.addEventListener('error', handleError)

    pollTimer = window.setInterval(() => {
      if (markReady()) {
        window.clearInterval(pollTimer)
        pollTimer = null
      }
    }, 150)

    timeoutTimer = window.setTimeout(() => {
      if (pollTimer) {
        window.clearInterval(pollTimer)
        pollTimer = null
      }
      if (active && !window.google?.accounts?.id) {
        setGsiLoadError('Google Sign-In is taking too long to initialize. Please refresh the page or check network access.')
      }
    }, 12000)

    return () => {
      active = false
      scriptEl.removeEventListener('load', handleLoad)
      scriptEl.removeEventListener('error', handleError)
      if (pollTimer) window.clearInterval(pollTimer)
      if (timeoutTimer) window.clearTimeout(timeoutTimer)
    }
  }, [])

  const handleGoogleCredential = useCallback(async (response) => {
    const activeMode = modeRef.current
    const panelType = activeMode === 'admin' ? 'admin' : 'team'

    if (!response?.credential) {
      setError('Google sign-in did not return a valid credential. Please try again.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const res = await loginWithGoogle({
        credential: response.credential,
        panelType
      })
      const user = res.data?.user
      if (!user?.id) throw new Error('Invalid login response')
      if (panelType === 'admin' && !isAdminUser(user)) {
        throw new Error('Not authorized as admin. Please use Team Login.')
      }
      localStorage.setItem('user', JSON.stringify(user))
      window.dispatchEvent(new Event('auth:changed'))
      navigate(panelType === 'admin' ? '/dashboard' : getLandingPath(user))
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || err.message || 'Google sign-in failed.')
    } finally {
      setLoading(false)
    }
  }, [navigate])

  // Render Google Sign-In button once GSI & clientId are ready (and re-render cleanly on mode switch)
  useEffect(() => {
    if (!gsiReady || !clientId || !buttonContainerRef.current) return
    const googleId = window.google?.accounts?.id
    if (!googleId) return

    const container = buttonContainerRef.current
    container.innerHTML = ''

    const width = Math.min(360, Math.max(240, container.offsetWidth || 320))
    googleId.initialize({
      client_id: clientId,
      callback: handleGoogleCredential,
      ux_mode: 'popup'
    })
    googleId.renderButton(container, {
      theme: 'outline',
      size: 'large',
      type: 'standard',
      shape: 'pill',
      text: 'signin_with',
      logo_alignment: 'left',
      width
    })
  }, [gsiReady, clientId, mode, handleGoogleCredential])

  const handleModeChange = (newMode) => {
    setError('')
    setMode(newMode)
  }

  const isConfigured = Boolean(clientId)

  return (
    <main className="relative min-h-[calc(100vh-68px)] flex items-center justify-center bg-[#fafbfe] bg-grid-pattern px-4 py-8 sm:py-12 overflow-hidden">
      {/* Glow backgrounds */}
      <div className={`absolute top-[10%] left-[10%] w-[35rem] h-[35rem] rounded-full ${mode === 'admin' ? 'bg-blue-200/20' : 'bg-emerald-200/20'} blur-[100px] pointer-events-none`} />
      <div className={`absolute bottom-[10%] right-[10%] w-[35rem] h-[35rem] rounded-full ${mode === 'admin' ? 'bg-blue-200/10' : 'bg-emerald-200/10'} blur-[100px] pointer-events-none`} />

      {/* Main Glass Card container */}
      <div className="relative w-full max-w-5xl bg-white/80 border border-white/10 rounded-3xl shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_40px_-10px_rgba(0,0,0,0.08)] overflow-hidden backdrop-blur-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12">

          {/* Left Auth Column */}
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight flex items-center gap-1.5">
              <span>Secure</span>
              <span className={mode === 'admin' ? 'text-blue-600' : 'text-emerald-600'}>CRM</span>
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-2">
              Sign in with your organization Google account to access your workspace panel.
            </p>

            {/* Toggle Mode Tab */}
            <div className="mt-8 mb-6 bg-slate-100/80 p-1.5 rounded-2xl flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleModeChange('sales')}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                  mode === 'sales'
                    ? 'bg-white text-emerald-600 shadow-[0_2px_8px_rgba(16,185,129,0.12)] border border-emerald-100/50'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Team Login
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('admin')}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                  mode === 'admin'
                    ? 'bg-white text-blue-600 shadow-[0_2px_8px_rgba(37,99,235,0.12)] border border-blue-100/50'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Admin Login
              </button>
            </div>

            {/* Google Sign-In Card */}
            <div className={`rounded-2xl border p-6 space-y-5 transition-colors ${
              mode === 'admin'
                ? 'bg-blue-50/40 border-blue-100'
                : 'bg-emerald-50/40 border-emerald-100'
            }`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                    mode === 'admin'
                      ? 'bg-blue-100/80 text-blue-700'
                      : 'bg-emerald-100/80 text-emerald-700'
                  }`}>
                    <Lock className="h-3 w-3" />
                    {mode === 'admin' ? 'Admin Panel Session' : 'Team Workspace Session'}
                  </span>
                  <h3 className="text-sm font-bold text-slate-800 mt-2.5">
                    {mode === 'admin' ? 'Administrator Google Sign-In' : 'Team Member Google Sign-In'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {mode === 'admin'
                      ? 'Restricted to approved CRM administrators using their registered Google email.'
                      : 'Use your registered SecuredApp Google email to launch your team workspace.'}
                  </p>
                </div>
              </div>

              {/* Configuration Warning Banner */}
              {configChecked && !isConfigured && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800 flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-bold">Google Sign-In is not configured</div>
                    <p className="text-[11px] text-amber-700 leading-relaxed">
                      Set <code className="font-mono bg-amber-100 px-1 rounded">VITE_GOOGLE_CLIENT_ID</code> in <code className="font-mono bg-amber-100 px-1 rounded">crm_front</code> or <code className="font-mono bg-amber-100 px-1 rounded">GOOGLE_CLIENT_ID</code> on the backend server to enable login.
                    </p>
                  </div>
                </div>
              )}

              {/* GSI Script Load Error */}
              {isConfigured && gsiLoadError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200/70 p-3 text-xs text-rose-700 flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{gsiLoadError}</span>
                </div>
              )}

              {/* Auth Error Banner */}
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200/70 p-3 text-xs text-rose-600 flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Google Sign-In Button Slot */}
              {configLoading || (isConfigured && !gsiReady && !gsiLoadError) ? (
                <div className="flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-3 px-4 text-xs font-semibold text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                  <span>Preparing Google Sign-In...</span>
                </div>
              ) : isConfigured && gsiReady ? (
                <div className="relative">
                  <div
                    ref={buttonContainerRef}
                    className={`w-full flex justify-center min-h-[44px] transition-opacity ${loading ? 'opacity-50 pointer-events-none' : ''}`}
                  />
                  {loading && (
                    <div className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-slate-600">
                      <Loader2 className={`h-4 w-4 animate-spin ${mode === 'admin' ? 'text-blue-600' : 'text-emerald-600'}`} />
                      <span>{mode === 'admin' ? 'Verifying Admin Session...' : 'Connecting to Workspace...'}</span>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-500 leading-relaxed">
                Password sign-in has been retired. Need workspace access? Contact your CRM or HR administrator to register your Google email.
              </p>
            </div>
          </div>

          {/* Right Statistics Promotion Panel */}
          <div className="lg:col-span-6 bg-slate-950 relative p-8 sm:p-12 overflow-hidden flex flex-col justify-between text-left lg:border-l lg:border-slate-800">
            {/* Ambient slow rotating pulse in background */}
            <div className={`absolute top-[20%] right-[-10%] w-[25rem] h-[25rem] rounded-full blur-[80px] pointer-events-none animate-pulse-glow ${mode === 'admin' ? 'bg-blue-500/15' : 'bg-emerald-500/15'}`} />

            {/* Logo/Badge */}
            <div className="relative z-10 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 shadow-sm backdrop-blur-sm overflow-hidden flex items-center justify-start">
                <img src={logo} alt="SecuredApp Logo" className="h-7 w-20 max-w-none object-cover object-left" />
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-widest ${mode === 'admin' ? 'text-blue-400' : 'text-emerald-400'}`}>Enterprise Secured</span>
            </div>

            {/* Premium Interactive Stat Widget */}
            <div className="relative z-10 my-10 space-y-6">
              <div className="glass-premium-dark rounded-2xl p-6 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Growth Performance</span>
                  <span className={`text-[9px] font-bold ${mode === 'admin' ? 'text-blue-400 bg-blue-500/10' : 'text-emerald-400 bg-emerald-500/10'} px-2 py-0.5 rounded-full`}>Secure CRM</span>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-2xl font-black text-white">$1.2M</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Average Pipeline Value</div>
                  </div>
                  <div className="h-10 w-24 flex items-end gap-1 pb-1">
                    <span className={`flex-1 ${mode === 'admin' ? 'bg-blue-500/30' : 'bg-emerald-500/30'} rounded-sm h-[30%]`} />
                    <span className={`flex-1 ${mode === 'admin' ? 'bg-blue-500/40' : 'bg-emerald-500/40'} rounded-sm h-[50%]`} />
                    <span className={`flex-1 ${mode === 'admin' ? 'bg-blue-500/60' : 'bg-emerald-500/60'} rounded-sm h-[40%]`} />
                    <span className={`flex-1 ${mode === 'admin' ? 'bg-blue-500' : 'bg-emerald-500'} rounded-sm h-[80%]`} />
                  </div>
                </div>
              </div>

              {/* Bullet list */}
              <div className="space-y-4 text-slate-300">
                <div className="flex items-start gap-3">
                  <div className={`p-1 ${mode === 'admin' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'} rounded-md mt-0.5`}>
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Full Role Segregation</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Separate gateways for Sales agents and Board admins.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className={`p-1 ${mode === 'admin' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'} rounded-md mt-0.5`}>
                    <TrendingUp className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Google SSO Enforcement</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">Cryptographic identity verification via Google Workspace.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Citation */}
            <div className="relative z-10 text-[10px] text-slate-500 flex items-center justify-between">
              <span>SecureCRM v1.2</span>
              <a href="https://securedapp.io" target="_blank" rel="noreferrer" className={`hover:${mode === 'admin' ? 'text-blue-400' : 'text-emerald-400'} transition`}>securedapp.io</a>
            </div>
          </div>

        </div>
      </div>
    </main>
  )
}
