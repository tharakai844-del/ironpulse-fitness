import { useEffect, useState } from 'react';
import { QrCode, Users, CreditCard, CheckSquare, CheckCircle2, FileText } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import api from '../../services/api';

const navItems = [
  { id: 'checkin', label: 'QR & Check-In', icon: QrCode },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'payments', label: 'Record Payment', icon: CreditCard },
  { id: 'attendance', label: 'Daily Attendance', icon: CheckSquare },
];

export default function ReceptionistPortal() {
  const [activeTab, setActiveTab] = useState('checkin');
  const [code, setCode] = useState('');
  const [checkInMsg, setCheckInMsg] = useState('');
  const [attendance, setAttendance] = useState([]);
  const [members, setMembers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentForm, setPaymentForm] = useState({ memberId: '', amount: '', method: 'CASH', description: '' });
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadData = () => {
    api.get('/attendance').then((r) => setAttendance(r.data.records || [])).catch(() => {});
    api.get('/members').then((r) => setMembers(r.data.members || [])).catch(() => {});
    api.get('/finance/payments').then((r) => setPayments(r.data.payments || [])).catch(() => {});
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

  const handleCheckOut = async (id) => {
    try {
      await api.post(`/attendance/check-out/${id}`);
      notify('Member checked out');
      loadData();
    } catch {
      notify('Check-out failed');
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/finance/payments', { ...paymentForm, amount: Number(paymentForm.amount) });
      setPaymentForm({ memberId: '', amount: '', method: 'CASH', description: '' });
      notify('Payment recorded successfully');
      loadData();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to record payment');
    }
  };

  const downloadReceipt = (id, receiptNumber) => {
    const token = localStorage.getItem('ironpulse_token');
    const url = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/finance/payments/${id}/receipt`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.blob())
      .then((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `receipt-${receiptNumber}.pdf`;
        a.click();
      });
  };

  return (
    <PortalLayout title="Receptionist Portal" navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab}>
      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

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
                <div>
                  <span className="font-medium text-white">{a.member.user.firstName} {a.member.user.lastName}</span>
                  <span className="ml-2 text-xs text-zinc-400">{new Date(a.checkInAt).toLocaleTimeString()} ({a.method})</span>
                </div>
                {a.checkOutAt ? (
                  <span className="text-xs text-zinc-500">Out: {new Date(a.checkOutAt).toLocaleTimeString()}</span>
                ) : (
                  <button onClick={() => handleCheckOut(a.id)} className="rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:border-red-500">
                    Check Out
                  </button>
                )}
              </div>
            ))}
            {attendance.length === 0 && <p className="text-zinc-400">No check-ins recorded today.</p>}
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="space-y-6">
          <form onSubmit={handleRecordPayment} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-5 sm:grid-cols-4">
            <select required value={paymentForm.memberId} onChange={(e) => setPaymentForm({ ...paymentForm, memberId: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
              <option value="">Select Member</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.user.firstName} {m.user.lastName} ({m.membershipCode})</option>)}
            </select>
            <input required type="number" step="0.01" placeholder="Amount ($)" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <select value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
            </select>
            <button type="submit" className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">Record Payment</button>
          </form>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <h3 className="mb-3 font-bold text-white">Recent Payments & Receipts</h3>
            <div className="space-y-2 text-sm">
              {payments.slice(0, 10).map((p) => (
                <div key={p.id} className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <div>
                    <span className="font-medium text-white">{p.member?.user?.firstName} {p.member?.user?.lastName}</span>
                    <span className="ml-2 text-xs text-zinc-400">{p.receiptNumber} • {p.method}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-emerald-400">${Number(p.amount).toFixed(2)}</span>
                    <button onClick={() => downloadReceipt(p.id, p.receiptNumber)} className="inline-flex items-center gap-1 rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:border-red-500">
                      <FileText className="h-3.5 w-3.5" /> PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
