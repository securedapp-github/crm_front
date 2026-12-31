import { Link } from 'react-router-dom'
import logo from '../assets/securedapp-logo.png'
import {
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Quote,
  Users,
  Lock
} from 'lucide-react'

export default function Signup() {
  return (
    <main className="relative min-h-[calc(100vh-68px)] flex items-center justify-center bg-[#fafbfe] bg-grid-pattern px-4 py-8 sm:py-12 overflow-hidden">
      {/* Glow backgrounds */}
      <div className="absolute top-[10%] left-[10%] w-[35rem] h-[35rem] rounded-full bg-emerald-200/20 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[10%] right-[10%] w-[35rem] h-[35rem] rounded-full bg-blue-200/15 blur-[100px] pointer-events-none" />

      <div className="relative w-full max-w-5xl bg-white/80 border border-white/10 rounded-3xl shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_40px_-10px_rgba(0,0,0,0.08)] overflow-hidden backdrop-blur-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">

          {/* Left Brand Panel */}
          <aside className="hidden lg:flex lg:col-span-6 bg-slate-950 p-8 sm:p-12 flex-col justify-between text-white relative lg:border-r lg:border-slate-800">
            <div className="absolute top-[20%] right-[-10%] w-[25rem] h-[25rem] rounded-full blur-[80px] pointer-events-none animate-pulse-glow bg-emerald-500/15" />

            <div className="relative z-10 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 shadow-sm backdrop-blur-sm overflow-hidden flex items-center justify-start">
                <img src={logo} alt="SecuredApp Logo" className="h-7 w-20 max-w-none object-cover object-left" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Enterprise Secured</span>
            </div>

            <div className="relative z-10 my-10 space-y-6 w-full text-left">
              <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-6 shadow-xl backdrop-blur-sm relative overflow-hidden">
                <Quote className="h-8 w-8 text-emerald-500/80 opacity-70 mb-3" />
                <blockquote className="text-sm sm:text-base font-medium leading-relaxed text-slate-100">
                  “Centralized Google Workspace sign-in ensures every team member accesses pipelines with{' '}
                  <span className="text-sky-400 font-semibold">verified corporate identity</span> and{' '}
                  <span className="text-emerald-400 font-semibold">zero password overhead.</span>”
                </blockquote>
              </div>

              <div className="space-y-3 text-slate-300">
                <div className="flex items-center gap-4 bg-slate-900/30 border border-slate-800/40 rounded-xl p-3.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  <div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 shrink-0">
                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  </div>
                  <span className="text-xs sm:text-sm text-slate-300 font-medium">Google Workspace Sign-In Only</span>
                </div>

                <div className="flex items-center gap-4 bg-slate-900/30 border border-slate-800/40 rounded-xl p-3.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  <div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-blue-500/10 border border-blue-500/30 shrink-0">
                    <Users className="h-5 w-5 text-blue-400" />
                  </div>
                  <span className="text-xs sm:text-sm text-slate-300 font-medium">Administrator-provisioned team access</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 text-[10px] text-slate-500 flex items-center justify-between">
              <span>SecureCRM v1.2</span>
              <a href="https://securedapp.io" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition">securedapp.io</a>
            </div>
          </aside>

          {/* Right Provisioning Notice Panel */}
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center text-left">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-4">
              <Lock className="h-3 w-3" />
              SSO Enforcement
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
              Google Workspace <span className="text-emerald-600">Sign-In Only</span>
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-3 leading-relaxed">
              Self-service password registration is disabled. Accounts are provisioned by your administrator.
            </p>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 space-y-3 text-xs text-slate-600 leading-relaxed">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-800">How to get access</p>
                  <p className="mt-1">
                    Ask your CRM or HR administrator to add your corporate Google email in the employee directory with the required portal roles. Once provisioned, sign in directly with Google.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7">
              <Link
                to="/login"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 px-5 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-emerald-100 hover:bg-emerald-700 hover:shadow-xl transition duration-300"
              >
                <span>Continue to Google Sign-In</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

        </div>
      </div>
    </main>
  )
}
