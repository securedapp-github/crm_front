import { api } from './auth'

export const TICKET_ATTACHMENT_ACCEPT = '.png,.jpg,image/png,image/jpeg'
export const MAX_TICKET_ATTACHMENT_BYTES = 5 * 1024 * 1024 // 5MB
export const ALLOWED_TICKET_MIME_TYPES = new Set(['image/png', 'image/jpeg'])

const SAFE_RELATIVE_TICKET_UPLOAD_RE = /^\/uploads\/tickets\/[a-zA-Z0-9_-]+\.(png|jpg)$/i
const UNSAFE_SCHEME_RE = /^(?:javascript|data|vbscript|file|blob):/i
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/
const ENCODED_TRAVERSAL_RE = /%(?:25)?(?:2f|5c|2e|00)/i

const getTicketAssetRootDomain = () => {
  const apiBase = api?.defaults?.baseURL || import.meta.env?.VITE_API_URL || 'https://crm.securedapp.io/api'
  return String(apiBase).replace(/\/api\/?$/, '')
}

/**
 * Validate a client-selected File for ticket/comment upload.
 * Strictly allows single-extension .png or .jpg files with matching MIME type and size <= 5MB.
 */
export const validateTicketAttachment = (file) => {
  if (!file || typeof file !== 'object') {
    return { valid: false, error: 'Invalid file selection.' }
  }

  const name = typeof file.name === 'string' ? file.name : ''
  if (!name || !name.trim()) {
    return { valid: false, error: 'Selected file must have a valid filename.' }
  }

  if (CONTROL_CHAR_RE.test(name) || name !== name.trim()) {
    return { valid: false, error: 'Invalid characters in filename.' }
  }

  if (
    name.includes('/') ||
    name.includes('\\') ||
    name.includes('..') ||
    ENCODED_TRAVERSAL_RE.test(name)
  ) {
    return { valid: false, error: 'Invalid filename: path characters are not allowed.' }
  }

  const parts = name.split('.')
  if (parts.length !== 2 || !parts[0]) {
    return {
      valid: false,
      error: 'Only single-extension .png or .jpg files are allowed (double extensions are not permitted).'
    }
  }

  const ext = parts[1].toLowerCase()
  if (ext !== 'png' && ext !== 'jpg') {
    return { valid: false, error: 'Unsupported file type. Only .png or .jpg files are allowed (max 5MB).' }
  }

  const mime = typeof file.type === 'string' ? file.type.trim().toLowerCase() : ''
  if (!ALLOWED_TICKET_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      error: 'Invalid file MIME type. Only .png or .jpg images (image/png, image/jpeg) are allowed.'
    }
  }

  if ((ext === 'png' && mime !== 'image/png') || (ext === 'jpg' && mime !== 'image/jpeg')) {
    return {
      valid: false,
      error: 'File extension does not match its image MIME type. Only .png or .jpg images are allowed.'
    }
  }

  if (typeof file.size !== 'number' || !Number.isFinite(file.size) || file.size <= 0) {
    return { valid: false, error: 'Selected file is empty or unreadable.' }
  }

  if (file.size > MAX_TICKET_ATTACHMENT_BYTES) {
    return { valid: false, error: 'File exceeds the 5MB limit. Please select a .png or .jpg under 5MB.' }
  }

  return { valid: true }
}

/**
 * Shared file input change handler that validates a selected attachment,
 * shows a toast error on invalid selection, and clears the file input element.
 */
export const validateAndSelectTicketAttachment = (event, onValidFile, inputRef, showToast) => {
  const input = event?.target
  const file = input?.files?.[0] || null
  if (!file) {
    onValidFile(null)
    return
  }
  const validation = validateTicketAttachment(file)
  if (!validation.valid) {
    if (typeof showToast === 'function') showToast(validation.error, 'error')
    if (input) input.value = ''
    if (inputRef?.current) inputRef.current.value = ''
    onValidFile(null)
    return
  }
  onValidFile(file)
}

/**
 * Validate and resolve a ticket/comment attachment URL safely.
 * Allows relative /uploads/tickets/<safe>.(png|jpg) paths and safe http:/https: URLs.
 * Rejects unsafe schemes, path traversal, backslashes, and encoded traversal tokens.
 */
