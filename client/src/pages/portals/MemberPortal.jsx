import { useEffect, useState } from 'react';
import { QrCode, Dumbbell, Calendar, CreditCard, TrendingUp, Bell } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import PortalLayout from '../../components/PortalLayout';
import api from '../../services/api';

const navItems = [
  { id: 'card', label: 'My Membership & QR', icon: QrCode },
  { id: 'workouts', label: 'Workout Plans', icon: Dumbbell },
  { id: 'progress', label: 'Progress & Weight', icon: TrendingUp },
  { id: 'classes', label: 'Class Bookings', icon: Calendar },
  { id: 'payments', label: 'Payments & Receipts', icon: CreditCard },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

export default function MemberPortal() {
  const [activeTab, setActiveTab] = useState('card');
  const [cardData, setCardData] = useState(null);
  const [plans, setPlans] = useState([]);
  const [progress, setProgress] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    api.get('/members/me/card').then((r) => setCardData(r.data)).catch(() => {});
    api.get('/workouts/plans').then((r) => setPlans(r.data.plans || [])).catch(() => {});
    api.get('/workouts/progress').then((r) => setProgress(r.data.records || [])).catch(() => {});
    api.get('/classes/my-bookings').then((r) => setBookings(r.data.bookings || [])).catch(() => {});
    api.get('/finance/my-payments').then((r) => setPayments(r.data.payments || [])).catch(() => {});
    api.get('/comm/notifications').then((r) => setNotifications(r.data.notifications || [])).catch(() => {});
  }, []);

  const activeSub = cardData?.member?.subscriptions?.[0];

  return (
    <PortalLayout title="Member Portal" navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'card' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900 to-zinc-950 p-6">
            <span className="text-xs font-bold uppercase tracking-wider text-red-500">Digital Membership Card</span>
            <h2 className="mt-2 text-2xl font-black text-white">
              {cardData?.member?.user?.firstName} {cardData?.member?.user?.lastName}
            </h2>
            <p className="font-mono text-sm text-zinc-400">{cardData?.member?.membershipCode}</p>
            <div className="mt-5 space-y-2 text-sm">
              <p className="text-zinc-300">Plan: <span className="font-semibold text-white">{activeSub?.plan?.name || 'No Active Plan'}</span></p>
              <p className="text-zinc-300">Status: <span className="font-semibold text-emerald-400">{activeSub?.status || 'INACTIVE'}</span></p>
              {activeSub?.endDate && (
                <p className="text-zinc-300">Expires: {new Date(activeSub.endDate).toLocaleDateString()}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            {cardData?.qrDataUrl ? (
              <img src={cardData.qrDataUrl} alt="Membership QR Code" className="h-48 w-48 rounded-lg bg-white p-2" />
            ) : (
              <div className="h-48 w-48 animate-pulse rounded-lg bg-zinc-800" />
            )}
            <p className="mt-3 text-xs text-zinc-400">Scan at the front desk for instant check-in</p>
          </div>
        </div>
      )}

      {activeTab === 'workouts' && (
        <div className="space-y-4">
          {plans.map((p) => (
            <div key={p.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
              <h3 className="text-lg font-bold text-white">{p.title}</h3>
              <p className="text-xs text-zinc-400">Coach: {p.trainer?.user?.firstName} {p.trainer?.user?.lastName}</p>
              {p.nutritionNotes && <p className="mt-2 text-xs text-emerald-400">Nutrition: {p.nutritionNotes}</p>}
            </div>
          ))}
          {plans.length === 0 && <p className="text-sm text-zinc-400">No workout plans assigned yet.</p>}
        </div>
      )}

      {activeTab === 'progress' && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <h3 className="mb-4 font-bold text-white">Weight Progress (kg)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={progress.map((r) => ({ date: new Date(r.recordedAt).toLocaleDateString(), weight: Number(r.weightKg) }))}>
                <XAxis dataKey="date" stroke="#a1a1aa" fontSize={12} />
                <YAxis stroke="#a1a1aa" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a' }} />
                <Line type="monotone" dataKey="weight" stroke="#dc2626" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'classes' && (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div key={b.id} className="flex justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm">
              <span className="font-semibold text-white">{b.fitnessClass?.title}</span>
              <span className="text-zinc-400">{new Date(b.sessionDate).toLocaleDateString()} • {b.status}</span>
            </div>
          ))}
          {bookings.length === 0 && <p className="text-sm text-zinc-400">No class bookings yet.</p>}
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="space-y-3">
          {payments.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm">
              <div>
                <p className="font-semibold text-white">{p.receiptNumber}</p>
                <p className="text-xs text-zinc-400">{new Date(p.paidAt).toLocaleDateString()} • {p.method}</p>
              </div>
              <span className="font-bold text-emerald-400">${Number(p.amount).toFixed(2)}</span>
            </div>
          ))}
          {payments.length === 0 && <p className="text-sm text-zinc-400">No payment records found.</p>}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div key={n.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm">
              <p className="font-semibold text-white">{n.title}</p>
              <p className="mt-1 text-zinc-400">{n.message}</p>
            </div>
          ))}
          {notifications.length === 0 && <p className="text-sm text-zinc-400">You're all caught up!</p>}
        </div>
      )}
    </PortalLayout>
  );
}
