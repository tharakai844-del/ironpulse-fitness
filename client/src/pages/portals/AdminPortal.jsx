import { useEffect, useState } from 'react';
import {
  LayoutDashboard, Users, CreditCard, Dumbbell, Wrench, UserCog, FileText, Download, Plus
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import PortalLayout from '../../components/PortalLayout';
import api from '../../services/api';

const navItems = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'staff', label: 'Staff & Trainers', icon: UserCog },
  { id: 'finance', label: 'Financials', icon: CreditCard },
  { id: 'equipment', label: 'Equipment', icon: Wrench },
  { id: 'content', label: 'Inquiries & Content', icon: FileText },
];

export default function AdminPortal() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [members, setMembers] = useState([]);
  const [staff, setStaff] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/comm/dashboard/admin').then((r) => setStats(r.data.stats)).catch(() => {});
    api.get('/members').then((r) => setMembers(r.data.members || [])).catch(() => {});
    api.get('/staff').then((r) => setStaff(r.data.staff || [])).catch(() => {});
    api.get('/finance/payments').then((r) => setPayments(r.data.payments || [])).catch(() => {});
    api.get('/finance/expenses').then((r) => setExpenses(r.data.expenses || [])).catch(() => {});
    api.get('/equipment').then((r) => setEquipment(r.data.equipment || [])).catch(() => {});
    api.get('/comm/inquiries').then((r) => setInquiries(r.data.inquiries || [])).catch(() => {});
  }, []);

  const chartData = stats ? [
    { name: 'Revenue', amount: stats.monthlyRevenue },
    { name: 'Expenses', amount: stats.monthlyExpenses },
    { name: 'Net Income', amount: stats.netIncome },
  ] : [];

  const downloadReport = (type) => {
    const token = localStorage.getItem('ironpulse_token');
    const url = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/finance/reports/${type}`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.blob())
      .then((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `ironpulse-financial-report.${type}`;
        a.click();
      });
  };

  const filteredMembers = members.filter((m) =>
    `${m.user.firstName} ${m.user.lastName} ${m.membershipCode} ${m.user.email}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PortalLayout title="Admin Portal" navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Members', value: stats?.totalMembers ?? '—' },
              { label: 'Active Memberships', value: stats?.activeSubscriptions ?? '—' },
              { label: 'Daily Attendance', value: stats?.dailyAttendance ?? '—' },
              { label: 'Monthly Revenue', value: stats ? `$${stats.monthlyRevenue.toFixed(2)}` : '—' },
              { label: 'Monthly Expenses', value: stats ? `$${stats.monthlyExpenses.toFixed(2)}` : '—' },
              { label: 'Net Income', value: stats ? `$${stats.netIncome.toFixed(2)}` : '—' },
              { label: 'Expired Memberships', value: stats?.expiredSubscriptions ?? '—' },
              { label: 'Total Trainers', value: stats?.totalTrainers ?? '—' },
            ].map((card) => (
              <div key={card.label} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                <p className="text-xs font-medium text-zinc-400">{card.label}</p>
                <p className="mt-2 text-2xl font-black text-white">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <h2 className="mb-4 text-base font-bold text-white">Monthly Financial Overview</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} />
                  <YAxis stroke="#a1a1aa" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a' }} />
                  <Bar dataKey="amount" fill="#dc2626" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'members' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              placeholder="Search members by name, email, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full max-w-sm rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Member ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {filteredMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-zinc-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-red-400">{m.membershipCode}</td>
                    <td className="px-4 py-3 font-medium text-white">{m.user.firstName} {m.user.lastName}</td>
                    <td className="px-4 py-3 text-zinc-400">{m.user.email}</td>
                    <td className="px-4 py-3 text-zinc-300">{m.subscriptions?.[0]?.plan?.name || 'None'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        m.subscriptions?.[0]?.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}>
                        {m.subscriptions?.[0]?.status || 'INACTIVE'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'staff' && (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {staff.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-white">{s.firstName} {s.lastName}</td>
                  <td className="px-4 py-3 text-zinc-400">{s.email}</td>
                  <td className="px-4 py-3"><span className="rounded bg-zinc-800 px-2 py-0.5 text-xs">{s.role}</span></td>
                  <td className="px-4 py-3">{s.isActive ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'finance' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <button onClick={() => downloadReport('csv')} className="inline-flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-700">
              <Download className="h-4 w-4" /> Export CSV Report
            </button>
            <button onClick={() => downloadReport('pdf')} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700">
              <Download className="h-4 w-4" /> Export PDF Report
            </button>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
              <h3 className="mb-3 font-bold text-white">Recent Payments</h3>
              <div className="space-y-2 text-sm">
                {payments.slice(0, 8).map((p) => (
                  <div key={p.id} className="flex justify-between border-b border-zinc-800 pb-2">
                    <span className="text-zinc-300">{p.member?.user?.firstName} {p.member?.user?.lastName} ({p.method})</span>
                    <span className="font-bold text-emerald-400">+${Number(p.amount).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
              <h3 className="mb-3 font-bold text-white">Gym Expenses</h3>
              <div className="space-y-2 text-sm">
                {expenses.map((e) => (
                  <div key={e.id} className="flex justify-between border-b border-zinc-800 pb-2">
                    <span className="text-zinc-300">{e.title} ({e.category})</span>
                    <span className="font-bold text-red-400">-${Number(e.amount).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'equipment' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {equipment.map((eq) => (
            <div key={eq.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
              <h3 className="font-bold text-white">{eq.name}</h3>
              <p className="text-xs text-zinc-400">{eq.category} • {eq.location}</p>
              <span className={`mt-3 inline-block rounded px-2 py-0.5 text-xs font-semibold ${
                eq.condition === 'DAMAGED' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
              }`}>
                {eq.condition}
              </span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'content' && (
        <div className="space-y-4">
          <h3 className="font-bold text-white">Recent Member Inquiries & Tour Requests</h3>
          {inquiries.map((inq) => (
            <div key={inq.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
              <div className="flex justify-between">
                <span className="font-semibold text-white">{inq.name} ({inq.email})</span>
                <span className="rounded bg-red-600/20 px-2 py-0.5 text-xs text-red-400">{inq.type}</span>
              </div>
              <p className="mt-2 text-sm text-zinc-400">{inq.message}</p>
            </div>
          ))}
        </div>
      )}
    </PortalLayout>
  );
}
