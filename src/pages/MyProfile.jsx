import { useCurrentUser } from '../hooks/useCurrentUser'
import EmployeeProfileView from '../components/EmployeeProfileView'

export default function MyProfile() {
  const { user } = useCurrentUser()

  if (!user?.id) {
    return <div className="text-center py-12 text-slate-400">Unable to load profile details.</div>
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">My Profile &amp; Payslips</h1>
        <p className="mt-1 text-sm text-slate-500">
          View your employee profile, bank compliance info, leave history, and salary slips.
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <EmployeeProfileView employeeId={user.id} />
      </div>
    </div>
  )
}
