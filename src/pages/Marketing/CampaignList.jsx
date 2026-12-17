import { Fragment, useEffect, useMemo, useState, useRef } from 'react'
import { getCampaigns, createCampaign, deleteCampaign, getCampaignScoring, updateCampaign } from '../../api/campaign'
import { getDeals } from '../../api/deal'
import Modal from '../../components/Modal'
import { useToast } from '../../components/ToastProvider'
import { api, getMe } from '../../api/auth'
import { hasAnyRole } from '../../hooks/useCurrentUser'
import { resolveAccount } from '../../api/account'
import LeadScoring from './LeadScoring'
import * as XLSX from 'xlsx'
import { 
  Search, 
  Globe, 
  Calendar, 
  Filter, 
  X, 
  Flame, 
  UserCheck, 
  ChevronDown, 
  Check, 
  RotateCcw, 
  Layers 
} from 'lucide-react'

const DetailBlock = ({ label, value, full }) => (
  <div className={`rounded-lg border border-slate-200 bg-white p-4 shadow-sm ${full ? 'sm:col-span-2 lg:col-span-3' : ''}`}>
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-1 text-sm text-slate-800">{value ?? '—'}</p>
  </div>
)

export default function CampaignList({ autoOpenKey = 0 }) {
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [deals, setDeals] = useState([])
  const [open, setOpen] = useState(false)
  const defaultForm = () => ({
    name: '',
    code: '',
    objective: '',
    channel: 'Email',
    audienceSegment: '',
    productLine: '',
    startDate: '',
    endDate: '',
    budget: '',
    expectedSpend: '',
    currency: 'USD',
    status: 'Planned',
    priority: 'Medium',
    description: '',
    complianceChecklist: '',
    externalCampaignId: '',
    utmSource: '',
    utmMedium: '',
    utmCampaign: ''
    , accountCompany: '',
    accountDomain: '',
    mobile: '',
    email: '',
    serviceOffering: '',
    callDate: '',
    callTime: '',
    isMarketingCampaign: true
  })

  const stripSuffix = (s) => String(s || '').replace(/-W\d{3}$/i, '').trim()
  const workIdFor = (baseRaw) => {
    const base = stripSuffix(baseRaw)
    if (!base) return ''
    const matched = (deals || []).filter(d => {
      const t = String(d.title || '')
      if (!t.startsWith(base)) return false
      const re = new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:-W\\d{3})?$`, 'i')
      return re.test(t)
    })
    if (matched.length === 0) return ''
    // Extract max sequence
    let max = 0
    matched.forEach(d => {
      const m = String(d.title || '').match(/-W(\d{3})$/i)
      if (m) { const n = parseInt(m[1], 10); if (!isNaN(n)) max = Math.max(max, n) }
    })
    const seq = max || 1
    return `${base}-W${String(seq).padStart(3, '0')}`
  }

  const getDealFor = (c) => {
    const id = workIdFor(c.email || c.accountCompany || c.name)
    if (!id) return null
    return deals.find(d => d.title === id)
  }

  const [expanded, setExpanded] = useState(null)
  const [form, setForm] = useState(() => defaultForm())
  const [users, setUsers] = useState([])
  const [query, setQuery] = useState('')
  const [verification, setVerification] = useState({ status: 'idle', exists: null })
  const [domainError, setDomainError] = useState('')
  const [showScoring, setShowScoring] = useState(false)
  const [scoringQuery, setScoringQuery] = useState('')
  const [scoringById, setScoringById] = useState({})
  const [scoringLoading, setScoringLoading] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletePending, setDeletePending] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState(() => defaultForm())
  const [editSaving, setEditSaving] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [assigningCampaign, setAssigningCampaign] = useState(null)
  const [assignTarget, setAssignTarget] = useState('')
  const [assignSaving, setAssignSaving] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false)
  const [bulkUploading, setBulkUploading] = useState(false)
  const [uploadedFile, setUploadedFile] = useState(null)
  const [bulkIsMarketing, setBulkIsMarketing] = useState(true)
  const dropdownRef = useRef(null)
  const { show } = useToast()
  const stagePills = {
    Planned: 'bg-slate-100 text-slate-700 border border-slate-200',
    Active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    'On Hold': 'bg-amber-100 text-amber-700 border-amber-200',
    Completed: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  }

  // Search & Filter State
  const searchInputRef = useRef(null)
  const filtersDropdownRef = useRef(null)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [datePreset, setDatePreset] = useState('all')
  const [dateMenuOpen, setDateMenuOpen] = useState(false)
  const [channelFilter, setChannelFilter] = useState('all') // 'all', 'website', 'manual', 'email', 'linkedin', etc.
  const [statusFilter, setStatusFilter] = useState([])
  const [ownerFilter, setOwnerFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const isWebsiteCampaign = (c) => {
    if (!c) return false
    const ch = String(c.channel || '').toLowerCase()
    return ch === 'website' || ch.includes('web') || Boolean(c.utmSource) || Boolean(c.utmCampaign)
  }

  const applyPreset = (preset) => {
    setDatePreset(preset)
    const now = new Date()
    if (preset === 'all') {
      setFromDate('')
      setToDate('')
    } else if (preset === 'today') {
      const d = now.toISOString().split('T')[0]
      setFromDate(d)
      setToDate(d)
    } else if (preset === 'yesterday') {
      const y = new Date(now)
      y.setDate(now.getDate() - 1)
      const d = y.toISOString().split('T')[0]
      setFromDate(d)
      setToDate(d)
    } else if (preset === '7d') {
      const past = new Date(now)
      past.setDate(now.getDate() - 7)
      setFromDate(past.toISOString().split('T')[0])
      setToDate(now.toISOString().split('T')[0])
    } else if (preset === 'thisMonth') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1)
      setFromDate(start.toISOString().split('T')[0])
      setToDate(now.toISOString().split('T')[0])
    } else if (preset === '30d') {
      const past = new Date(now)
      past.setDate(now.getDate() - 30)
      setFromDate(past.toISOString().split('T')[0])
      setToDate(now.toISOString().split('T')[0])
    }
    setDateMenuOpen(false)
  }

  const clearAllFilters = () => {
    setQuery('')
    setFromDate('')
    setToDate('')
    setDatePreset('all')
    setChannelFilter('all')
    setStatusFilter([])
    setOwnerFilter('all')
    setPriorityFilter('all')
  }

  const activeFiltersCount = (
    (query ? 1 : 0) +
    (fromDate || toDate ? 1 : 0) +
    (channelFilter !== 'all' ? 1 : 0) +
    statusFilter.length +
    (ownerFilter !== 'all' ? 1 : 0) +
    (priorityFilter !== 'all' ? 1 : 0)
  )

  const websiteCount = useMemo(() => campaigns.filter(isWebsiteCampaign).length, [campaigns])
  const todayCount = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0]
    return campaigns.filter(c => (c.createdAt || '').startsWith(todayStr)).length
  }, [campaigns])
  const highPriorityCount = useMemo(() => campaigns.filter(c => c.priority === 'High').length, [campaigns])
  const unassignedCount = useMemo(() => campaigns.filter(c => !c.owner?.name).length, [campaigns])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filtersDropdownRef.current && !filtersDropdownRef.current.contains(e.target)) {
        setFiltersOpen(false)
      }
    }
    if (filtersOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [filtersOpen])

  const confirmDelete = async () => {
    if (!confirmDeleteId) return
    setDeletePending(true)
    try {
      await deleteCampaign(confirmDeleteId)
      show('Campaign deleted successfully', 'error')
      if (expanded === confirmDeleteId) setExpanded(null)
      await fetchData()
    } catch (e) {
      show(e.response?.data?.message || 'Failed to delete campaign', 'error')
    } finally {
      setDeletePending(false)
      setConfirmDeleteId(null)
    }
  }
  const selectStageBg = {
    Planned: 'border-slate-300 text-slate-800 focus:border-slate-400 focus:ring-slate-200',
    Active: 'border-emerald-300 text-emerald-700 focus:border-emerald-500 focus:ring-emerald-200',
    'On Hold': 'border-amber-300 text-amber-700 focus:border-amber-500 focus:ring-amber-200',
    Completed: 'border-indigo-300 text-indigo-700 focus:border-indigo-500 focus:ring-indigo-200',
  }
  const stageDots = {
    Planned: 'bg-slate-400',
    Active: 'bg-emerald-500',
    'On Hold': 'bg-amber-500',
    Completed: 'bg-indigo-500',
  }

  const channelOptions = useMemo(() => (
    ['Email', 'Social Media', 'Web', 'Event', 'Other']
  ), [])

  const currencyOptions = useMemo(() => (
    ['USD', 'INR', 'EUR', 'GBP', 'AUD']
  ), [])

  const priorityOptions = useMemo(() => (
    ['Low', 'Medium', 'High']
  ), [])

  const serviceOptions = useMemo(() => (
    [
      'Dapp Development',
      'Smart Contract Audit',
      'Dapp Security Audit',
      'Token Audit',
      'Web3 KYC',
      'Web3 Security',
      'Blockchain Forensic',
      'RWA Audit',
      'Crypto Compliance & AMI',
      'Decentralized Identity (DID)',
      'NFTs Development',
      'DeFi Development',
      'LevelUp Academy'
    ]
  ), [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [cres, dres] = await Promise.all([getCampaigns(), getDeals()])
      setCampaigns(cres.data?.data || [])
      setDeals(Array.isArray(dres.data?.data) ? dres.data.data : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  // If navigated from Landing after creation, expand that campaign via ?expandId=<id>
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const idRaw = params.get('expandId')
      const id = idRaw ? Number(idRaw) : 0
      if (id && !Number.isNaN(id)) {
        setExpanded(id)
        if (!scoringById[id]) fetchScoring(id)
      }
    } catch { }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/auth/users')
        setUsers(Array.isArray(res.data?.data) ? res.data.data : [])
      } catch { }
    })()
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }
    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showDropdown])

  useEffect(() => {
    if (autoOpenKey > 0) {
      setOpen(true)
    }
  }, [autoOpenKey])

  // Company verification by domain with TLD restriction (.com, .io, .in)
  useEffect(() => {
    const raw = form.accountDomain || ''
    if (!raw) { setVerification({ status: 'idle', exists: null }); setDomainError(''); return }
    const normalized = String(raw).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')
    setDomainError('')
    setVerification({ status: 'loading', exists: null })
    const t = setTimeout(async () => {
      try {
        const res = await resolveAccount({ domain: normalized })
        const exists = !!res.data?.data?.exists
        setVerification({ status: 'done', exists })
      } catch {
        setVerification({ status: 'done', exists: false })
      }
    }, 400)
    return () => clearTimeout(t)
  }, [form.accountDomain])

  const fetchScoring = async (id) => {
    try {
      setScoringLoading(id)
      const res = await getCampaignScoring(id)
      const scoring = res.data?.scoring
      if (scoring) setScoringById(prev => ({ ...prev, [id]: scoring }))
    } catch { }
    finally { setScoringLoading(null) }
  }

  const parseTime = (t) => {
    if (!t) return { hour: '', mer: 'AM' }
    const m = String(t).match(/^(\d{1,2})(?::\d{2})?\s*(AM|PM)$/i)
    if (!m) return { hour: '', mer: 'AM' }
    return { hour: String(Number(m[1]) || ''), mer: m[2].toUpperCase() }
  }
  const composeTime = (hour, mer) => {
    if (!hour || !mer) return ''
    return `${hour}:00 ${mer}`
  }

  const toggleExpand = (id) => {
    setExpanded((prev) => {
      const next = prev === id ? null : id
      if (next && !scoringById[next]) {
        fetchScoring(next)
      }
      return next
    })
  }

  const onCreate = async () => {
    try {
      if (!form.name.trim()) { show('Name is required', 'error'); return }
      const payload = {
        ...form,
        budget: form.budget ? Number(form.budget) : null,
        expectedSpend: form.expectedSpend ? Number(form.expectedSpend) : null,
        currency: form.currency ? form.currency.toUpperCase() : null,
      }
      Object.entries(payload).forEach(([key, value]) => {
        if (value === '' || value === null) delete payload[key]
      })
      payload.status = form.status
      payload.priority = form.priority
      payload.channel = form.channel
      // Include optional account linkage fields for backend automation
      if (form.accountCompany) payload.accountCompany = form.accountCompany
      if (form.accountDomain) payload.accountDomain = form.accountDomain
      if (form.mobile) payload.mobile = String(form.mobile).trim()
      if (form.email) payload.email = String(form.email).trim()
      if (form.serviceOffering) payload.serviceOffering = form.serviceOffering
      if (form.callDate) payload.callDate = form.callDate
      if (form.callTime) payload.callTime = form.callTime
      const res = await createCampaign(payload)
      const newCampaign = res.data?.data
      setOpen(false)
      setForm(defaultForm())
      show('Campaign created successfully', 'success')
      await fetchData()
      if (newCampaign?.id) {
        setExpanded(newCampaign.id)
        const scoring = res.data?.scoring
        if (scoring) setScoringById(prev => ({ ...prev, [newCampaign.id]: scoring }))
      } else {
        setShowScoring(true)
        setScoringQuery(form.name || form.accountDomain || '')
      }
    } catch (e) {
      show(e.response?.data?.message || 'Failed to create campaign', 'error')
    }
  }

  // Download Excel template
  const downloadTemplate = () => {
    const template = [
      {
        'Company': 'Acme Corporation',
        'Name': 'John Doe',
        'Mobile number': '+1 555-0192',
        'Email': 'john.doe@acme.com',
        'Company domain': 'acme.com',
        'Service': 'Smart Contract Audit',
        'Status': 'Planned',
        'Priority': 'High',
        'Description': 'Interested in enterprise security audit'
      },
      {
        'Company': 'Starlight Media',
        'Name': 'Sarah Connor',
        'Mobile number': '+1 555-0148',
        'Email': 'sarah@starlight.io',
        'Company domain': 'starlight.io',
        'Service': 'Dapp Development',
        'Status': 'Active',
        'Priority': 'Medium',
        'Description': 'Requested full product demo'
      },
      {
        'Company': 'Apex Logistics',
        'Name': 'Michael Johnson',
        'Mobile number': '+1 555-0173',
        'Email': 'm.johnson@apexlogistics.com',
        'Company domain': 'apexlogistics.com',
        'Service': 'Crypto Compliance & AMI',
        'Status': 'Completed',
        'Priority': 'Low',
        'Description': 'Follow-up regarding Q3 compliance audit'
      }
    ]
    const ws = XLSX.utils.json_to_sheet(template)
    ws['!cols'] = [
      { wch: 20 }, { wch: 18 }, { wch: 16 }, { wch: 26 },
      { wch: 20 }, { wch: 24 }, { wch: 14 },
      { wch: 12 }, { wch: 40 }
    ]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Campaign_Upload_Template')
    XLSX.writeFile(wb, 'Campaign_Upload_Template.xlsx')
    show('Template downloaded successfully', 'success')
  }

  // Handle bulk upload
  const handleBulkUpload = async () => {
    if (!uploadedFile) {
      show('Please select a file', 'error')
      return
    }

    // Pre-flight session check
    try {
      await getMe()
    } catch (e) {
      const status = e?.response?.status
      const msg = e?.response?.data?.message || (status === 401 ? 'Session expired or not authorized. Please log in again.' : 'Not authorized to perform bulk import')
      show(msg, 'error')
      return
    }

    setBulkUploading(true)
    try {
      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target.result)
          const workbook = XLSX.read(data, { type: 'array', cellDates: true })

          if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
            show('Invalid Excel file structure', 'error')
            setBulkUploading(false)
            return
          }

          const campaigns = []

          workbook.SheetNames.forEach((sheetName) => {
            const worksheet = workbook.Sheets[sheetName]
            if (!worksheet) return

            // Handle merged cells
            if (worksheet['!merges']) {
              worksheet['!merges'].forEach((range) => {
                const startCellRef = XLSX.utils.encode_cell(range.s)
                const startCell = worksheet[startCellRef]
                if (startCell) {
                  for (let R = range.s.r; R <= range.e.r; ++R) {
                    for (let C = range.s.c; C <= range.e.c; ++C) {
                      const cellRef = XLSX.utils.encode_cell({ r: R, c: C })
                      if (!worksheet[cellRef] || worksheet[cellRef].v === undefined) {
                        worksheet[cellRef] = { ...startCell }
                      }
                    }
                  }
                }
              })
            }

            const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' })
            if (!rows || rows.length === 0) return

            rows.forEach((row, idx) => {
              const getRowVal = (...keys) => {
                const rowKeys = Object.keys(row)
                for (const key of keys) {
                  const match = rowKeys.find(k => k.trim().toLowerCase() === key.trim().toLowerCase())
                  if (match && row[match] !== undefined && row[match] !== null && String(row[match]).trim() !== '') {
                    let val = row[match]
                    if (val instanceof Date) {
                      return val.toISOString().split('T')[0]
                    }
                    return String(val).trim()
                  }
                }
                return ''
              }

              const name = getRowVal('Name', 'Campaign Name', 'Title', 'Full Name', 'Lead Name')
              const accountCompany = getRowVal('Company', 'Company Name', 'Entity Name', 'Entity name', 'Entity', 'Organization', 'Business Name')
              let email = getRowVal('Email', 'Email Address', 'Email ID', 'EmailId', 'Mail', 'Mail ID', 'MailId', 'E-Mail', 'E-mail Address', 'Contact Email', 'Work Email', 'Primary Email')
              if (email && (!email.includes('@') || !email.includes('.'))) email = ''
              const mobile = getRowVal('Mobile number', 'Mobile', 'Phone', 'Phone Number', 'Contact Number', 'Tel')
              const serviceOffering = getRowVal('Service', 'Service Offering', 'Offering', 'Product', 'Industry')
              const description = getRowVal('Description', 'Notes', 'Details', 'Comment', 'Remarks')
              const rawDomain = getRowVal('Company domain', 'Company Domain', 'CompanyDomain', 'Company_Domain', 'Domain', 'Website', 'Company Website', 'CompanyWebsite', 'Account Domain', 'Account domain', 'URL', 'Web Address', 'Domain Name', 'DomainName', 'Site', 'Web Site', 'Host', 'Hostname')
              let accountDomain = rawDomain ? String(rawDomain).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].split('?')[0].trim() : ''
              if (!accountDomain && email && email.includes('@')) {
                const parts = email.split('@')
                const ext = parts[1] ? parts[1].trim().toLowerCase() : ''
                const genericMails = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'mail.com', 'protonmail.com', 'aol.com', 'gmx.com', 'zoho.com']
                if (ext && ext.includes('.') && !genericMails.includes(ext)) {
                  accountDomain = ext
                }
              }
              const nameVal = name || accountCompany || (email ? email.split('@')[0] : '') || mobile || `${sheetName} Row #${idx + 1}`

              const rawStatus = getRowVal('Status', 'Stage', 'Campaign Stage', 'Lead Status') || ''
              let cleanStatus = 'Planned'
              const sLower = rawStatus.toLowerCase()
              if (['active', 'in progress', 'running', 'live'].includes(sLower)) cleanStatus = 'Active'
              else if (['on hold', 'onhold', 'hold', 'paused', 'pending'].includes(sLower)) cleanStatus = 'On Hold'
              else if (['completed', 'done', 'closed', 'finished'].includes(sLower)) cleanStatus = 'Completed'

              const rawPriority = getRowVal('Priority', 'Urgency') || ''
              let cleanPriority = 'Medium'
              const pLower = rawPriority.toLowerCase()
              if (['high', 'urgent', 'critical', 'p1'].includes(pLower)) cleanPriority = 'High'
              else if (['low', 'minor', 'p3'].includes(pLower)) cleanPriority = 'Low'

              campaigns.push({
                name: nameVal,
                accountCompany,
                accountDomain: accountDomain || null,
                mobile,
                serviceOffering,
                email: email || null,
                description,
                channel: 'Manual',
                status: cleanStatus,
                priority: cleanPriority,
                isMarketingCampaign: bulkIsMarketing
              })
            })
          })

          if (campaigns.length === 0) {
            show('No valid records found in Excel file', 'error')
            setBulkUploading(false)
            return
          }

          // Send to backend
          const response = await api.post('/campaigns/bulk', { campaigns })
          const result = response.data?.data

          if (result.success > 0) {
            show(`Successfully created ${result.success} campaign(s)`, 'success')
          }
          if (result.failed > 0) {
            show(`${result.failed} campaign(s) failed. Check console for details.`, 'warning')
            console.error('Failed campaigns:', result.errors)
          }

          setBulkUploadOpen(false)
          setUploadedFile(null)
          setBulkIsMarketing(false)
          await fetchData()
        } catch (parseError) {
          const status = parseError?.response?.status
          const msg = parseError?.response?.data?.message || (status === 401 ? 'Session expired or not authorized. Please log in again.' : 'Failed to parse/import Excel file')
          show(msg, 'error')
          console.error(parseError)
        } finally {
          setBulkUploading(false)
        }
      }
      reader.readAsArrayBuffer(uploadedFile)
    } catch (err) {
      show('Failed to process bulk upload', 'error')
      setBulkUploading(false)
    }
  }

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      // 1. Text Query (Omni-search across name, company, domain, email, phone, code, channel, service, utm)
      if (query.trim()) {
        const q = query.toLowerCase()
        const haystack = [
          c.name,
          c.code,
          c.channel,
          c.objective,
          c.audienceSegment,
          c.productLine,
          c.owner?.name,
          c.accountCompany,
          c.accountDomain,
          c.mobile,
          c.email,
          c.description,
          c.serviceOffering,
          c.utmSource,
          c.utmMedium,
          c.utmCampaign
        ].filter(Boolean).map(v => String(v).toLowerCase())
        
        const matches = haystack.some(val => val.includes(q))
        if (!matches) return false
      }

      // 2. Date filtering
      if (fromDate || toDate) {
        const created = new Date(c.createdAt || c.updatedAt)
        const start = fromDate ? new Date(fromDate) : new Date(0)
        start.setHours(0, 0, 0, 0)
        const end = toDate ? new Date(toDate) : new Date()
        end.setHours(23, 59, 59, 999)
        if (created < start || created > end) return false
      }

      // 3. Channel & Website origin
      if (channelFilter === 'website') {
        if (!isWebsiteCampaign(c)) return false
      } else if (channelFilter !== 'all' && channelFilter) {
        if (String(c.channel || '').toLowerCase() !== channelFilter.toLowerCase()) return false
      }

      // 4. Status filter
      if (statusFilter.length > 0) {
        const st = c.status || 'Planned'
        if (!statusFilter.includes(st)) return false
      }

      // 5. Owner filter
      if (ownerFilter === 'unassigned') {
        if (c.owner?.name) return false
      } else if (ownerFilter !== 'all' && ownerFilter) {
        if (String(c.owner?.id) !== String(ownerFilter) && String(c.ownerId) !== String(ownerFilter)) return false
      }

      // 6. Priority filter
      if (priorityFilter !== 'all' && priorityFilter) {
        if (c.priority !== priorityFilter) return false
      }

      return true
    })
  }, [campaigns, query, fromDate, toDate, channelFilter, statusFilter, ownerFilter, priorityFilter])

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const totalPages = Math.ceil(filtered.length / itemsPerPage)

  useEffect(() => {
    setCurrentPage(1)
  }, [query, fromDate, toDate, channelFilter, statusFilter, ownerFilter, priorityFilter])

  const paginatedCampaigns = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    return filtered.slice(start, start + itemsPerPage)
  }, [filtered, currentPage])

  return (
    <div className="space-y-4 w-full max-w-full overflow-hidden p-1">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Campaigns</h2>
          <p className="text-xs text-slate-500">Lead capture records, marketing campaigns, and website inquiries</p>
        </div>
      </div>

      {/* Main Omni-Search & Filter Suite */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-3.5">
        
        {/* Row 1: Omni-Search Bar & Action Controls */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Omni-Search Input */}
          <div className="relative flex-1 group">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors group-focus-within:text-indigo-600" />
            <input
              ref={searchInputRef}
              className="w-full pl-10 pr-24 py-2.5 bg-slate-50/70 hover:bg-slate-50 border border-slate-200/90 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all shadow-2xs"
              placeholder="Search leads, companies, domains, emails..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-auto">
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100 transition-colors"
                  title="Clear query"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded shadow-2xs">
                ⌘K
              </kbd>
            </div>
          </div>

          {/* Right Controls: Date Selector, More Filters Popover, and + New */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            
            {/* Date Preset & Range Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setDateMenuOpen(prev => !prev)}
                className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-2xs ${
                  fromDate || toDate
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                <span>
                  {datePreset === 'today' ? 'Today' :
                   datePreset === 'yesterday' ? 'Yesterday' :
                   datePreset === '7d' ? 'Last 7 Days' :
                   datePreset === 'thisMonth' ? 'This Month' :
                   datePreset === '30d' ? 'Last 30 Days' :
                   fromDate && toDate ? `${fromDate} → ${toDate}` :
                   fromDate ? `From ${fromDate}` :
                   toDate ? `To ${toDate}` :
                   'Date Range'}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {dateMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-72 bg-white rounded-xl border border-slate-200 shadow-xl p-3 z-30 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-800">Date Presets</span>
                    {(fromDate || toDate) && (
                      <button onClick={() => applyPreset('all')} className="text-[11px] font-semibold text-rose-600 hover:underline">Reset</button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button onClick={() => applyPreset('today')} className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-left transition-colors ${datePreset === 'today' ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'}`}>Today</button>
                    <button onClick={() => applyPreset('yesterday')} className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-left transition-colors ${datePreset === 'yesterday' ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'}`}>Yesterday</button>
                    <button onClick={() => applyPreset('7d')} className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-left transition-colors ${datePreset === '7d' ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'}`}>Last 7 Days</button>
                    <button onClick={() => applyPreset('thisMonth')} className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-left transition-colors ${datePreset === 'thisMonth' ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'}`}>This Month</button>
                    <button onClick={() => applyPreset('30d')} className={`col-span-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left transition-colors ${datePreset === '30d' ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'}`}>Last 30 Days</button>
                  </div>
                  <div className="border-t border-slate-100 pt-2.5 space-y-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Custom Range</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">From</label>
                        <input
                          type="date"
                          value={fromDate}
                          onChange={e => { setFromDate(e.target.value); setDatePreset('custom') }}
                          className="w-full text-xs px-2 py-1 rounded border border-slate-200 bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">To</label>
                        <input
                          type="date"
                          value={toDate}
                          onChange={e => { setToDate(e.target.value); setDatePreset('custom') }}
                          className="w-full text-xs px-2 py-1 rounded border border-slate-200 bg-slate-50"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Expandable "Filters" Popover */}
            <div className="relative" ref={filtersDropdownRef}>
              <button
                type="button"
                onClick={() => setFiltersOpen(prev => !prev)}
                className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-2xs ${
                  activeFiltersCount > 0
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-100 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-white text-indigo-700">
                    {activeFiltersCount}
                  </span>
                )}
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {filtersOpen && (
                <div className="absolute right-0 mt-1.5 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 z-40 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-1.5">
                      <Filter className="w-4 h-4 text-indigo-600" />
                      <span className="text-sm font-bold text-slate-900">Advanced Filters</span>
                    </div>
                    {activeFiltersCount > 0 && (
                      <button
                        onClick={clearAllFilters}
                        className="text-xs font-semibold text-rose-600 hover:underline flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Clear All
                      </button>
                    )}
                  </div>

                  {/* Filter 1: Status */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      Status
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {['Planned', 'Active', 'On Hold', 'Completed'].map(st => {
                        const active = statusFilter.includes(st)
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setStatusFilter(prev => active ? prev.filter(s => s !== st) : [...prev, st])
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all flex items-center gap-1 ${
                              active
                                ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {active && <Check className="w-3 h-3 text-indigo-600" />}
                            {st}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Filter 2: Channel */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      Channel / Source
                    </label>
                    <select
                      value={channelFilter}
                      onChange={e => setChannelFilter(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value="all">All Channels</option>
                      <option value="website">🌐 Website</option>
                      <option value="manual">👤 Manual Entry</option>
                      <option value="email">✉️ Email</option>
                      <option value="linkedin">💼 LinkedIn</option>
                      <option value="external api">⚡ External API</option>
                      <option value="social media">📱 Social Media</option>
                      <option value="referral">🤝 Referral</option>
                    </select>
                  </div>

                  {/* Filter 3: Assigned Owner */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      👤 Assigned Owner
                    </label>
                    <select
                      value={ownerFilter}
                      onChange={e => setOwnerFilter(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value="all">All Owners & Reps</option>
                      <option value="unassigned">⏳ Unassigned Only</option>
                      {users.map(u => (
                        <option key={u.id} value={u.id}>{u.name || u.email}</option>
                      ))}
                    </select>
                  </div>

                  {/* Filter 4: Priority */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      Priority
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {['all', 'High', 'Medium', 'Low'].map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPriorityFilter(p)}
                          className={`px-2 py-1.5 rounded-lg text-xs font-medium text-center border transition-all ${
                            priorityFilter === p
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {p === 'all' ? 'All' : p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500">{filtered.length} matching</span>
                    <button
                      onClick={() => setFiltersOpen(false)}
                      className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* + New Button with Dropdown */}
            <div className="relative flex-shrink-0" ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 text-xs font-semibold shadow-xs shadow-indigo-200 active:scale-[0.98] transition-all"
              >
                <span>+ New</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl shadow-xl bg-white border border-slate-200 z-50 overflow-hidden">
                  <div className="py-1">
                    <button
                      onClick={() => { setShowDropdown(false); setOpen(true); }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <span>📝</span> Manual Entry
                    </button>
                    <button
                      onClick={() => { setShowDropdown(false); setBulkUploadOpen(true); }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <span>📊</span> Bulk Upload (Excel)
                    </button>
                    <button
                      onClick={() => { setShowDropdown(false); downloadTemplate(); }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <span>⬇️</span> Download Template
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Row 2: Quick-Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
          
          {/* All */}
          <button
            type="button"
            onClick={clearAllFilters}
            className={`px-3.5 py-1.5 rounded-full text-xs shrink-0 transition-all border flex items-center gap-1.5 active:scale-[0.98] ${
              activeFiltersCount === 0
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs font-semibold'
                : 'bg-slate-100/70 hover:bg-slate-200/70 text-slate-600 border-slate-200/80 hover:border-slate-300 font-medium'
            }`}
          >
            <span>All</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeFiltersCount === 0 ? 'bg-white/20 text-white font-bold' : 'bg-white text-slate-700 border border-slate-200/60 font-semibold shadow-2xs'}`}>
              {campaigns.length}
            </span>
          </button>

          {/* Website Inquiries */}
          <button
            type="button"
            onClick={() => setChannelFilter(channelFilter === 'website' ? 'all' : 'website')}
            className={`px-3.5 py-1.5 rounded-full text-xs shrink-0 transition-all border flex items-center gap-1.5 active:scale-[0.98] ${
              channelFilter === 'website'
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs shadow-blue-200 font-semibold'
                : 'bg-blue-50/60 hover:bg-blue-100/70 text-blue-700 border-blue-200/70 hover:border-blue-300 font-medium'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Website Inquiries</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${channelFilter === 'website' ? 'bg-white/20 text-white font-bold' : 'bg-white text-blue-800 border border-blue-200/60 font-semibold shadow-2xs'}`}>
              {websiteCount}
            </span>
          </button>

          {/* Added Today */}
          <button
            type="button"
            onClick={() => applyPreset(datePreset === 'today' ? 'all' : 'today')}
            className={`px-3.5 py-1.5 rounded-full text-xs shrink-0 transition-all border flex items-center gap-1.5 active:scale-[0.98] ${
              datePreset === 'today'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs shadow-indigo-200 font-semibold'
                : 'bg-indigo-50/60 hover:bg-indigo-100/70 text-indigo-700 border-indigo-200/70 hover:border-indigo-300 font-medium'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Added Today</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${datePreset === 'today' ? 'bg-white/20 text-white font-bold' : 'bg-white text-indigo-800 border border-indigo-200/60 font-semibold shadow-2xs'}`}>
              {todayCount}
            </span>
          </button>

          {/* High Priority */}
          <button
            type="button"
            onClick={() => setPriorityFilter(priorityFilter === 'High' ? 'all' : 'High')}
            className={`px-3.5 py-1.5 rounded-full text-xs shrink-0 transition-all border flex items-center gap-1.5 active:scale-[0.98] ${
              priorityFilter === 'High'
                ? 'bg-amber-600 text-white border-amber-600 shadow-xs shadow-amber-200 font-semibold'
                : 'bg-amber-50/60 hover:bg-amber-100/70 text-amber-800 border-amber-200/70 hover:border-amber-300 font-medium'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>High Priority</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${priorityFilter === 'High' ? 'bg-white/20 text-white font-bold' : 'bg-white text-amber-800 border border-amber-200/60 font-semibold shadow-2xs'}`}>
              {highPriorityCount}
            </span>
          </button>

          {/* Unassigned */}
          <button
            type="button"
            onClick={() => setOwnerFilter(ownerFilter === 'unassigned' ? 'all' : 'unassigned')}
            className={`px-3.5 py-1.5 rounded-full text-xs shrink-0 transition-all border flex items-center gap-1.5 active:scale-[0.98] ${
              ownerFilter === 'unassigned'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs shadow-emerald-200 font-semibold'
                : 'bg-emerald-50/60 hover:bg-emerald-100/70 text-emerald-800 border-emerald-200/70 hover:border-emerald-300 font-medium'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Unassigned</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${ownerFilter === 'unassigned' ? 'bg-white/20 text-white font-bold' : 'bg-white text-emerald-800 border border-emerald-200/60 font-semibold shadow-2xs'}`}>
              {unassignedCount}
            </span>
          </button>
        </div>

        {/* Row 3: Active Filters Removable Badges */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-400 font-medium text-[11px]">Active Filters:</span>

            {query && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs">
                <span>Search: <strong>"{query}"</strong></span>
                <button onClick={() => setQuery('')} className="hover:text-slate-900 ml-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}

            {channelFilter === 'website' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs">
                <Globe className="w-3 h-3" />
                <span>Channel: <strong>Website</strong></span>
                <button onClick={() => setChannelFilter('all')} className="hover:text-blue-900 ml-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}

            {channelFilter !== 'all' && channelFilter !== 'website' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs">
                <span>Channel: <strong>{channelFilter}</strong></span>
                <button onClick={() => setChannelFilter('all')} className="hover:text-slate-900 ml-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}

            {(fromDate || toDate) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs">
                <Calendar className="w-3 h-3" />
                <span>Date: <strong>{datePreset !== 'custom' ? datePreset : `${fromDate || 'start'} → ${toDate || 'end'}`}</strong></span>
                <button onClick={() => applyPreset('all')} className="hover:text-indigo-900 ml-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}

            {statusFilter.map(st => (
              <span key={st} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs">
                <span>Status: <strong>{st}</strong></span>
                <button onClick={() => setStatusFilter(prev => prev.filter(s => s !== st))} className="hover:text-slate-900 ml-0.5"><X className="w-3 h-3" /></button>
              </span>
            ))}

            {ownerFilter === 'unassigned' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs">
                <span>Owner: <strong>Unassigned</strong></span>
                <button onClick={() => setOwnerFilter('all')} className="hover:text-emerald-900 ml-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}

            {ownerFilter !== 'all' && ownerFilter !== 'unassigned' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs">
                <span>Owner: <strong>{users.find(u => String(u.id) === String(ownerFilter))?.name || ownerFilter}</strong></span>
                <button onClick={() => setOwnerFilter('all')} className="hover:text-emerald-900 ml-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}

            {priorityFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs">
                <Flame className="w-3 h-3 text-amber-500" />
                <span>Priority: <strong>{priorityFilter}</strong></span>
                <button onClick={() => setPriorityFilter('all')} className="hover:text-amber-900 ml-0.5"><X className="w-3 h-3" /></button>
              </span>
            )}

            <button
              onClick={clearAllFilters}
              className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 hover:underline ml-auto"
            >
              Clear All ({activeFiltersCount})
            </button>
          </div>
        )}
      </div>

      <div className="rounded-lg border bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <div className="min-w-[1200px]">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="text-left px-4 py-2 w-12"></th>
                  <th className="text-left px-4 py-2">Name</th>
                  <th className="text-left px-4 py-2">Added By</th>
                  <th className="text-left px-4 py-2">Channel</th>
                  <th className="text-left px-4 py-2">Leads</th>
                  <th className="text-left px-4 py-2">Owner</th>
                  <th className="text-left px-4 py-2">Priority</th>
                  <th className="text-left px-4 py-2">Company</th>
                  <th className="text-left px-4 py-2">Company domain</th>
                  <th className="text-left px-4 py-2">Service</th>
                  <th className="text-left px-4 py-2">Mobile</th>
                  <th className="text-left px-4 py-2">Email</th>
                  <th className="text-left px-4 py-2">Assigned</th>
                  <th className="text-left px-4 py-2">Created At</th>
                  <th className="text-left px-4 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">{
                loading ? (
                  <tr><td className="px-4 py-3" colSpan={15}>Loading...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td className="px-4 py-3 text-slate-500" colSpan={15}>No campaigns</td></tr>
                ) : paginatedCampaigns.map(c => (
                  <Fragment key={c.id}>
                    <tr className="hover:bg-slate-50">
                      <td className="px-4 py-3 align-top">
                        <button
                          onClick={() => toggleExpand(c.id)}
                          className="h-6 w-6 rounded-full border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          {expanded === c.id ? '−' : '+'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-900 font-medium">{c.name}</td>
                      <td className="px-4 py-3 text-slate-700">
                        <span className="inline-flex items-center gap-1 font-medium text-xs text-slate-700 bg-slate-100/80 px-2 py-0.5 rounded border border-slate-200" title={c.uploadedBy?.email || c.uploadedByName}>
                          👤 {c.uploadedBy?.name || c.uploadedByName || 'Admin'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {isWebsiteCampaign(c) ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200/80">
                            <Globe className="w-3 h-3 text-blue-500" />
                            <span>Website</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-700 font-medium">{c.channel || '-'}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{c.leadsGenerated ?? 0}</td>
                      <td className="px-4 py-3 text-slate-700">{c.owner?.name || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">{c.priority || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">{c.accountCompany || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">{c.accountDomain || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">{c.serviceOffering || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">{c.mobile || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">
                        <div className="flex items-center gap-2">
                          <span>{c.email || '-'}</span>
                          {c.email ? (() => { const id = workIdFor(c.email); return id ? (<span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 border border-slate-200" title={id}>{id}</span>) : null })() : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-center justify-center gap-1">
                          {(() => {
                            const deal = getDealFor(c)
                            const isAssigned = c.owner || deal

                            return (
                              <>
                                {isAssigned ? (
                                  <div
                                    onClick={() => c.owner && show(`Working on it: ${c.owner.name}`, 'success')}
                                    className="h-3 w-3 rounded-full bg-emerald-500 cursor-pointer shadow-sm hover:ring-4 hover:ring-emerald-100 transition-all"
                                    title={c.owner ? `Assigned to ${c.owner.name}` : 'Assigned (Deal Linked)'}
                                  />
                                ) : (
                                  <span className="text-slate-400 text-xs">—</span>
                                )}
                                {deal && deal.stage && deal.stage !== 'New' && (
                                  <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 whitespace-nowrap">
                                    {deal.stage}
                                  </span>
                                )}
                              </>
                            )
                          })()}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {c.createdAt ? (
                          <div className="text-xs">
                            <div className="font-medium">{new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                            <div className="text-slate-500">{new Date(c.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}</div>
                          </div>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => { setAssigningCampaign(c); setAssignTarget(String(c.campaignOwnerId || '')); setAssignOpen(true) }}
                            className="text-xs px-2 py-1 rounded border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                          >
                            Assign
                          </button>
                          <button onClick={() => {
                            setEditingId(c.id); setEditForm({
                              name: c.name || '', code: c.code || '', objective: c.objective || '', channel: c.channel || 'Email', audienceSegment: c.audienceSegment || '', productLine: c.productLine || '', startDate: c.startDate || '', endDate: c.endDate || '', budget: c.budget ?? '', expectedSpend: c.expectedSpend ?? '', currency: c.currency || 'USD', status: c.status || 'Planned', priority: c.priority || 'Medium', description: c.description || '', complianceChecklist: c.complianceChecklist || '', externalCampaignId: c.externalCampaignId || '', utmSource: c.utmSource || '', utmMedium: c.utmMedium || '', utmCampaign: c.utmCampaign || '', accountCompany: c.accountCompany || '', accountDomain: c.accountDomain || '', mobile: c.mobile || '', email: c.email || '', serviceOffering: c.serviceOffering || '', callDate: c.callDate || '', callTime: c.callTime || ''
                            }); setEditOpen(true);
                          }} className="text-xs px-2 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50">Edit</button>
                          <button onClick={() => setConfirmDeleteId(c.id)} className="text-xs px-2 py-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50">Delete</button>
                        </div>
                      </td>
                    </tr>
                    {expanded === c.id && (
                      <tr className="bg-slate-50/60">
                        <td colSpan={15} className="px-6 py-5">
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <DetailBlock label="Added By" value={c.uploadedBy?.name || c.uploadedByName || 'Admin'} />
                            <DetailBlock label="Objective" value={c.objective} />
                            <DetailBlock label="Audience segment" value={c.audienceSegment} />
                            <DetailBlock label="Product line" value={c.productLine} />
                            <DetailBlock label="Expected spend" value={c.expectedSpend != null ? `${c.currency || 'USD'} ${Number(c.expectedSpend).toLocaleString()}` : null} />
                            <DetailBlock label="Planned leads" value={c.plannedLeads != null ? Number(c.plannedLeads).toLocaleString() : null} />
                            <DetailBlock label="Campaign code" value={c.code} />
                            <DetailBlock label="External campaign ID" value={c.externalCampaignId} />
                            <DetailBlock label="UTM source" value={c.utmSource} />
                            <DetailBlock label="UTM medium" value={c.utmMedium} />
                            <DetailBlock label="UTM campaign" value={c.utmCampaign} />
                            <DetailBlock label="Service offering" value={c.serviceOffering} />
                            <DetailBlock label="Call schedule" value={[c.callDate, c.callTime].filter(Boolean).join(' ')} />
                          </div>
                          <div className="mt-4 grid grid-cols-1 gap-4">
                            <DetailBlock label="Description" value={c.description} full />
                            <DetailBlock label="Compliance checklist" value={c.complianceChecklist} full />
                          </div>
                          <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-semibold text-slate-900">Scoring</h4>
                              {scoringLoading === c.id && <span className="text-xs text-slate-500">Calculating…</span>}
                            </div>
                            {(() => {
                              const s = scoringById[c.id]; return s ? (
                                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                  <div className="rounded-md border px-3 py-2">
                                    <div className="text-xs text-slate-500">Score</div>
                                    <div className="text-lg font-semibold text-slate-900">{s.total_score}</div>
                                  </div>
                                  <div className="rounded-md border px-3 py-2">
                                    <div className="text-xs text-slate-500">Grade</div>
                                    <div className="text-lg font-semibold text-slate-900">{s.grade}</div>
                                  </div>
                                  <div className="rounded-md border px-3 py-2">
                                    <div className="text-xs text-slate-500">Status</div>
                                    <div className="text-sm font-medium text-slate-800">{s.status}</div>
                                  </div>
                                  <div className="rounded-md border px-3 py-2 flex items-center gap-2">
                                    <div className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${s.total_score > 70 ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                                      {s.total_score > 70 ? 'Hot Campaign' : 'Not Hot'}
                                    </div>
                                  </div>
                                  <div className="sm:col-span-2 lg:col-span-4 rounded-md border px-3 py-2">
                                    <div className="text-xs text-slate-500">Recommendation</div>
                                    <div className="text-sm text-slate-800">{s.recommendation}</div>
                                  </div>
                                </div>
                              ) : (
                                <div className="mt-2 text-sm text-slate-600">No scoring available.</div>
                              );
                            })()}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination Controls */}
        {!loading && filtered.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
            <div className="flex flex-1 justify-between sm:hidden">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="relative ml-3 inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-slate-700">
                  Showing <span className="font-medium">{Math.min((currentPage - 1) * itemsPerPage + 1, filtered.length)}</span> to <span className="font-medium">{Math.min(currentPage * itemsPerPage, filtered.length)}</span> of <span className="font-medium">{filtered.length}</span> results
                </p>
              </div>
              <div>
                <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center rounded-l-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                  >
                    <span className="sr-only">Previous</span>
                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                    </svg>
                  </button>
                  <span className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-900 ring-1 ring-inset ring-slate-300 focus:outline-offset-0">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center rounded-r-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                  >
                    <span className="sr-only">Next</span>
                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                    </svg>
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Campaign" actions={
        <div className="flex items-center gap-2">
          <button onClick={() => setOpen(false)} className="px-3 py-2 rounded-md border">Cancel</button>
          <button onClick={onCreate} disabled={!!domainError} className={`px-3 py-2 rounded-md text-white ${domainError ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600'}`}>Save & View</button>
        </div>
      }>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="md:col-span-2 xl:col-span-3">
            <label className="block text-sm text-slate-700">Name</label>
            <input className="w-full px-3 py-2 border rounded-md" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div className="md:col-span-2 xl:col-span-1">
            <label className="block text-sm text-slate-700">Campaign code</label>
            <input className="w-full px-3 py-2 border rounded-md" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Objective</label>
            <input className="w-full px-3 py-2 border rounded-md" value={form.objective} onChange={e => setForm(f => ({ ...f, objective: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Channel</label>
            <select className="w-full px-3 py-2 border rounded-md" value={form.channel} onChange={e => setForm(f => ({ ...f, channel: e.target.value }))}>
              {channelOptions.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-slate-700">Audience segment</label>
            <input className="w-full px-3 py-2 border rounded-md" value={form.audienceSegment} onChange={e => setForm(f => ({ ...f, audienceSegment: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Product line</label>
            <input className="w-full px-3 py-2 border rounded-md" value={form.productLine} onChange={e => setForm(f => ({ ...f, productLine: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Budget</label>
            <input className="w-full px-3 py-2 border rounded-md" type="number" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Expected spend</label>
            <input className="w-full px-3 py-2 border rounded-md" type="number" value={form.expectedSpend} onChange={e => setForm(f => ({ ...f, expectedSpend: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Currency</label>
            <select className="w-full px-3 py-2 border rounded-md" value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}>
              {currencyOptions.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-slate-700">Start date</label>
            <input className="w-full px-3 py-2 border rounded-md" type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">End date</label>
            <input className="w-full px-3 py-2 border rounded-md" type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Priority</label>
            <select className="w-full px-3 py-2 border rounded-md" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
              {priorityOptions.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-slate-700">External campaign ID</label>
            <input className="w-full px-3 py-2 border rounded-md" value={form.externalCampaignId} onChange={e => setForm(f => ({ ...f, externalCampaignId: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">UTM source</label>
            <input className="w-full px-3 py-2 border rounded-md" value={form.utmSource} onChange={e => setForm(f => ({ ...f, utmSource: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">UTM medium</label>
            <input className="w-full px-3 py-2 border rounded-md" value={form.utmMedium} onChange={e => setForm(f => ({ ...f, utmMedium: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">UTM campaign</label>
            <input className="w-full px-3 py-2 border rounded-md" value={form.utmCampaign} onChange={e => setForm(f => ({ ...f, utmCampaign: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Preferred call date</label>
            <input className="w-full px-3 py-2 border rounded-md" type="date" value={form.callDate || ''} onChange={e => setForm(f => ({ ...f, callDate: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Preferred call time</label>
            {(() => {
              const { hour, mer } = parseTime(form.callTime); return (
                <div className="flex items-center gap-2">
                  <select className="px-3 py-2 border rounded-md" value={hour} onChange={e => { const h = e.target.value; setForm(f => ({ ...f, callTime: composeTime(h, parseTime(f.callTime).mer) })) }}>
                    {['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(h => <option key={h} value={h}>{h || '—'}</option>)}
                  </select>
                  <select className="px-3 py-2 border rounded-md" value={mer} onChange={e => { const m = e.target.value; setForm(f => ({ ...f, callTime: composeTime(parseTime(f.callTime).hour, m) })) }}>
                    {['AM', 'PM'].map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              )
            })()}
          </div>
          <div className="md:col-span-2 xl:col-span-3">
            <label className="block text-sm text-slate-700">Description</label>
            <textarea className="w-full px-3 py-2 border rounded-md" rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="md:col-span-2 xl:col-span-3">
            <label className="block text-sm text-slate-700">Compliance checklist</label>
            <textarea className="w-full px-3 py-2 border rounded-md" rows={2} value={form.complianceChecklist} onChange={e => setForm(f => ({ ...f, complianceChecklist: e.target.value }))} />
          </div>

          <div className="md:col-span-2 xl:col-span-3 mt-2 border-t pt-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div>
                <label className="block text-sm text-slate-700">Company Name</label>
                <input className="w-full px-3 py-2 border rounded-md" value={form.accountCompany} onChange={e => setForm(f => ({ ...f, accountCompany: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-slate-700">Company domain</label>
                <input className="w-full px-3 py-2 border rounded-md" placeholder="example.com" value={form.accountDomain} onChange={e => setForm(f => ({ ...f, accountDomain: e.target.value }))} />
                {form.accountDomain ? (
                  <div className="mt-1 text-xs">
                    {domainError && <div className="text-rose-600">{domainError}</div>}
                    {verification.status === 'loading' && <span className="text-slate-500">Checking...</span>}
                    {verification.status === 'done' && verification.exists === true && <span className="text-emerald-600">✅ Verified organization.</span>}
                    {verification.status === 'done' && verification.exists === false && <span className="text-amber-600"> New company</span>}
                  </div>
                ) : null}
              </div>
              <div>
                <label className="block text-sm text-slate-700">Mobile number</label>
                <input className="w-full px-3 py-2 border rounded-md" placeholder="9876543210" value={form.mobile} onChange={e => setForm(f => ({ ...f, mobile: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-slate-700">Email</label>
                <input className="w-full px-3 py-2 border rounded-md" placeholder="name@gmail.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-slate-700">Choose a Service</label>
                <select
                  className="w-full px-3 py-2 border rounded-md"
                  value={form.serviceOffering}
                  onChange={e => setForm(f => ({ ...f, serviceOffering: e.target.value }))}
                >
                  {serviceOptions.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={assignOpen} onClose={() => !assignSaving && setAssignOpen(false)} title="Assign Campaign" actions={
        <div className="flex items-center gap-2">
          <button onClick={() => setAssignOpen(false)} disabled={assignSaving} className="px-3 py-2 rounded border">Cancel</button>
          <button
            onClick={async () => {
              if (!assigningCampaign || !assignTarget) return
              setAssignSaving(true)
              try {
                await updateCampaign(assigningCampaign.id, { campaignOwnerId: Number(assignTarget) })
                show('Campaign assigned successfully', 'success')
                setAssignOpen(false)
                setAssignTarget('')
                setAssigningCampaign(null)
                await fetchData()
              } catch (e) {
                show(e.response?.data?.message || 'Failed to assign campaign', 'error')
              } finally { setAssignSaving(false) }
            }}
            disabled={!assignTarget || assignSaving}
            className={`px-3 py-2 rounded text-white ${!assignTarget || assignSaving ? 'bg-indigo-400' : 'bg-indigo-600'}`}
          >{assignSaving ? 'Assigning…' : 'Assign'}</button>
        </div>
      }>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-slate-600">Select a team member to own this campaign. They'll appear as the campaign owner throughout the app.</p>
          </div>
          <div>
            <label className="block text-sm text-slate-700">Assign to</label>
            <select
              className="mt-1 w-full rounded-md border px-3 py-2"
              value={assignTarget}
              onChange={(e) => setAssignTarget(e.target.value)}
            >
              <option value="">Select teammate…</option>
              {users
                .filter(u => hasAnyRole(u, ['sales']))
                .map(user => (
                  <option key={user.id} value={user.id}>{user.name || user.email || `User #${user.id}`}</option>
                ))}
            </select>
          </div>
        </div>
      </Modal>

      {
        showScoring && (
          <div className="mt-6 rounded-lg border bg-white p-4">
            <h3 className="mb-2 text-base font-semibold text-slate-900">Lead Scoring & Qualification</h3>
            <LeadScoring initialQuery={scoringQuery} />
          </div>
        )
      }

      <Modal
        open={confirmDeleteId != null}
        onClose={() => { if (!deletePending) setConfirmDeleteId(null) }}
        title="Delete Campaign"
        actions={(
          <div className="flex items-center gap-2">
            <button
              onClick={() => setConfirmDeleteId(null)}
              disabled={deletePending}
              className="px-3 py-2 rounded-md border"
            >
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              disabled={deletePending}
              className="px-3 py-2 rounded-md bg-rose-600 text-white"
            >
              {deletePending ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        )}
      >
        <p className="text-sm text-slate-600">This will remove the campaign permanently. Are you sure?</p>
      </Modal>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Campaign" actions={
        <div className="flex items-center gap-2">
          <button onClick={() => setEditOpen(false)} className="px-3 py-2 rounded-md border">Cancel</button>
          <button onClick={async () => {
            if (!editingId) return; setEditSaving(true);
            try {
              const payload = { ...editForm };
              Object.entries(payload).forEach(([k, v]) => { if (v === '' || v === null) delete payload[k] })
              if (payload.currency) payload.currency = String(payload.currency).toUpperCase();
              if (payload.mobile) payload.mobile = String(payload.mobile).trim();
              if (payload.email) payload.email = String(payload.email).trim();
              await updateCampaign(editingId, payload);
              show('Campaign updated', 'success');
              setEditOpen(false);
              // Refresh both campaigns and pipeline data
              await Promise.all([
                fetchData(),
                // Force refresh of pipeline data by fetching it directly
                api.get('/sales/pipeline').catch(() => null)
              ]);
            } catch (e) { show(e.response?.data?.message || 'Failed to update campaign', 'error') }
            finally { setEditSaving(false) }
          }} className={`px-3 py-2 rounded-md text-white ${editSaving ? 'bg-indigo-400' : 'bg-indigo-600'}`}>{editSaving ? 'Saving…' : 'Save changes'}</button>
        </div>
      }>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="md:col-span-2 xl:col-span-3">
            <label className="block text-sm text-slate-700">Name</label>
            <input className="w-full px-3 py-2 border rounded-md" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div className="md:col-span-2 xl:col-span-1">
            <label className="block text-sm text-slate-700">Campaign code</label>
            <input className="w-full px-3 py-2 border rounded-md" value={editForm.code} onChange={e => setEditForm(f => ({ ...f, code: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Objective</label>
            <input className="w-full px-3 py-2 border rounded-md" value={editForm.objective} onChange={e => setEditForm(f => ({ ...f, objective: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Channel</label>
            <select className="w-full px-3 py-2 border rounded-md" value={editForm.channel} onChange={e => setEditForm(f => ({ ...f, channel: e.target.value }))}>
              {channelOptions.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-slate-700">Audience segment</label>
            <input className="w-full px-3 py-2 border rounded-md" value={editForm.audienceSegment} onChange={e => setEditForm(f => ({ ...f, audienceSegment: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Product line</label>
            <input className="w-full px-3 py-2 border rounded-md" value={editForm.productLine} onChange={e => setEditForm(f => ({ ...f, productLine: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Budget</label>
            <input className="w-full px-3 py-2 border rounded-md" type="number" value={editForm.budget} onChange={e => setEditForm(f => ({ ...f, budget: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Expected spend</label>
            <input className="w-full px-3 py-2 border rounded-md" type="number" value={editForm.expectedSpend} onChange={e => setEditForm(f => ({ ...f, expectedSpend: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Currency</label>
            <select className="w-full px-3 py-2 border rounded-md" value={editForm.currency} onChange={e => setEditForm(f => ({ ...f, currency: e.target.value }))}>
              {currencyOptions.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-slate-700">Start date</label>
            <input className="w-full px-3 py-2 border rounded-md" type="date" value={editForm.startDate} onChange={e => setEditForm(f => ({ ...f, startDate: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">End date</label>
            <input className="w-full px-3 py-2 border rounded-md" type="date" value={editForm.endDate} onChange={e => setEditForm(f => ({ ...f, endDate: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Priority</label>
            <select className="w-full px-3 py-2 border rounded-md" value={editForm.priority} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value }))}>
              {priorityOptions.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-slate-700">External campaign ID</label>
            <input className="w-full px-3 py-2 border rounded-md" value={editForm.externalCampaignId} onChange={e => setEditForm(f => ({ ...f, externalCampaignId: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">UTM source</label>
            <input className="w-full px-3 py-2 border rounded-md" value={editForm.utmSource} onChange={e => setEditForm(f => ({ ...f, utmSource: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">UTM medium</label>
            <input className="w-full px-3 py-2 border rounded-md" value={editForm.utmMedium} onChange={e => setEditForm(f => ({ ...f, utmMedium: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">UTM campaign</label>
            <input className="w-full px-3 py-2 border rounded-md" value={editForm.utmCampaign} onChange={e => setEditForm(f => ({ ...f, utmCampaign: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Preferred call date</label>
            <input className="w-full px-3 py-2 border rounded-md" type="date" value={editForm.callDate || ''} onChange={e => setEditForm(f => ({ ...f, callDate: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm text-slate-700">Preferred call time</label>
            {(() => {
              const { hour, mer } = parseTime(editForm.callTime); return (
                <div className="flex items-center gap-2">
                  <select className="px-3 py-2 border rounded-md" value={hour} onChange={e => { const h = e.target.value; setEditForm(f => ({ ...f, callTime: composeTime(h, parseTime(f.callTime).mer) })) }}>
                    {['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(h => <option key={h} value={h}>{h || '—'}</option>)}
                  </select>
                  <select className="px-3 py-2 border rounded-md" value={mer} onChange={e => { const m = e.target.value; setEditForm(f => ({ ...f, callTime: composeTime(parseTime(f.callTime).hour, m) })) }}>
                    {['AM', 'PM'].map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              )
            })()}
          </div>
          <div className="md:col-span-2 xl:col-span-3">
            <label className="block text-sm text-slate-700">Description</label>
            <textarea className="w-full px-3 py-2 border rounded-md" rows={3} value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="md:col-span-2 xl:col-span-3">
            <label className="block text-sm text-slate-700">Compliance checklist</label>
            <textarea className="w-full px-3 py-2 border rounded-md" rows={2} value={editForm.complianceChecklist} onChange={e => setEditForm(f => ({ ...f, complianceChecklist: e.target.value }))} />
          </div>
          <div className="md:col-span-2 xl:col-span-3 mt-2 border-t pt-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div>
                <label className="block text-sm text-slate-700">Company Name</label>
                <input className="w-full px-3 py-2 border rounded-md" value={editForm.accountCompany} onChange={e => setEditForm(f => ({ ...f, accountCompany: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-slate-700">Company domain</label>
                <input className="w-full px-3 py-2 border rounded-md" placeholder="example.com" value={editForm.accountDomain} onChange={e => setEditForm(f => ({ ...f, accountDomain: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-slate-700">Mobile number</label>
                <input className="w-full px-3 py-2 border rounded-md" placeholder="9876543210" value={editForm.mobile} onChange={e => setEditForm(f => ({ ...f, mobile: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-slate-700">Email</label>
                <input className="w-full px-3 py-2 border rounded-md" placeholder="name@gmail.com" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-slate-700">Choose a Service</label>
                <select
                  className="w-full px-3 py-2 border rounded-md"
                  value={editForm.serviceOffering}
                  onChange={e => setEditForm(f => ({ ...f, serviceOffering: e.target.value }))}
                >
                  {serviceOptions.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Bulk Upload Modal */}
      <Modal
        open={bulkUploadOpen}
        onClose={() => !bulkUploading && setBulkUploadOpen(false)}
        title="Bulk Upload Campaigns"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setBulkUploadOpen(false)}
              disabled={bulkUploading}
              className="px-3 py-2 rounded-md border"
            >
              Cancel
            </button>
            <button
              onClick={handleBulkUpload}
              disabled={!uploadedFile || bulkUploading}
              className={`px-3 py-2 rounded-md text-white ${!uploadedFile || bulkUploading ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}
            >
              {bulkUploading ? 'Uploading...' : 'Upload & Create'}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm text-slate-600 mb-3">
              Upload an Excel file (.xlsx) with the following columns: <strong>Name</strong>, <strong>Mobile number</strong>, <strong>Service</strong>, <strong>Email</strong>, <strong>Description</strong>
            </p>
            <p className="text-xs text-slate-500 mb-4">
              💡 Tip: Click "Download Template" from the menu to get a pre-formatted Excel file.
            </p>
          </div>

          <div>
            <label className="block text-sm text-slate-700 mb-2">Select Excel File</label>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => setUploadedFile(e.target.files?.[0] || null)}
              className="w-full px-3 py-2 border rounded-md text-sm file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              disabled={bulkUploading}
            />
            {uploadedFile && (
              <p className="mt-2 text-xs text-slate-600">
                Selected: <strong>{uploadedFile.name}</strong> ({(uploadedFile.size / 1024).toFixed(2)} KB)
              </p>
            )}
          </div>


        </div>
      </Modal>

    </div >
  )
}
