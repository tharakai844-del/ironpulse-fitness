import { useEffect, useState } from 'react';
import { QrCode, Dumbbell, Calendar, CreditCard, TrendingUp, Bell, CheckCircle2, FileText } from 'lucide-react';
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
  const [availableClasses, setAvailableClasses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [weightInput, setWeightInput] = useState('');
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadAll = () => {
    api.get('/members/me/card').then((r) => setCardData(r.data)).catch(() => {});
    api.get('/workouts/plans').then((r) => setPlans(r.data.plans || [])).catch(() => {});
    api.get('/workouts/progress').then((r) => setProgress(r.data.records || [])).catch(() => {});
    api.get('/classes/my-bookings').then((r) => setBookings(r.data.bookings || [])).catch(() => {});
    api.get('/public/classes').then((r) => setAvailableClasses(r.data.classes || [])).catch(() => {});
    api.get('/finance/my-payments').then((r) => setPayments(r.data.payments || [])).catch(() => {});
    api.get('/comm/notifications').then((r) => setNotifications(r.data.notifications || [])).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleLogWeight = async (e) => {
    e.preventDefault();
    try {
      await api.post('/workouts/progress', { weightKg: Number(weightInput) });
      setWeightInput('');
      notify('Weight logged');
      loadAll();
    } catch {
      notify('Failed to log weight');
    }
  };

  const handleCompleteWorkout = async (planId) => {
    try {
      await api.post(`/workouts/plans/${planId}/complete`, { notes: 'Completed via Member Portal' });
      notify('Workout logged as completed!');
      loadAll();
    } catch {
      notify('Failed to log workout');
    }
  };

  const handleBookClass = async (classId) => {
    try {
      const nextSession = new Date(Date.now() + 86400000).toISOString();
      await api.post(`/classes/${classId}/book`, { sessionDate: nextSession });
      notify('Class booked!');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Booking failed');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await api.patch(`/classes/bookings/${bookingId}/cancel`);
      notify('Booking cancelled');
      loadAll();
    } catch {
      notify('Failed to cancel booking');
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

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    try {
      await api.post('/uploads/profile-photo', formData);
      notify('Profile photo updated');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Photo upload failed');
    }
  };

  const activeSub = cardData?.member?.subscriptions?.[0];

  return (
    <PortalLayout title="Member Portal" navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab}>
      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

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
              <div className="pt-2">
                <label className="inline-block cursor-pointer rounded border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:border-red-500">
                  Upload Profile Photo
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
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
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
              <div>
                <h3 className="text-lg font-bold text-white">{p.title}</h3>
                <p className="text-xs text-zinc-400">Coach: {p.trainer?.user?.firstName} {p.trainer?.user?.lastName}</p>
                {p.nutritionNotes && <p className="mt-2 text-xs text-emerald-400">Nutrition: {p.nutritionNotes}</p>}
              </div>
              <button onClick={() => handleCompleteWorkout(p.id)} className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">
                Mark Completed
              </button>
            </div>
          ))}
          {plans.length === 0 && <p className="text-sm text-zinc-400">No workout plans assigned yet.</p>}
        </div>
      )}

      {activeTab === 'progress' && (
        <div className="space-y-5">
          <form onSubmit={handleLogWeight} className="flex max-w-sm gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <input required type="number" step="0.1" placeholder="Weight (kg)" value={weightInput} onChange={(e) => setWeightInput(e.target.value)} className="flex-1 rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <button type="submit" className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">Log Weight</button>
          </form>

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
        </div>
      )}

      {activeTab === 'classes' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <h3 className="mb-3 font-bold text-white">Available Fitness Classes</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {availableClasses.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 text-sm">
                  <div>
                    <p className="font-semibold text-white">{c.title}</p>
                    <p className="text-xs text-zinc-400">{c.scheduleDay} {c.startTime} • {c.location}</p>
                  </div>
                  <button onClick={() => handleBookClass(c.id)} className="rounded bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700">
                    Book
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-white">My Bookings</h3>
            {bookings.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm">
                <div>
                  <span className="font-semibold text-white">{b.fitnessClass?.title}</span>
                  <span className="ml-2 text-xs text-zinc-400">{new Date(b.sessionDate).toLocaleDateString()} • {b.status}</span>
                </div>
                {b.status === 'CONFIRMED' && (
                  <button onClick={() => handleCancelBooking(b.id)} className="rounded border border-zinc-700 px-2.5 py-1 text-xs text-red-400 hover:border-red-500">
                    Cancel
                  </button>
                )}
              </div>
            ))}
            {bookings.length === 0 && <p className="text-sm text-zinc-400">No class bookings yet.</p>}
          </div>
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
              <div className="flex items-center gap-3">
                <span className="font-bold text-emerald-400">${Number(p.amount).toFixed(2)}</span>
                <button onClick={() => downloadReceipt(p.id, p.receiptNumber)} className="inline-flex items-center gap-1 rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:border-red-500">
                  <FileText className="h-3.5 w-3.5" /> PDF
                </button>
              </div>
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
