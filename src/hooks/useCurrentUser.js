import { useEffect, useMemo, useState } from 'react'

const STAFF_ROLES = ['admin', 'tech', 'operations', 'support', 'hr', 'marketing', 'sales', 'growth', 'finance']

export function parseRoles(roleStr = '') {
  return String(roleStr || '').split(',').map(r => r.trim().toLowerCase()).filter(Boolean)
}

export function hasAnyRole(userOrRole, allowedRoles = []) {
  const roleStr = typeof userOrRole === 'string' ? userOrRole : userOrRole?.role
  const userRoles = parseRoles(roleStr)
  if (userRoles.length === 0) return false
  const list = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles]
  return list.some(r => userRoles.includes(String(r).trim().toLowerCase()))
}

export function isAdminUser(userOrRole) {
  return hasAnyRole(userOrRole, ['admin', 'superadmin'])
}

export const ROLE_LABELS = {
  admin: 'Administrator',
  sales: 'Sales Teammate',
  marketing: 'Marketing Teammate',
  growth: 'Growth Teammate',
  hr: 'HR Manager',
  finance: 'Finance Officer',
  operations: 'Operations Teammate',
  tech: 'Tech Teammate',
  user: 'Employee'
}

export function formatRoles(roleStr = '') {
  const roles = parseRoles(roleStr)
  if (roles.length === 0) return 'Employee'
  return roles.map(r => ROLE_LABELS[r] || r).join(', ')
}

export function getLandingPath(user) {
  if (!user || !user.role) return '/login'
  if (isAdminUser(user)) return '/dashboard'
  const roles = parseRoles(user.role)
  if (roles.includes('hr')) return '/dashboard/hr-team'
  if (roles.includes('finance')) return '/dashboard/finance'
  if (roles.includes('sales')) return '/dashboard/sales-dashboard'
  if (roles.includes('marketing') || roles.includes('growth')) return '/dashboard'
  if (roles.includes('operations')) return '/dashboard/operations-team'
  if (roles.includes('tech')) return '/dashboard/tech-team'
  return '/dashboard/leave'
}

export function normalizeDepartmentKey(dept) {
  const val = String(dept || '').trim().toLowerCase()
  if (!val) return ''
  if (val === 'engineering') return 'tech'
  return val
}

const readStoredUser = () => {
  try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} }
}

export function useCurrentUser() {
  const [user, setUser] = useState(readStoredUser)

  useEffect(() => {
    const syncUser = () => setUser(readStoredUser())
    window.addEventListener('auth:changed', syncUser)
    window.addEventListener('storage', syncUser)
    return () => {
      window.removeEventListener('auth:changed', syncUser)
      window.removeEventListener('storage', syncUser)
    }
  }, [])

  const roles = useMemo(() => parseRoles(user.role || ''), [user])

  const hasRole = useMemo(() => {
    const roleSet = new Set(roles)
    return (role) => {
      if (Array.isArray(role)) return role.some(r => roleSet.has(String(r).trim().toLowerCase()))
      return roleSet.has(String(role).trim().toLowerCase())
    }
  }, [roles])

  const isAdmin = useMemo(() => isAdminUser(user), [user])
  const isOps = useMemo(() => isAdmin || roles.includes('operations'), [isAdmin, roles])
  const isStaff = useMemo(() => roles.some(r => STAFF_ROLES.includes(r)), [roles])
  const isDeptMember = useMemo(() => isStaff && !isOps, [isStaff, isOps])

  return { user, roles, hasRole, isAdmin, isOps, isStaff, isDeptMember }
}
