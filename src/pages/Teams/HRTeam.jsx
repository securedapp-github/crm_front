import { useEffect, useState } from 'react'
import { getMe } from '../../api/auth'
import { createLeaveRequest, getMyLeaves, getAllLeaves, approveLeave, rejectLeave, assignLeave } from '../../api/leave'
import { getEmployees, getEmployeeById, createEmployee, updateEmployee, toggleEmployeeStatus, deleteEmployee } from '../../api/employee'
import { parseRoles, hasAnyRole, isAdminUser } from '../../hooks/useCurrentUser'
import { Search, Plus, Edit2, Trash2, User as UserIcon, Calendar, CreditCard, X, Eye, Phone, MapPin, Briefcase, Heart, Shield, DollarSign, Key, FileText, Home, Globe, Download, FileSpreadsheet, ArrowUpRight } from 'lucide-react'
import { toast } from 'sonner'
import PayslipGenerator from '../Finance/PayslipGenerator'
import EmployeeProfileView from '../../components/EmployeeProfileView'
import { Link } from 'react-router-dom'

export default function HRTeam() {
  const [user, setUser] = useState(null)
  const [mainTab, setMainTab] = useState('employees') // 'employees' or 'leaves' or 'profile'
  const [leaveTab, setLeaveTab] = useState('dashboard') // nested tab for leaves

  useEffect(() => {
    getMe().then(res => {
      if (res.data?.authenticated) {
        const u = res.data.user
        setUser(u)
        // If not admin or hr, default to profile or leaves
        if (!isAdminUser(u) && !hasAnyRole(u, ['hr'])) {
          setMainTab('profile')
        }
      }
    })
  }, [])

  if (!user) return null

  const hasManagerAccess = isAdminUser(user) || hasAnyRole(user, ['hr'])

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">HR Team Portal</h1>
            <p className="mt-1 text-sm text-slate-500">
              {hasManagerAccess 
                ? 'Manage employee records, leave requests, and payroll parameters.' 
                : 'Access your profile details, bank settings, and leaves dashboard.'}
            </p>
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-px flex-wrap">
        {hasManagerAccess && (
          <button 
            onClick={() => setMainTab('employees')} 
            className={`px-4 py-2 border-b-2 font-medium text-sm transition-all ${
              mainTab === 'employees' 
                ? 'border-emerald-600 text-emerald-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            Employee Manager
          </button>
        )}
        {hasManagerAccess && (
          <button 
            onClick={() => setMainTab('leaves')} 
            className={`px-4 py-2 border-b-2 font-medium text-sm transition-all ${
              mainTab === 'leaves' 
                ? 'border-emerald-600 text-emerald-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            Leave Manager
          </button>
        )}
        {hasManagerAccess && (
          <button 
            onClick={() => setMainTab('payroll')} 
            className={`px-4 py-2 border-b-2 font-medium text-sm transition-all ${
              mainTab === 'payroll' 
                ? 'border-emerald-600 text-emerald-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            Payroll Manager
          </button>
        )}
        {!hasManagerAccess && (
          <button 
            onClick={() => setMainTab('profile')} 
            className={`px-4 py-2 border-b-2 font-medium text-sm transition-all ${
              mainTab === 'profile' 
                ? 'border-emerald-600 text-emerald-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            My Profile
          </button>
        )}
        {!hasManagerAccess && (
          <button 
            onClick={() => setMainTab('leaves')} 
            className={`px-4 py-2 border-b-2 font-medium text-sm transition-all ${
              mainTab === 'leaves' 
                ? 'border-emerald-600 text-emerald-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            Leave Dashboard
          </button>
        )}
      </div>

      {/* Content Rendering */}
      {mainTab === 'employees' && hasManagerAccess && <EmployeeDirectory currentUserId={user.id} />}
      {mainTab === 'payroll' && hasManagerAccess && <PayslipGenerator />}
      
      {mainTab === 'leaves' && (
        <div className="space-y-6">
          <div className="flex gap-2 flex-wrap">
            <button 
              onClick={() => setLeaveTab('dashboard')} 
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                leaveTab === 'dashboard' 
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200' 
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-emerald-300'
              }`}
            >
              Leave Dashboard
            </button>
            {hasManagerAccess && (
              <button 
                onClick={() => setLeaveTab('assign')} 
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  leaveTab === 'assign' 
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200' 
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-emerald-300'
                }`}
              >
                Assign Leave
              </button>
            )}
            {!hasManagerAccess && (
              <button 
                onClick={() => setLeaveTab('request')} 
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  leaveTab === 'request' 
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200' 
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-emerald-300'
                }`}
              >
                Request Leave
              </button>
            )}
          </div>

          {leaveTab === 'dashboard' && <LeaveDashboard user={user} hasManagerAccess={hasManagerAccess} />}
          {leaveTab === 'request' && !hasManagerAccess && <LeaveRequestForm user={user} />}
          {leaveTab === 'assign' && hasManagerAccess && <AssignLeaveForm />}
        </div>
      )}

      {mainTab === 'profile' && !hasManagerAccess && <EmployeeProfileView employeeId={user.id} />}
    </div>
  )
}

/* ==========================================================================
   Employee Manager Sub-Module Components
   ========================================================================== */

function EmployeeDirectory({ currentUserId }) {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  
  const [selectedEmpId, setSelectedEmpId] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingEmp, setEditingEmp] = useState(null)
  const [toggleStatusModal, setToggleStatusModal] = useState({ isOpen: false, employee: null })
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, employee: null, loading: false })

  const fetchEmployees = async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      if (deptFilter !== 'all') params.department = deptFilter
      if (statusFilter !== 'all') params.status = statusFilter
      
      const res = await getEmployees(params)
      setEmployees(res.data.data || [])
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchEmployees()
  }, [search, deptFilter, statusFilter])

  const handleToggleStatus = (emp) => {
    setToggleStatusModal({ isOpen: true, employee: emp })
  }

  const confirmToggleStatus = async () => {
    const emp = toggleStatusModal.employee
    setToggleStatusModal({ isOpen: false, employee: null })
    if (!emp) return
    try {
      await toggleEmployeeStatus(emp.id)
      toast.success(emp.isActive ? 'Employee account deactivated' : 'Employee account activated')
      fetchEmployees()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle status')
    }
  }

  const confirmDeleteEmployee = async () => {
    const emp = deleteModal.employee
    if (!emp) return
    setDeleteModal(prev => ({ ...prev, loading: true }))
    try {
      await deleteEmployee(emp.id)
      toast.success(`Employee ${emp.name} deleted`)
      setDeleteModal({ isOpen: false, employee: null, loading: false })
      fetchEmployees()
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to delete employee')
      setDeleteModal(prev => ({ ...prev, loading: false }))
    }
  }

  const departments = ['Engineering', 'Tech', 'Sales', 'Marketing', 'Growth', 'HR', 'Operations', 'Finance']

  return (
    <div className="space-y-6">
      {/* Filters & Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
        <div className="flex flex-1 gap-2 w-full sm:w-auto">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search employee, email, ID..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select 
            value={deptFilter} 
            onChange={e => setDeptFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            <option value="all">All Departments</option>
            {departments.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select 
            value={statusFilter} 
            onChange={e => setStatusFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <button 
          onClick={() => {
            setEditingEmp(null)
            setIsFormOpen(true)
          }}
          className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 transition"
        >
          <Plus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      {/* Employees Grid/Table */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading directory...</div>
      ) : employees.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No employees match criteria.</div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-slate-600 border-b border-slate-200">
                  <th className="px-6 py-3.5 font-medium">Employee</th>
                  <th className="px-6 py-3.5 font-medium">ID</th>
                  <th className="px-6 py-3.5 font-medium">Department</th>
                  <th className="px-6 py-3.5 font-medium">Designation</th>
                  <th className="px-6 py-3.5 font-medium">Join Date</th>
                  <th className="px-6 py-3.5 font-medium">Status</th>
                  <th className="px-6 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map(emp => (
                  <tr key={emp.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 border flex items-center justify-center font-bold text-sm">
                        {emp.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-medium text-slate-800 block">{emp.name}</span>
                        <span className="text-xs text-slate-400">{emp.email}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-mono text-xs">{emp.employeeId || '—'}</td>
                    <td className="px-6 py-4 text-slate-600">{emp.department || '—'}</td>
                    <td className="px-6 py-4 text-slate-600">{emp.designation || '—'}</td>
                    <td className="px-6 py-4 text-slate-600">{emp.joinDate || '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        emp.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'
                      }`}>
                        {emp.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button 
                        onClick={() => setSelectedEmpId(emp.id)}
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-indigo-600 transition inline-flex items-center gap-1"
                        title="View profile summary"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => {
                          setEditingEmp(emp)
                          setIsFormOpen(true)
                        }}
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-indigo-600 transition inline-flex items-center gap-1"
                        title="Edit details"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleToggleStatus(emp)}
                        className={`px-2 py-1 text-xs font-semibold rounded-md border transition ${
                          emp.isActive 
                            ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' 
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {emp.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      {(() => {
                        const isSelf = Number(emp.id) === Number(currentUserId)
                        const isTargetAdmin = isAdminUser(emp)
                        const disabled = isSelf || isTargetAdmin
                        return (
                          <button
                            onClick={() => setDeleteModal({ isOpen: true, employee: emp, loading: false })}
                            disabled={disabled}
                            className="p-1.5 hover:bg-red-50 rounded-lg text-slate-400 hover:text-red-600 transition inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-400"
                            title={isSelf ? 'Cannot delete your own account' : isTargetAdmin ? 'Admin accounts cannot be deleted' : 'Delete employee'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {isFormOpen && (
        <EmployeeFormModal 
          key={editingEmp ? `edit-${editingEmp.id}` : 'new-employee'}
          employee={editingEmp} 
          onClose={() => setIsFormOpen(false)} 
          onSave={() => {
            setIsFormOpen(false)
            fetchEmployees()
          }} 
        />
      )}
 
      {/* Custom Confirmation Modal */}
      {toggleStatusModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border p-6">
            <h3 className="text-lg font-bold text-slate-800">Confirm Status Change</h3>
            <p className="mt-2 text-sm text-slate-500">
              Are you sure you want to {toggleStatusModal.employee?.isActive ? 'deactivate' : 'activate'} employee <strong>{toggleStatusModal.employee?.name}</strong>?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button 
                onClick={() => setToggleStatusModal({ isOpen: false, employee: null })}
                className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button 
                onClick={confirmToggleStatus}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border p-6">
            <h3 className="text-lg font-bold text-slate-800">Delete Employee</h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to permanently delete <strong>{deleteModal.employee?.name}</strong> ({deleteModal.employee?.email})? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteModal({ isOpen: false, employee: null, loading: false })}
                disabled={deleteModal.loading}
                className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteEmployee}
                disabled={deleteModal.loading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
              >
                {deleteModal.loading ? 'Deleting...' : 'Delete Employee'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Side-Drawer / Modal */}
      {selectedEmpId && (
        <EmployeeDetailModal 
          employeeId={selectedEmpId} 
          onClose={() => setSelectedEmpId(null)} 
        />
      )}
    </div>
  )
}

function EmployeeFormModal({ employee, onClose, onSave }) {
  const isEdit = !!employee
  const [submitting, setSubmitting] = useState(false)
  const [loadingEmployee, setLoadingEmployee] = useState(false)
  const [error, setError] = useState(null)
  
  const [formTab, setFormTab] = useState('core')

  const [form, setForm] = useState({
    name: '', email: '', role: 'user',
    employeeId: '', department: '', designation: '', joinDate: '',
    basicPay: '0', bankName: '', accountNumber: '', ifscCode: '', panNumber: '',
    uan: '', pfNumber: '',
    contactNumber: '', reportingManager: '', officeLocation: '',
    employmentType: '', employmentStatus: 'Active', lastWorkingDay: '', reasonForLeaving: '',
    personalAddress: '', personalEmail: '', emergencyContactName: '',
    emergencyContactRelationship: '', emergencyContactPhone: '', dateOfBirth: '',
    aadhaarNumber: '', passportNumber: '', variablePay: '0', appraisalCycle: '', consentLogId: ''
  })

  // Map field names to their respective tabs for better validation error reporting
  const fieldToTabMap = {
    name: 'core', email: 'core', contactNumber: 'core', employeeId: 'core', department: 'core', designation: 'core', reportingManager: 'core', officeLocation: 'core',
    joinDate: 'employment', employmentType: 'employment', employmentStatus: 'employment', lastWorkingDay: 'employment', basicPay: 'employment', variablePay: 'employment', appraisalCycle: 'employment', reasonForLeaving: 'employment',
    dateOfBirth: 'personal', personalEmail: 'personal', personalAddress: 'personal', emergencyContactName: 'personal', emergencyContactRelationship: 'personal', emergencyContactPhone: 'personal',
    bankName: 'financial', accountNumber: 'financial', ifscCode: 'financial', panNumber: 'financial', uan: 'financial', pfNumber: 'financial', aadhaarNumber: 'financial', passportNumber: 'financial',
    role: 'system', consentLogId: 'system'
  }

  const updateField = (fieldName, value) => {
    setForm(prev => ({ ...prev, [fieldName]: value }))
    setError(null) // Clear error when user corrects it
  }

  useEffect(() => {
    if (employee) {
      setLoadingEmployee(true)
      getEmployeeById(employee.id)
        .then(res => {
          const fullEmp = res.data.data
          if (fullEmp) {
            setForm({
              name: fullEmp.name || '',
              email: fullEmp.email || '',
              role: fullEmp.role || 'user',
              employeeId: fullEmp.employeeId || '',
              department: fullEmp.department || '',
              designation: fullEmp.designation || '',
              joinDate: fullEmp.joinDate || '',
              basicPay: fullEmp.basicPay?.toString() || '0',
              bankName: fullEmp.bankName || '',
              accountNumber: fullEmp.accountNumber || '',
              ifscCode: fullEmp.ifscCode || '',
              panNumber: fullEmp.panNumber || '',
              uan: fullEmp.uan || '',
              pfNumber: fullEmp.pfNumber || '',
              contactNumber: fullEmp.contactNumber || '',
              reportingManager: fullEmp.reportingManager || '',
              officeLocation: fullEmp.officeLocation || '',
              employmentType: fullEmp.employmentType || '',
              employmentStatus: fullEmp.employmentStatus || '',
              lastWorkingDay: fullEmp.lastWorkingDay || '',
              reasonForLeaving: fullEmp.reasonForLeaving || '',
              personalAddress: fullEmp.personalAddress || '',
              personalEmail: fullEmp.personalEmail || '',
              emergencyContactName: fullEmp.emergencyContactName || '',
              emergencyContactRelationship: fullEmp.emergencyContactRelationship || '',
              emergencyContactPhone: fullEmp.emergencyContactPhone || '',
              dateOfBirth: fullEmp.dateOfBirth || '',
              aadhaarNumber: fullEmp.aadhaarNumber || '',
              passportNumber: fullEmp.passportNumber || '',
              variablePay: fullEmp.variablePay?.toString() || '0',
              appraisalCycle: fullEmp.appraisalCycle || '',
              consentLogId: fullEmp.consentLogId || ''
            })
          }
        })
        .catch(err => {
          setError(err.response?.data?.message || 'Failed to fetch complete employee details')
        })
        .finally(() => {
          setLoadingEmployee(false)
        })
    }
  }, [employee])

  const handleSubmit = async () => {
    setSubmitting(true)
    setError(null)
    try {
      const payload = { ...form }
      delete payload.password

      // Strip read-only / non-editable fields that shouldn't be sent
      delete payload.payslips
      delete payload.leaveRequests
      delete payload.isActive

      // Input format validations with tab redirect suggestion helper
      const validateOrThrow = (field, checkFn, msg) => {
        if (payload[field] && !checkFn(payload[field])) {
          const tabName = fieldToTabMap[field] || 'core'
          const tabLabel = TABS.find(t => t.key === tabName)?.label || tabName
          throw { message: `${msg} (Check the '${tabLabel}' tab)` }
        }
      }

      validateOrThrow('panNumber', val => /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(val.trim().toUpperCase()), 'Invalid PAN number format (expected ABCDE1234F)')
      validateOrThrow('ifscCode', val => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(val.trim().toUpperCase()), 'Invalid IFSC code format (expected ABCD0123456)')
      validateOrThrow('aadhaarNumber', val => /^[2-9][0-9]{11}$/.test(val.replace(/\s+/g, '')), 'Invalid Aadhaar number (expected 12 digits, starting with 2-9)')
      validateOrThrow('accountNumber', val => /^\d{9,18}$/.test(val.replace(/\s+/g, '')), 'Invalid Bank Account Number (expected 9-18 digits)')
      validateOrThrow('uan', val => /^\d{12}$/.test(val.trim()), 'Invalid UAN format (expected 12 digits)')
      validateOrThrow('pfNumber', val => {
        const cleanVal = val.trim().toUpperCase()
        return /^[A-Z]{2}\/[A-Z]{3}\/\d{7}\/\d{3}\/\d{7}$/.test(cleanVal) || /^[A-Z]{2}[A-Z]{3}\d{17}$/.test(cleanVal)
      }, 'Invalid PF account number format (expected e.g. MH/BAN/0012345/000/0000123)')
      
      if (isEdit) {
        await updateEmployee(employee.id, payload)
        toast.success('Employee details updated successfully!')
      } else {
        await createEmployee(payload)
        toast.success('Employee created successfully!')
      }
      onSave()
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Action failed'
      setError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const TABS = [
    { key: 'core', label: 'Core Profile', icon: UserIcon },
    { key: 'employment', label: 'Employment', icon: Briefcase },
    { key: 'personal', label: 'Personal Info', icon: Heart },
    { key: 'financial', label: 'Financial & Compliance', icon: Shield },
    { key: 'system', label: 'System & Metadata', icon: Key }
  ]

  const renderTabFields = () => {
    switch (formTab) {
      case 'core':
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground mb-4">Basic identification, contact, role, and position details.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Full Name <span className="text-red-500">*</span></label>
                <input required type="text" value={form.name} onChange={e => updateField('name', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Email Address <span className="text-red-500">*</span></label>
                <input required type="email" value={form.email} onChange={e => updateField('email', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Contact Number</label>
                <input type="text" value={form.contactNumber} onChange={e => updateField('contactNumber', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. +91 9876543210" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Employee ID</label>
                <input type="text" value={form.employeeId} onChange={e => updateField('employeeId', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. EMP-105" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Department</label>
                <select value={form.department} onChange={e => updateField('department', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                  <option value="">Select Department...</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Tech">Tech</option>
                  <option value="Sales">Sales</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Growth">Growth</option>
                  <option value="HR">HR</option>
                  <option value="Operations">Operations</option>
                  <option value="Finance">Finance</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Designation</label>
                <input type="text" value={form.designation} onChange={e => updateField('designation', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. Junior Developer" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Reporting Manager</label>
                <input type="text" value={form.reportingManager} onChange={e => updateField('reportingManager', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. Jane Doe" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Office Location</label>
                <input type="text" value={form.officeLocation} onChange={e => updateField('officeLocation', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. Bangalore" />
              </div>
            </div>
          </div>
        )
      case 'employment':
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground mb-4">Job lifecycle, compensation, and exit tracking.</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Join Date</label>
                <input type="date" value={form.joinDate} onChange={e => updateField('joinDate', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Employment Type</label>
                <select value={form.employmentType} onChange={e => updateField('employmentType', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                  <option value="">Select...</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Intern">Intern</option>
                  <option value="Probation">Probation</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Employment Status</label>
                <select value={form.employmentStatus} onChange={e => updateField('employmentStatus', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                  {!isEdit ? (
                    <option value="Active">Active</option>
                  ) : (
                    <>
                      <option value="">Select...</option>
                      <option value="Active">Active</option>
                      <option value="On Notice">On Notice</option>
                      <option value="Terminated">Terminated</option>
                      <option value="Resigned">Resigned</option>
                    </>
                  )}
                </select>
              </div>
              {isEdit && (
                <div>
                  <label className="block text-sm font-medium leading-none mb-1.5">Last Working Day</label>
                  <input type="date" value={form.lastWorkingDay} onChange={e => updateField('lastWorkingDay', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Basic Salary (₹/mo)</label>
                <input type="number" step="0.01" value={form.basicPay} onChange={e => updateField('basicPay', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Variable Pay (₹/mo)</label>
                <input type="number" step="0.01" value={form.variablePay} onChange={e => updateField('variablePay', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Appraisal Cycle</label>
                <input type="text" value={form.appraisalCycle} onChange={e => updateField('appraisalCycle', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. Annual (Jan)" />
              </div>
              {isEdit && (
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium leading-none mb-1.5">Reason for Leaving</label>
                  <input type="text" value={form.reasonForLeaving} onChange={e => updateField('reasonForLeaving', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="Optional notes on exit..." />
                </div>
              )}
            </div>
          </div>
        )
      case 'personal':
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground mb-4">Personal details and emergency contacts.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Date of Birth</label>
                <input type="date" value={form.dateOfBirth} onChange={e => updateField('dateOfBirth', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Personal Email</label>
                <input type="email" value={form.personalEmail} onChange={e => updateField('personalEmail', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. personal@email.com" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium leading-none mb-1.5">Personal Address</label>
                <input type="text" value={form.personalAddress} onChange={e => updateField('personalAddress', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="Full residential address..." />
              </div>
              <div className="md:col-span-2 border-t border-border pt-4">
                <h5 className="text-sm font-semibold text-foreground flex items-center gap-1 mb-3"><Phone className="w-4 h-4 text-muted-foreground" /> Emergency Contact</h5>
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Contact Name</label>
                <input type="text" value={form.emergencyContactName} onChange={e => updateField('emergencyContactName', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. John Doe" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Relationship & Phone</label>
                <div className="flex gap-2">
                  <input type="text" value={form.emergencyContactRelationship} onChange={e => updateField('emergencyContactRelationship', e.target.value)} className="flex h-10 w-1/3 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. Spouse" />
                  <input type="text" value={form.emergencyContactPhone} onChange={e => updateField('emergencyContactPhone', e.target.value)} className="flex h-10 w-2/3 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. +91 9876543210" />
                </div>
              </div>
            </div>
          </div>
        )
      case 'financial':
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground mb-4">Banking, government IDs, and compliance details.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Bank Name</label>
                <input type="text" value={form.bankName} onChange={e => updateField('bankName', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. HDFC Bank" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Account Number</label>
                <input type="text" value={form.accountNumber} onChange={e => updateField('accountNumber', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. 1234567890" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">IFSC Code</label>
                <input type="text" value={form.ifscCode} onChange={e => updateField('ifscCode', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. HDFC0001234" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">PAN Number</label>
                <input type="text" value={form.panNumber} onChange={e => updateField('panNumber', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. ABCDE1234F" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">UAN Number</label>
                <input type="text" value={form.uan} onChange={e => updateField('uan', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. 123456789012" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">PF Account</label>
                <input type="text" value={form.pfNumber} onChange={e => updateField('pfNumber', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. PF/1234567" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Aadhaar Number</label>
                <input type="text" value={form.aadhaarNumber} onChange={e => updateField('aadhaarNumber', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. 1234 5678 9012" />
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Passport Number</label>
                <input type="text" value={form.passportNumber} onChange={e => updateField('passportNumber', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. A1234567" />
              </div>
            </div>
          </div>
        )
      case 'system':
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground mb-4">System access, authentication, and metadata.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-800">
                <strong>Google SSO Enabled:</strong> Employees sign in with Google using their work email address above. No password is required.
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium leading-none mb-3">Portal Roles (Select all that apply)</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { val: 'admin', label: 'Admin' },
                    { val: 'sales', label: 'Sales Teammate' },
                    { val: 'marketing', label: 'Marketing Teammate' },
                    { val: 'growth', label: 'Growth Teammate' },
                    { val: 'operations', label: 'Operations Teammate' },
                    { val: 'tech', label: 'Tech Teammate' },
                    { val: 'hr', label: 'HR Manager' },
                    { val: 'finance', label: 'Finance Officer' },
                    { val: 'user', label: 'General Employee' }
                  ].map(item => {
                    const roles = parseRoles(form.role);
                    const checked = roles.includes(item.val);
                    return (
                      <label key={item.val} className="flex items-center gap-2 cursor-pointer rounded-md border border-input bg-background p-2 hover:bg-accent hover:text-accent-foreground transition-colors">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={e => {
                            let newRoles = [...roles];
                            if (e.target.checked) {
                              if (!newRoles.includes(item.val)) newRoles.push(item.val);
                            } else {
                              newRoles = newRoles.filter(r => r !== item.val);
                            }
                            const filtered = newRoles.filter(Boolean);
                            updateField('role', filtered.join(',') || 'user');
                          }}
                          className="h-4 w-4 rounded border-input text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                        <span className="text-sm text-foreground">{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium leading-none mb-1.5">Consent Log ID</label>
                <input type="text" value={form.consentLogId} onChange={e => updateField('consentLogId', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="e.g. CL-2024-001" />
              </div>
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-background rounded-xl shadow-xl w-full max-w-3xl h-fit max-h-[85vh] overflow-hidden border border-border flex flex-col">
        <div className="flex justify-between items-center border-b border-border px-6 py-4 shrink-0">
          <h3 className="font-semibold text-lg text-foreground">
            {isEdit ? `Edit: ${employee.name}` : 'Add New Employee'}
          </h3>
          <button type="button" onClick={onClose} className="p-1 hover:bg-accent rounded-full text-muted-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Sidebar Tabs */}
          <div className="w-48 border-r border-border bg-muted/30 p-2 space-y-1 shrink-0 overflow-y-auto">
            {TABS.map(tab => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFormTab(tab.key)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                      formTab === tab.key
                        ? 'bg-muted/50 text-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* Form Content */}
          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex-1 overflow-y-auto p-6">
              {error && (
                <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md border border-destructive/20 mb-4">
                  {error}
                </div>
              )}
              {loadingEmployee ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-2"></div>
                  <span>Fetching complete profile...</span>
                </div>
              ) : (
                renderTabFields()
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-border px-6 py-4 shrink-0 bg-background">
              <button type="button" onClick={onClose} className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                Cancel
              </button>
              <button type="button" onClick={handleSubmit} disabled={submitting} className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50">
                {submitting ? 'Saving...' : 'Save Employee Details'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function EmployeeDetailModal({ employeeId, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[85vh] overflow-y-auto border p-6 relative">
        <button onClick={onClose} className="absolute right-4 top-4 p-1 hover:bg-slate-100 rounded-full text-slate-400">
          <X className="w-5 h-5" />
        </button>
        <EmployeeProfileView employeeId={employeeId} />
      </div>
    </div>
  )
}

/* ==========================================================================
   Existing Leave Manager Sub-Module Components (Preserved logic)
   ========================================================================== */

function LeaveDashboard({ user, hasManagerAccess }) {
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const fetchLeaves = async () => {
    setLoading(true)
    try {
      const res = hasManagerAccess ? await getAllLeaves(filter !== 'all' ? { status: filter } : {}) : await getMyLeaves()
      setLeaves(res.data.data || [])
    } catch { setLeaves([]) }
    setLoading(false)
  }

  useEffect(() => { fetchLeaves() }, [hasManagerAccess, filter])

  const stats = {
    total: leaves.length,
    pending: leaves.filter(l => l.status === 'pending').length,
    approved: leaves.filter(l => l.status === 'approved').length,
    rejected: leaves.filter(l => l.status === 'rejected').length,
  }

  const handleApprove = async (id) => {
    await approveLeave(id, {})
    fetchLeaves()
  }

  const handleReject = async (id) => {
    const note = prompt('Reason for rejection (optional):')
    await rejectLeave(id, { adminNote: note || null })
    fetchLeaves()
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total" value={stats.total} color="text-slate-800" />
        <StatCard label="Pending" value={stats.pending} color="text-amber-600" />
        <StatCard label="Approved" value={stats.approved} color="text-emerald-600" />
        <StatCard label="Rejected" value={stats.rejected} color="text-red-600" />
      </div>

      {hasManagerAccess && (
        <div className="flex gap-2 mb-4 flex-wrap">
          {['all', 'pending', 'approved', 'rejected'].map(s => (
            <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${filter === s ? 'bg-indigo-100 text-indigo-700' : 'bg-white border border-slate-200 text-slate-500 hover:border-indigo-200'}`}>
              {s}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading...</div>
      ) : leaves.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No leave requests found.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-slate-600">
                {hasManagerAccess && <th className="px-4 py-3 font-medium">Employee</th>}
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">From</th>
                <th className="px-4 py-3 font-medium">To</th>
                <th className="px-4 py-3 font-medium">Reason</th>
                <th className="px-4 py-3 font-medium">Status</th>
                {hasManagerAccess && <th className="px-4 py-3 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaves.map(leave => (
                <tr key={leave.id} className="hover:bg-slate-50">
                  {hasManagerAccess && <td className="px-4 py-3 text-slate-800 font-medium">{leave.user?.name || 'Unknown'}</td>}
                  <td className="px-4 py-3 capitalize text-slate-600">{leave.type}</td>
                  <td className="px-4 py-3 text-slate-600">{leave.startDate}</td>
                  <td className="px-4 py-3 text-slate-600">{leave.endDate}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">{leave.reason}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge(leave.status)}`}>
                      {leave.status}
                    </span>
                  </td>
                  {hasManagerAccess && (
                    <td className="px-4 py-3">
                      {leave.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button onClick={() => handleApprove(leave.id)} className="px-3 py-1 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200">
                            Approve
                          </button>
                          <button onClick={() => handleReject(leave.id)} className="px-3 py-1 text-xs font-medium rounded-lg bg-red-50 text-red-700 hover:bg-red-100 border border-red-200">
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function LeaveRequestForm({ user }) {
  const [form, setForm] = useState({ startDate: '', endDate: '', reason: '', type: 'other' })
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setMessage(null)
    try {
      await createLeaveRequest(form)
      setMessage({ type: 'success', text: 'Leave request submitted!' })
      setForm({ startDate: '', endDate: '', reason: '', type: 'other' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to submit' })
    }
    setSubmitting(false)
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 max-w-lg">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Request Leave</h2>
      {message && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {message.text}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
            <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} required className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
            <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} required className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="sick">Sick Leave</option>
            <option value="vacation">Vacation</option>
            <option value="personal">Personal</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
          <textarea value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} required rows={3} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <button type="submit" disabled={submitting} className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition">
          {submitting ? 'Submitting...' : 'Submit Request'}
        </button>
      </form>
    </div>
  )
}

function AssignLeaveForm() {
  const [form, setForm] = useState({ userId: '', startDate: '', endDate: '', reason: '', type: 'other', status: 'approved' })
  const [users, setUsers] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    getEmployees().then(res => setUsers(res.data?.data || [])).catch(() => {})
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setMessage(null)
    try {
      await assignLeave(form)
      setMessage({ type: 'success', text: 'Leave assigned successfully!' })
      setForm({ userId: '', startDate: '', endDate: '', reason: '', type: 'other', status: 'approved' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to assign leave' })
    }
    setSubmitting(false)
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 max-w-lg">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">Assign Leave to Employee</h2>
      {message && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {message.text}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Employee</label>
          <select value={form.userId} onChange={e => setForm({ ...form, userId: e.target.value })} required className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">Select employee...</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
            <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} required className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
            <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} required className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="sick">Sick Leave</option>
            <option value="vacation">Vacation</option>
            <option value="personal">Personal</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
          <textarea value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} required rows={3} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <button type="submit" disabled={submitting} className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition">
          {submitting ? 'Assigning...' : 'Assign Leave'}
        </button>
      </form>
    </div>
  )
}

function StatCard({ label, value, color }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p>
    </div>
  )
}

function statusBadge(status) {
  switch (status) {
    case 'approved': return 'bg-emerald-50 text-emerald-700 border border-emerald-200'
    case 'rejected': return 'bg-red-50 text-red-700 border border-red-200'
    case 'pending': return 'bg-amber-50 text-amber-700 border border-amber-200'
    default: return 'bg-slate-50 text-slate-600 border border-slate-200'
  }
}

