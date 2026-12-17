import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

export default function GrowthTeam() {
  return (
    <main className="min-h-[calc(100vh-112px)] bg-slate-50">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-12 pt-10 md:px-8">
        <div className="flex items-center gap-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 transition-colors self-start mb-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
            <span>Back</span>
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold text-slate-900 md:text-4xl">Growth Team</h1>
            <p className="max-w-3xl text-sm text-slate-600 md:text-base">
              Drive growth initiatives, partnerships, lead acquisition, and automated outreach campaigns.
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Link
            to="/dashboard/marketing"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-emerald-300 hover:shadow-md"
          >
            <div>
              <h3 className="text-lg font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">Lead Management</h3>
              <p className="mt-2 text-sm text-slate-500">
                Manage campaigns, score inbound leads, and monitor acquisition channels.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-end text-slate-400 group-hover:text-emerald-600 transition-colors">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </Link>

          <Link
            to="/dashboard/marketing-team/activities"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-emerald-300 hover:shadow-md"
          >
            <div>
              <h3 className="text-lg font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">Marketing Activities</h3>
              <p className="mt-2 text-sm text-slate-500">
                Coordinate content calendars, partnership posts, and growth campaigns.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-end text-slate-400 group-hover:text-emerald-600 transition-colors">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </Link>

          <Link
            to="/dashboard/marketing-team/sequences"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-emerald-300 hover:shadow-md"
          >
            <div>
              <h3 className="text-lg font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">Email Sequences</h3>
              <p className="mt-2 text-sm text-slate-500">
                Build and optimize automated drip workflows for lead nurturing.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-end text-slate-400 group-hover:text-emerald-600 transition-colors">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </Link>
        </div>
      </div>
    </main>
  )
}
