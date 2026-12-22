import { useEffect, useState } from 'react';
import { QrCode, Users, CreditCard, CheckSquare } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import api from '../../services/api';

const navItems = [
  { id: 'checkin', label: 'QR & Check-In', icon: QrCode },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'attendance', label: 'Daily Attendance', icon: CheckSquare },
];

export default function ReceptionistPortal() {
  const [activeTab, setActiveTab] = useState('checkin');
  const [code, setCode] = useState('');
  const [checkInMsg, setCheckInMsg] = useState('');
  const [attendance, setAttendance] = useState([]);
  const [members, setMembers] = useState([]);

  const loadData = () => {
    api.get('/attendance').then((r) => setAttendance(r.data.records || [])).catch(() => {});
    api.get('/members').then((r) => setMembers(r.data.members || [])).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCheckIn = async (e) => {
    e.preventDefault();
    setCheckInMsg('');
    try {
      const payload = code.startsWith('IPF:') ? { qrToken: code, method: 'QR' } : { membershipCode: code, method: 'MANUAL' };
      const res = await api.post('/attendance/check-in', payload);
      setCheckInMsg(res.data.message);
      setCode('');
      loadData();
    } catch (err) {
      setCheckInMsg(err.response?.data?.message || 'Check-in failed');
    }
  };

  return (
    <PortalLayout title="Receptionist Portal" navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'checkin' && (
        <div className="max-w-lg rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-lg font-bold text-white">Member Check-In (QR / Manual ID)</h2>
          <p className="mt-1 text-xs text-zinc-400">Scan a member QR token or enter their Membership Code (e.g. IPF-2026-001).</p>
          <form onSubmit={handleCheckIn} className="mt-4 flex gap-3">
            <input
              required
              placeholder="Enter QR token or Membership ID"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-white"
            />
            <button className="rounded-lg bg-red-600 px-5 py-2 text-sm font-bold text-white hover:bg-red-700">
              Check In
            </button>
          </form>
          {checkInMsg && <p className="mt-3 text-sm font-medium text-emerald-400">{checkInMsg}</p>}
        </div>
      )}

      {activeTab === 'members' && (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 font-mono text-xs text-red-400">{m.membershipCode}</td>
                  <td className="px-4 py-3 text-white">{m.user.firstName} {m.user.lastName}</td>
                  <td className="px-4 py-3 text-zinc-400">{m.user.email}</td>
                  <td className="px-4 py-3">{m.subscriptions?.[0]?.status || 'INACTIVE'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="mb-4 text-lg font-bold text-white">Today's Attendance ({attendance.length})</h2>
          <div className="space-y-2 text-sm">
            {attendance.map((a) => (
              <div key={a.id} className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <span className="text-white">{a.member.user.firstName} {a.member.user.lastName}</span>
                <span className="text-xs text-zinc-400">{new Date(a.checkInAt).toLocaleTimeString()} ({a.method})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-sm text-zinc-400">
          Use the Member ID to record Cash, Card, or Bank Transfer payments and generate PDF receipts.
        </div>
      )}
    </PortalLayout>
  );
}
