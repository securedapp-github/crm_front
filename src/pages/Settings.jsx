import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { permanentLogout } from '../api/auth'
import { ROLE_LABELS, parseRoles } from '../hooks/useCurrentUser'
import { useToast } from '../components/ToastProvider'
import Modal from '../components/Modal'
import {
  Shield,
  ShieldCheck,
  User as UserIcon,
  AlertTriangle,
  ExternalLink
} from 'lucide-react'

export default function Settings() {
    const navigate = useNavigate()
    const location = useLocation()
    const { show } = useToast()

    // Parse query params to set initial tab
    const queryParams = new URLSearchParams(location.search)
    const initialTab = queryParams.get('tab') || 'account'

    const [activeTab, setActiveTab] = useState(initialTab === 'api' ? 'account' : initialTab)
    const [showFirstConfirm, setShowFirstConfirm] = useState(false)
    const [showSecondConfirm, setShowSecondConfirm] = useState(false)
    const [loading, setLoading] = useState(false)

    const [user, setUser] = useState(null)

    useEffect(() => {
        const userData = JSON.parse(localStorage.getItem('user') || '{}')
        setUser(userData)
    }, [])

    const handlePermanentLogout = async () => {
        setLoading(true)
        try {
            await permanentLogout()
            show('Account permanently deleted', 'success')
            localStorage.removeItem('user')
            window.dispatchEvent(new Event('auth:changed'))
            navigate('/')
        } catch (error) {
            console.error(error)
            show(error.response?.data?.message || 'Failed to delete account', 'error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
            <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Settings</h1>
                <p className="text-slate-500 text-xs sm:text-sm mt-1">Manage your account profile, Google SSO status, and security preferences.</p>
            </div>

            <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
                {/* Navigation Tabs */}
                <div className="flex border-b border-slate-200 overflow-x-auto">
                    <button
                      onClick={() => setActiveTab('account')}
                      className={`flex items-center gap-2 px-6 py-4 text-xs font-bold transition-colors whitespace-nowrap ${activeTab === 'account' ? 'border-b-2 border-indigo-600 text-indigo-700 bg-indigo-50/40' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
                    >
                        <UserIcon className="w-4 h-4" /> Account Profile
                    </button>
                    <button
                      onClick={() => setActiveTab('security')}
                      className={`flex items-center gap-2 px-6 py-4 text-xs font-bold transition-colors whitespace-nowrap ${activeTab === 'security' ? 'border-b-2 border-indigo-600 text-indigo-700 bg-indigo-50/40' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
                    >
                        <Shield className="w-4 h-4" /> Security
                    </button>
                    <button
                      onClick={() => setActiveTab('danger')}
                      className={`flex items-center gap-2 px-6 py-4 text-xs font-bold transition-colors whitespace-nowrap ${activeTab === 'danger' ? 'border-b-2 border-rose-600 text-rose-700 bg-rose-50/40' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
                    >
                        <AlertTriangle className="w-4 h-4" /> Danger Zone
                    </button>
                </div>

                <div className="p-5 sm:p-8">
                    {/* Account Tab */}
                    {activeTab === 'account' && (
                        <div className="space-y-6 animate-fade-in">
                            <div>
                                <h2 className="text-base font-bold text-slate-900 mb-4">Profile Information</h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-600 mb-1">Full Name</label>
                                        <input type="text" readOnly value={user?.name || ''} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-700 focus:outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-600 mb-1">Email Address</label>
                                        <input type="email" readOnly value={user?.email || ''} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-700 focus:outline-none" />
                                    </div>
                                </div>
                                <div className="mt-5">
                                    <label className="block text-xs font-bold text-slate-600 mb-2">Account Role &amp; Permissions</label>
                                    <div className="flex flex-wrap gap-2">
                                        {(parseRoles(user?.role).length ? parseRoles(user?.role) : ['user']).map(roleName => {
                                            const label = ROLE_LABELS[roleName] || roleName;
                                            const style = roleName === 'admin'
                                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                                : 'bg-emerald-50 border-emerald-200 text-emerald-700';
                                            return (
                                                <span key={roleName} className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-bold tracking-wide uppercase ${style}`}>
                                                    {label}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Security Tab */}
                    {activeTab === 'security' && (
                        <div className="max-w-xl animate-fade-in space-y-5">
                            <div>
                                <h2 className="text-base font-bold text-slate-900 mb-1">Google Workspace Single Sign-On</h2>
                                <p className="text-xs text-slate-500">Authentication is secured exclusively through verified Google Sign-In.</p>
                            </div>

                            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 flex items-start gap-3.5">
                                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                                    <ShieldCheck className="w-5 h-5" />
                                </div>
                                <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
                                    <div className="font-bold text-slate-900">Google SSO Active</div>
                                    <p>
                                        CRM passwords have been disabled across the platform. Your session is verified using your Google account
                                        {user?.email ? (
                                            <> (<strong className="text-slate-800">{user.email}</strong>)</>
                                        ) : null}.
                                    </p>
                                    <p>
                                        To manage 2-step verification, recovery options, or passkeys, update your security settings directly in your Google Account.
                                    </p>
                                    <a
                                        href="https://myaccount.google.com/security"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 font-bold text-emerald-700 hover:text-emerald-800 hover:underline pt-1"
                                    >
                                        <span>Manage Google Account Security</span>
                                        <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Danger Zone Tab */}
                    {activeTab === 'danger' && (
                        <div className="animate-fade-in">
                            <h2 className="text-base font-bold text-slate-900 mb-4">Danger Zone</h2>
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 bg-rose-50/50 border border-rose-100 rounded-2xl gap-4">
                                <div>
                                    <h3 className="font-bold text-xs text-rose-900">Permanent Logout &amp; Account Deletion</h3>
                                    <p className="text-xs text-rose-700/80 mt-1 max-w-lg">
                                        This will permanently delete your account and remove all your data from the database.
                                        This action cannot be undone.
                                    </p>
                                </div>
                                <button
                                    onClick={() => setShowFirstConfirm(true)}
                                    className="shrink-0 px-4 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl hover:bg-rose-700 transition-all cursor-pointer"
                                >
                                    Delete Account
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* First Confirmation Modal */}
            <Modal
                open={showFirstConfirm}
                onClose={() => setShowFirstConfirm(false)}
                title="Are you sure?"
                actions={
                    <>
                        <button
                            onClick={() => setShowFirstConfirm(false)}
                            className="px-4 py-2 text-slate-700 font-bold text-xs hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={() => {
                                setShowFirstConfirm(false)
                                setShowSecondConfirm(true)
                            }}
                            className="px-4 py-2 bg-rose-600 text-white font-bold text-xs rounded-xl hover:bg-rose-700 transition-colors cursor-pointer"
                        >
                            Continue
                        </button>
                    </>
                }
            >
                <div>
                    <p className="text-xs text-slate-600 mb-6">
                        You are about to permanently delete your account. This action is irreversible.
                    </p>
                </div>
            </Modal>

            {/* Second Confirmation Modal */}
            <Modal
                open={showSecondConfirm}
                onClose={() => setShowSecondConfirm(false)}
                title="Final Confirmation"
                actions={
                    <>
                        <button
                            onClick={() => setShowSecondConfirm(false)}
                            className="px-4 py-2 text-slate-700 font-bold text-xs hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handlePermanentLogout}
                            disabled={loading}
                            className="px-4 py-2 bg-rose-600 text-white font-bold text-xs rounded-xl hover:bg-rose-700 disabled:opacity-50 flex items-center gap-2 transition-colors cursor-pointer"
                        >
                            {loading ? 'Deleting...' : 'Yes, Delete My Account'}
                        </button>
                    </>
                }
            >
                <div>
                    <div className="flex items-center gap-3 text-rose-600 mb-4">
                        <AlertTriangle className="w-5 h-5" />
                        <span className="font-bold text-xs">Last Warning</span>
                    </div>
                    <p className="text-xs text-slate-600 mb-6">
                        Please confirm one last time. This will <strong>immediately delete your account</strong> and you will be logged out.
                    </p>
                </div>
            </Modal>
        </div>
    )
}
