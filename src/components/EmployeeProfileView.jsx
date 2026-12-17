import { useEffect, useState } from 'react'
import { getEmployeeById } from '../api/employee'
import { formatRoles } from '../hooks/useCurrentUser'
import { invoiceApi } from '../invoice/api/invoiceClient'
import { printPayslipPDF, downloadPayslipPDF } from '@/utils/pdfManager'
import { exportToCSV } from '../invoice/lib/exportUtils'
import {
  Search,
  User as UserIcon,
  Briefcase,
  Heart,
  Shield,
  Key,
  FileSpreadsheet,
  Eye,
  Download
} from 'lucide-react'

export default function EmployeeProfileView({ employeeId }) {
  const [employee, setEmployee] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeSubTab, setActiveSubTab] = useState('profile') // 'profile', 'leaves', 'payslips'
  const [business, setBusiness] = useState(null)
  const [historySearch, setHistorySearch] = useState('')
  const [historyMonth, setHistoryMonth] = useState('all')
  const [historyYear, setHistoryYear] = useState('all')
  const [revealFields, setRevealFields] = useState({})

  const maskValue = (val, visibleCount = 4) => {
    if (!val) return '—'
    const str = String(val).trim()
    if (str.length <= visibleCount) return str
    return '•'.repeat(str.length - visibleCount) + str.slice(-visibleCount)
  }

  const renderSensitiveField = (label, val, fieldKey, visibleCount = 4) => {
    const isRevealed = !!revealFields[fieldKey]
    return (
      <>
        <span className="font-medium">{label}:</span>
        <span className="inline-flex items-center gap-2">
          <span>{isRevealed ? (val || '—') : maskValue(val, visibleCount)}</span>
          {val && (
            <button
              type="button"
              onClick={() => setRevealFields(prev => ({ ...prev, [fieldKey]: !prev[fieldKey] }))}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold focus:outline-none ml-1 cursor-pointer"
            >
              {isRevealed ? 'Hide' : 'Reveal'}
            </button>
          )}
        </span>
      </>
    )
  }

  useEffect(() => {
    if (!employeeId) return
    setLoading(true)
    Promise.all([
      getEmployeeById(employeeId),
      invoiceApi.entities.Business.list().catch(() => [])
    ])
      .then(([empRes, busList]) => {
        setEmployee(empRes.data.data)
        setBusiness(busList?.[0] || null)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [employeeId])

  const handlePrintPayslip = (payslipData, targetUser) => {
    const merged = {
      ...payslipData,
      uan: payslipData.uan || targetUser?.uan || '',
      pfNumber: payslipData.pfNumber || targetUser?.pfNumber || ''
    }
    printPayslipPDF(merged, targetUser, business)
  }

  const handleDownloadPayslip = (payslipData, targetUser) => {
    const merged = {
      ...payslipData,
      uan: payslipData.uan || targetUser?.uan || '',
      pfNumber: payslipData.pfNumber || targetUser?.pfNumber || ''
    }
    downloadPayslipPDF(merged, targetUser, business)
  }

  const handleExportCSV = (list) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    exportToCSV(
      list,
      [
        { label: 'Period', accessor: (ps) => `${months[ps.month - 1]} ${ps.year}` },
        { label: 'Basic Pay', accessor: (ps) => ps.basicPay },
        { label: 'Allowances', accessor: (ps) => ps.allowances || 0 },
        { label: 'Deductions', accessor: (ps) => ps.deductions || 0 },
        { label: 'Net Payout', accessor: (ps) => ps.netPay }
      ],
      `payslip_log_${employee?.name?.replace(/\s+/g, '_') || 'employee'}_${new Date().toISOString().slice(0, 10)}`
    )
  }

  const filteredPayslips = (employee?.payslips || []).filter(ps => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const periodStr = `${months[ps.month - 1]} ${ps.year}`.toLowerCase()
    const matchesSearch = !historySearch ||
      periodStr.includes(historySearch.toLowerCase()) ||
      ps.basicPay?.toString().includes(historySearch) ||
      ps.netPay?.toString().includes(historySearch)

    const matchesMonth = historyMonth === 'all' || ps.month === parseInt(historyMonth, 10)
    const matchesYear = historyYear === 'all' || ps.year === parseInt(historyYear, 10)

    return matchesSearch && matchesMonth && matchesYear
  })

  if (loading) return <div className="text-center py-12 text-slate-400">Loading details...</div>
  if (!employee) return <div className="text-center py-12 text-slate-400">Could not load employee info.</div>

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 pb-4 border-b">
        <div className="w-16 h-16 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center font-bold text-2xl">
          {employee.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800">{employee.name}</h2>
          <p className="text-sm text-slate-500">{employee.designation || 'Position Undefined'} • {employee.department || 'No Department'}</p>
          <span className={`inline-flex items-center rounded-full mt-1.5 px-2 py-0.5 text-xs font-medium border ${
            employee.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'
          }`}>
            {employee.isActive ? 'Active Employee' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b text-sm">
        <button type="button" onClick={() => setActiveSubTab('profile')} className={`pb-2 font-medium ${activeSubTab === 'profile' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-500'}`}>
          Overview
        </button>
        <button type="button" onClick={() => setActiveSubTab('leaves')} className={`pb-2 font-medium ${activeSubTab === 'leaves' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-500'}`}>
          Leave History
        </button>
        <button type="button" onClick={() => setActiveSubTab('payslips')} className={`pb-2 font-medium ${activeSubTab === 'payslips' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-500'}`}>
          Payslip Log
        </button>
      </div>

      {/* Overview Details */}
      {activeSubTab === 'profile' && (
        <div className="space-y-6 text-sm">
          <div className="bg-slate-50 p-4 rounded-xl border space-y-3">
            <h4 className="font-semibold text-slate-700 border-b pb-1 flex items-center gap-1.5"><UserIcon className="w-4 h-4 text-indigo-500" /> Core Profile</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 text-slate-600">
              <span className="font-medium">Employee ID:</span> <span>{employee.employeeId || '—'}</span>
              <span className="font-medium">Name:</span> <span>{employee.name}</span>
              <span className="font-medium">Email:</span> <span>{employee.email}</span>
              <span className="font-medium">Contact:</span> <span>{employee.contactNumber || '—'}</span>
              <span className="font-medium">Department:</span> <span>{employee.department || '—'}</span>
              <span className="font-medium">Designation:</span> <span>{employee.designation || '—'}</span>
              <span className="font-medium">Reporting Manager:</span> <span>{employee.reportingManager || '—'}</span>
              <span className="font-medium">Office Location:</span> <span>{employee.officeLocation || '—'}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border space-y-3">
            <h4 className="font-semibold text-slate-700 border-b pb-1 flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-indigo-500" /> Employment &amp; Lifecycle</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 text-slate-600">
              <span className="font-medium">Join Date:</span> <span>{employee.joinDate || '—'}</span>
              <span className="font-medium">Employment Type:</span> <span>{employee.employmentType || '—'}</span>
              <span className="font-medium">Employment Status:</span> <span>{employee.employmentStatus || '—'}</span>
              <span className="font-medium">Last Working Day:</span> <span>{employee.lastWorkingDay || '—'}</span>
              <span className="font-medium">Reason for Leaving:</span> <span className="truncate">{employee.reasonForLeaving || '—'}</span>
              <span className="font-medium">Basic Salary:</span> <span className="font-semibold text-emerald-600">₹{parseFloat(employee.basicPay || 0).toFixed(2)}/mo</span>
              <span className="font-medium">Variable Pay:</span> <span>₹{parseFloat(employee.variablePay || 0).toFixed(2)}/mo</span>
              <span className="font-medium">Appraisal Cycle:</span> <span>{employee.appraisalCycle || '—'}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border space-y-3">
            <h4 className="font-semibold text-slate-700 border-b pb-1 flex items-center gap-1.5"><Heart className="w-4 h-4 text-indigo-500" /> Personal Info</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 text-slate-600">
              <span className="font-medium">Date of Birth:</span> <span>{employee.dateOfBirth || '—'}</span>
              <span className="font-medium">Personal Email:</span> <span>{employee.personalEmail || '—'}</span>
              <span className="font-medium">Address:</span> <span className="truncate">{employee.personalAddress || '—'}</span>
              <span className="font-medium">Emergency Contact:</span> <span>{employee.emergencyContactName || '—'}</span>
              <span className="font-medium">Relationship:</span> <span>{employee.emergencyContactRelationship || '—'}</span>
              <span className="font-medium">Emergency Phone:</span> <span>{employee.emergencyContactPhone || '—'}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border space-y-3">
            <h4 className="font-semibold text-slate-700 border-b pb-1 flex items-center gap-1.5"><Shield className="w-4 h-4 text-indigo-500" /> Financial &amp; Compliance</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 text-slate-600">
              <span className="font-medium">Bank Name:</span> <span>{employee.bankName || '—'}</span>
              {renderSensitiveField('Account Number', employee.accountNumber, 'accountNumber')}
              {renderSensitiveField('IFSC Code', employee.ifscCode, 'ifscCode')}
              {renderSensitiveField('PAN', employee.panNumber, 'pan', 4)}
              {renderSensitiveField('UAN', employee.uan, 'uan', 4)}
              {renderSensitiveField('PF Number', employee.pfNumber, 'pfNumber', 4)}
              {renderSensitiveField('Aadhaar', employee.aadhaarNumber, 'aadhaarNumber', 4)}
              {renderSensitiveField('Passport', employee.passportNumber, 'passport', 4)}
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border space-y-3">
            <h4 className="font-semibold text-slate-700 border-b pb-1 flex items-center gap-1.5"><Key className="w-4 h-4 text-indigo-500" /> System &amp; Metadata</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 text-slate-600">
              <span className="font-medium">Portal Role:</span>
              <span className="capitalize">{formatRoles(employee.role)}</span>
              <span className="font-medium">Account Status:</span> <span>{employee.isActive ? 'Active' : 'Inactive'}</span>
              <span className="font-medium">Consent Log ID:</span> <span>{employee.consentLogId || '—'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Leaves tab */}
      {activeSubTab === 'leaves' && (
        <div className="space-y-4">
          <h4 className="font-semibold text-sm text-slate-700">Leave Requests Summary</h4>
          {(!employee.leaveRequests || employee.leaveRequests.length === 0) ? (
            <div className="text-center py-6 text-slate-400 text-sm">No leave records registered yet.</div>
          ) : (
            <>
              <div className="grid grid-cols-4 gap-4 mb-4">
                <div className="bg-slate-50 p-3 rounded-lg border">
                  <p className="text-[10px] uppercase font-bold text-slate-500">Total Leaves</p>
                  <p className="text-xl font-bold text-slate-800">{employee.leaveRequests.length}</p>
                </div>
                <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100">
                  <p className="text-[10px] uppercase font-bold text-emerald-600">Approved</p>
                  <p className="text-xl font-bold text-emerald-700">{employee.leaveRequests.filter(l => l.status === 'approved').length}</p>
                </div>
                <div className="bg-amber-50 p-3 rounded-lg border border-amber-100">
                  <p className="text-[10px] uppercase font-bold text-amber-600">Pending</p>
                  <p className="text-xl font-bold text-amber-700">{employee.leaveRequests.filter(l => l.status === 'pending').length}</p>
                </div>
                <div className="bg-red-50 p-3 rounded-lg border border-red-100">
                  <p className="text-[10px] uppercase font-bold text-red-600">Rejected</p>
                  <p className="text-xl font-bold text-red-700">{employee.leaveRequests.filter(l => l.status === 'rejected').length}</p>
                </div>
              </div>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-left text-slate-600 border-b">
                      <th className="px-4 py-2 font-medium">Type</th>
                      <th className="px-4 py-2 font-medium">From</th>
                      <th className="px-4 py-2 font-medium">To</th>
                      <th className="px-4 py-2 font-medium">Reason</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600">
                    {employee.leaveRequests.map(l => (
                      <tr key={l.id}>
                        <td className="px-4 py-2 capitalize font-medium">{l.type}</td>
                        <td className="px-4 py-2">{l.startDate}</td>
                        <td className="px-4 py-2">{l.endDate}</td>
                        <td className="px-4 py-2 truncate max-w-[200px]">{l.reason}</td>
                        <td className="px-4 py-2">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                            l.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                            l.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-amber-50 text-amber-700 border-amber-100'
                          }`}>
                            {l.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Payslips Tab */}
      {activeSubTab === 'payslips' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h4 className="font-semibold text-sm text-slate-700">Salary Slip Audits</h4>
            {employee.payslips && employee.payslips.length > 0 && (
              <button
                type="button"
                onClick={() => handleExportCSV(filteredPayslips)}
                className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 transition flex items-center gap-1.5"
                title="Export CSV"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Export CSV
              </button>
            )}
          </div>

          {employee.payslips && employee.payslips.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by period, basic pay, net pay..."
                  value={historySearch}
                  onChange={e => setHistorySearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={historyMonth}
                  onChange={e => setHistoryMonth(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Months</option>
                  {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                    <option key={i} value={i + 1}>{m}</option>
                  ))}
                </select>
                <select
                  value={historyYear}
                  onChange={e => setHistoryYear(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Years</option>
                  {Array.from({ length: 7 }, (_, i) => new Date().getFullYear() - 3 + i).map(yr => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {(!employee.payslips || employee.payslips.length === 0) ? (
            <div className="text-center py-6 text-slate-400 text-sm">No payslips generated.</div>
          ) : filteredPayslips.length === 0 ? (
            <div className="text-center py-6 text-slate-400 text-sm">No matching payslips found.</div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 text-left text-slate-600 border-b">
                    <th className="px-4 py-2 font-medium">Period</th>
                    <th className="px-4 py-2 font-medium">Basic Pay</th>
                    <th className="px-4 py-2 font-medium">Allowances</th>
                    <th className="px-4 py-2 font-medium">Deductions</th>
                    <th className="px-4 py-2 font-medium">Net Payout</th>
                    <th className="px-4 py-2 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {filteredPayslips.map(ps => {
                    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                    return (
                      <tr key={ps.id}>
                        <td className="px-4 py-2 font-medium">{months[ps.month - 1]} {ps.year}</td>
                        <td className="px-4 py-2">₹{parseFloat(ps.basicPay).toFixed(2)}</td>
                        <td className="px-4 py-2">₹{parseFloat(ps.allowances || 0).toFixed(2)}</td>
                        <td className="px-4 py-2">₹{parseFloat(ps.deductions || 0).toFixed(2)}</td>
                        <td className="px-4 py-2 font-semibold text-emerald-600">₹{parseFloat(ps.netPay).toFixed(2)}</td>
                        <td className="px-4 py-2 text-right">
                          <div className="flex justify-end gap-1">
                            <button type="button" onClick={() => handlePrintPayslip(ps, employee)} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" /> Print
                            </button>
                            <button type="button" onClick={() => handleDownloadPayslip(ps, employee)} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition inline-flex items-center gap-1">
                              <Download className="w-3.5 h-3.5" /> PDF
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