export const getAttachmentUrl = (rawPath) => {
  if (typeof rawPath !== 'string') return ''
  const trimmed = rawPath.trim()
  if (!trimmed) return ''
  if (CONTROL_CHAR_RE.test(trimmed)) return ''
  if (trimmed.includes('\\') || trimmed.includes('..') || ENCODED_TRAVERSAL_RE.test(trimmed)) return ''
  if (UNSAFE_SCHEME_RE.test(trimmed)) return ''

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return ''
    if (!SAFE_RELATIVE_TICKET_UPLOAD_RE.test(trimmed)) return ''
    const rootDomain = getTicketAssetRootDomain()
    return `${rootDomain}${trimmed}`
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return ''
    if (parsed.username || parsed.password) return ''
    if (
      parsed.pathname.includes('..') ||
      parsed.pathname.includes('\\') ||
      ENCODED_TRAVERSAL_RE.test(parsed.pathname)
    ) {
      return ''
    }
    if (parsed.pathname.toLowerCase().startsWith('/uploads/') && !SAFE_RELATIVE_TICKET_UPLOAD_RE.test(parsed.pathname)) {
      return ''
    }
    return parsed.href
  } catch {
    return ''
  }
}

/**
 * Returns true ONLY for safe .png and .jpg attachment paths/filenames (never .svg, .gif, .webp, .jpeg).
 */
export const isImageFile = (filename = '') => {
  if (typeof filename !== 'string') return false
  const trimmed = filename.trim()
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed)) return false
  if (trimmed.includes('\\') || trimmed.includes('..') || ENCODED_TRAVERSAL_RE.test(trimmed)) return false
  if (UNSAFE_SCHEME_RE.test(trimmed)) return false

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return false
    return SAFE_RELATIVE_TICKET_UPLOAD_RE.test(trimmed)
  }

  if (/^https?:\/\//i.test(trimmed)) {
    const safeUrl = getAttachmentUrl(trimmed)
    if (!safeUrl) return false
    try {
      const parsed = new URL(safeUrl)
      const base = parsed.pathname.split('/').pop() || ''
      if (!base || base.startsWith('.') || base.includes('..')) return false
      const parts = base.split('.')
      return parts.length === 2 && Boolean(parts[0]) && /^(png|jpg)$/i.test(parts[1])
    } catch {
      return false
    }
  }

  if (trimmed.includes('/') || trimmed.includes(':')) return false
  const parts = trimmed.split('.')
  return parts.length === 2 && Boolean(parts[0]) && /^(png|jpg)$/i.test(parts[1])
}

/**
 * Extract a sanitized display/download filename from an attachment path or URL.
 */
export const getSafeAttachmentFilename = (rawPath = '') => {
  if (typeof rawPath !== 'string') return 'attachment'
  const trimmed = rawPath.trim()
  if (!trimmed) return 'attachment'
  let pathPart = trimmed
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      pathPart = new URL(trimmed).pathname
    } catch {
      return 'attachment'
    }
  }
  const last = pathPart.split('/').pop() || 'attachment'
  const sanitized = last.replace(/[^a-zA-Z0-9._-]/g, '_')
  return sanitized && !sanitized.startsWith('.') ? sanitized : 'attachment'
}

export const getTickets = (params = {}, { signal } = {}) => api.get('/tickets', { params, signal })

export const getTicketById = (id) => api.get(`/tickets/${id}`)

export const createTicket = (data) => {
  if (data instanceof FormData) {
    return api.post('/tickets', data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  }
  return api.post('/tickets', data)
}

export const updateTicket = (id, data) => api.put(`/tickets/${id}`, data)

// Ops/Admin: route a query to a department and/or specific employee
export const routeTicket = (id, { assignedDepartment, assignedToId }) =>
  api.put(`/tickets/${id}`, {
    assignedDepartment: assignedDepartment || null,
    assignedToId: assignedToId || null,
    status: 'In Progress'
  })

// Ops/Admin: re-route to a department only (clears assignee, keeps status)
export const rerouteTicket = (id, department) =>
  api.put(`/tickets/${id}`, {
    assignedDepartment: department || null,
    assignedToId: null
  })

// Team member: mark assigned query as finished (moves to Pending Ops Review)
export const markTicketDone = (id) =>
  api.put(`/tickets/${id}`, { status: 'Pending Ops Review' })

// Ops: send the final response email to the visitor & mark resolved
export const sendResolutionReply = (id, { replyMessage, replySubject }) =>
  api.put(`/tickets/${id}`, {
    status: 'Resolved',
    replyMessage,
    replySubject
  })

export const addTicketComment = (id, data) => {
  if (data instanceof FormData) {
    return api.post(`/tickets/${id}/comments`, data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  }
  return api.post(`/tickets/${id}/comments`, data)
}

export const deleteTicket = (id) => api.delete(`/tickets/${id}`)
