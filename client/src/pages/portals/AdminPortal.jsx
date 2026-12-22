import { useEffect, useState } from 'react';
import {
  LayoutDashboard, Users, CreditCard, Wrench, UserCog, FileText, Download, Plus, Shield, CheckCircle2, Trash2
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
  { id: 'audit', label: 'Audit Logs', icon: Shield },
];

export default function AdminPortal() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [staff, setStaff] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');

  // Form states
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMember, setNewMember] = useState({ firstName: '', lastName: '', email: '', phone: '', planId: '' });
  const [editingMember, setEditingMember] = useState(null);
  const [renewPlanId, setRenewPlanId] = useState('');
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newStaff, setNewStaff] = useState({ firstName: '', lastName: '', email: '', role: 'TRAINER', specialty: 'Strength & Conditioning' });
  const [newExpense, setNewExpense] = useState({ title: '', category: 'MAINTENANCE', amount: '' });
  const [newEquipment, setNewEquipment] = useState({ name: '', category: 'Strength', location: 'Main Floor', condition: 'GOOD' });
  const [announcement, setAnnouncement] = useState({ title: '', content: '' });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadAll = () => {
    api.get('/comm/dashboard/admin').then((r) => setStats(r.data.stats)).catch(() => {});
    api.get('/members').then((r) => setMembers(r.data.members || [])).catch(() => {});
    api.get('/public/plans').then((r) => setPlans(r.data.plans || [])).catch(() => {});
    api.get('/staff').then((r) => setStaff(r.data.staff || [])).catch(() => {});
    api.get('/finance/payments').then((r) => setPayments(r.data.payments || [])).catch(() => {});
    api.get('/finance/expenses').then((r) => setExpenses(r.data.expenses || [])).catch(() => {});
    api.get('/equipment').then((r) => setEquipment(r.data.equipment || [])).catch(() => {});
    api.get('/comm/inquiries').then((r) => setInquiries(r.data.inquiries || [])).catch(() => {});
    api.get('/comm/audit-logs').then((r) => setAuditLogs(r.data.logs || [])).catch(() => {});
  };

  useEffect(() => {
    loadAll();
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

  const handleCreateMember = async (e) => {
    e.preventDefault();
    try {
      await api.post('/members', newMember);
      setShowAddMember(false);
      setNewMember({ firstName: '', lastName: '', email: '', phone: '', planId: '' });
      notify('Member registered successfully');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to add member');
    }
  };

  const toggleMemberActive = async (m) => {
    try {
      await api.put(`/members/${m.id}`, { isActive: !m.user.isActive });
      notify(`Member ${m.user.isActive ? 'deactivated' : 'activated'}`);
      loadAll();
    } catch {
      notify('Failed to update member status');
    }
  };

  const handleSaveMemberEdit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/members/${editingMember.id}`, {
        firstName: editingMember.firstName,
        lastName: editingMember.lastName,
        phone: editingMember.phone,
        fitnessGoal: editingMember.fitnessGoal,
        assignedTrainerId: editingMember.assignedTrainerId || null,
      });
      if (renewPlanId) {
        await api.post('/memberships/subscriptions/renew', { memberId: editingMember.id, planId: renewPlanId });
      }
      setEditingMember(null);
      setRenewPlanId('');
      notify('Member updated successfully');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update member');
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await api.post('/staff', newStaff);
      setShowAddStaff(false);
      setNewStaff({ firstName: '', lastName: '', email: '', role: 'TRAINER', specialty: 'Strength & Conditioning' });
      notify('Staff account created');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create staff');
    }
  };

  const toggleStaffActive = async (s) => {
    try {
      await api.patch(`/staff/${s.id}/status`, { isActive: !s.isActive });
      notify(`Staff ${s.isActive ? 'deactivated' : 'activated'}`);
      loadAll();
    } catch {
      notify('Failed to update staff status');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      await api.post('/finance/expenses', { ...newExpense, amount: Number(newExpense.amount) });
      setNewExpense({ title: '', category: 'MAINTENANCE', amount: '' });
      notify('Expense recorded');
      loadAll();
    } catch {
      notify('Failed to record expense');
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await api.delete(`/finance/expenses/${id}`);
      notify('Expense removed');
      loadAll();
    } catch {
      notify('Failed to delete expense');
    }
  };

  const handleAddEquipment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/equipment', newEquipment);
      setNewEquipment({ name: '', category: 'Strength', location: 'Main Floor', condition: 'GOOD' });
      notify('Equipment added');
      loadAll();
    } catch {
      notify('Failed to add equipment');
    }
  };

  const handleDeleteEquipment = async (id) => {
    try {
      await api.delete(`/equipment/${id}`);
      notify('Equipment removed');
      loadAll();
    } catch {
      notify('Failed to remove equipment');
    }
  };

  const handleInquiryStatus = async (id, status) => {
    try {
      await api.patch(`/comm/inquiries/${id}`, { status });
      notify(`Inquiry marked as ${status}`);
      loadAll();
    } catch {
      notify('Failed to update inquiry');
    }
  };

  const handleSaveAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await api.put('/comm/content/announcement', { ...announcement, isActive: true });
      setAnnouncement({ title: '', content: '' });
      notify('Website announcement published');
    } catch {
      notify('Failed to publish announcement');
    }
  };

  const filteredMembers = members.filter((m) =>
    `${m.user.firstName} ${m.user.lastName} ${m.membershipCode} ${m.user.email}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PortalLayout title="Admin Portal" navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab}>
      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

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
            <button onClick={() => setShowAddMember(!showAddMember)} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">
              <Plus className="h-4 w-4" /> Add Member
            </button>
          </div>

          {showAddMember && (
            <form onSubmit={handleCreateMember} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:grid-cols-5">
              <input required placeholder="First Name" value={newMember.firstName} onChange={(e) => setNewMember({ ...newMember, firstName: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <input required placeholder="Last Name" value={newMember.lastName} onChange={(e) => setNewMember({ ...newMember, lastName: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <input required type="email" placeholder="Email" value={newMember.email} onChange={(e) => setNewMember({ ...newMember, email: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <select value={newMember.planId} onChange={(e) => setNewMember({ ...newMember, planId: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
                <option value="">Select Plan (Optional)</option>
                {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <button type="submit" className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">Save Member</button>
            </form>
          )}

          {editingMember && (
            <form onSubmit={handleSaveMemberEdit} className="grid gap-3 rounded-xl border border-red-600/40 bg-zinc-900 p-4 sm:grid-cols-6">
              <input required placeholder="First Name" value={editingMember.firstName} onChange={(e) => setEditingMember({ ...editingMember, firstName: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <input required placeholder="Last Name" value={editingMember.lastName} onChange={(e) => setEditingMember({ ...editingMember, lastName: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <input placeholder="Fitness Goal" value={editingMember.fitnessGoal} onChange={(e) => setEditingMember({ ...editingMember, fitnessGoal: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <select value={editingMember.assignedTrainerId} onChange={(e) => setEditingMember({ ...editingMember, assignedTrainerId: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
                <option value="">No Trainer</option>
                {staff.filter((s) => s.trainerProfile).map((t) => (
                  <option key={t.trainerProfile.id} value={t.trainerProfile.id}>{t.firstName} {t.lastName}</option>
                ))}
              </select>
              <select value={renewPlanId} onChange={(e) => setRenewPlanId(e.target.value)} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
                <option value="">Renew Plan (Optional)</option>
                {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 rounded bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700">Save</button>
                <button type="button" onClick={() => setEditingMember(null)} className="rounded border border-zinc-700 px-3 py-2 text-xs text-zinc-300">Cancel</button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Member ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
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
                        m.user.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}>
                        {m.user.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            setEditingMember({
                              id: m.id,
                              firstName: m.user.firstName,
                              lastName: m.user.lastName,
                              phone: m.user.phone || '',
                              fitnessGoal: m.fitnessGoal || '',
                              assignedTrainerId: m.assignedTrainerId || '',
                            })
                          }
                          className="rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:border-red-500"
                        >
                          Edit
                        </button>
                        <button onClick={() => toggleMemberActive(m)} className="rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:border-red-500">
                          {m.user.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'staff' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowAddStaff(!showAddStaff)} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">
              <Plus className="h-4 w-4" /> Add Staff / Trainer
            </button>
          </div>
          {showAddStaff && (
            <form onSubmit={handleCreateStaff} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:grid-cols-5">
              <input required placeholder="First Name" value={newStaff.firstName} onChange={(e) => setNewStaff({ ...newStaff, firstName: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <input required placeholder="Last Name" value={newStaff.lastName} onChange={(e) => setNewStaff({ ...newStaff, lastName: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <input required type="email" placeholder="Email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
                <option value="TRAINER">Trainer</option>
                <option value="RECEPTIONIST">Receptionist</option>
              </select>
              <button type="submit" className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">Create Staff</button>
            </form>
          )}
          {editingMember && (
            <form onSubmit={handleSaveMemberEdit} className="grid gap-3 rounded-xl border border-red-600/40 bg-zinc-900 p-4 sm:grid-cols-6">
              <input required placeholder="First Name" value={editingMember.firstName} onChange={(e) => setEditingMember({ ...editingMember, firstName: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <input required placeholder="Last Name" value={editingMember.lastName} onChange={(e) => setEditingMember({ ...editingMember, lastName: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <input placeholder="Fitness Goal" value={editingMember.fitnessGoal} onChange={(e) => setEditingMember({ ...editingMember, fitnessGoal: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
              <select value={editingMember.assignedTrainerId} onChange={(e) => setEditingMember({ ...editingMember, assignedTrainerId: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
                <option value="">No Trainer</option>
                {staff.filter((s) => s.trainerProfile).map((t) => (
                  <option key={t.trainerProfile.id} value={t.trainerProfile.id}>{t.firstName} {t.lastName}</option>
                ))}
              </select>
              <select value={renewPlanId} onChange={(e) => setRenewPlanId(e.target.value)} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
                <option value="">Renew Plan (Optional)</option>
                {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 rounded bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700">Save</button>
                <button type="button" onClick={() => setEditingMember(null)} className="rounded border border-zinc-700 px-3 py-2 text-xs text-zinc-300">Cancel</button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {staff.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium text-white">{s.firstName} {s.lastName}</td>
                    <td className="px-4 py-3 text-zinc-400">{s.email}</td>
                    <td className="px-4 py-3"><span className="rounded bg-zinc-800 px-2 py-0.5 text-xs">{s.role}</span></td>
                    <td className="px-4 py-3">{s.isActive ? 'Active' : 'Inactive'}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleStaffActive(s)} className="rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:border-red-500">
                        {s.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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

          <form onSubmit={handleAddExpense} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:grid-cols-4">
            <input required placeholder="Expense Title" value={newExpense.title} onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <select value={newExpense.category} onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
              {['RENT', 'UTILITIES', 'EQUIPMENT', 'SALARIES', 'MAINTENANCE', 'MARKETING', 'OTHER'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input required type="number" step="0.01" placeholder="Amount ($)" value={newExpense.amount} onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <button type="submit" className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">Record Expense</button>
          </form>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
              <h3 className="mb-3 font-bold text-white">Recent Payments</h3>
              <div className="space-y-2 text-sm">
                {payments.slice(0, 10).map((p) => (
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
                  <div key={e.id} className="flex items-center justify-between border-b border-zinc-800 pb-2">
                    <span className="text-zinc-300">{e.title} ({e.category})</span>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-red-400">-${Number(e.amount).toFixed(2)}</span>
                      <button onClick={() => handleDeleteExpense(e.id)} className="text-zinc-500 hover:text-red-400" aria-label="Delete expense">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'equipment' && (
        <div className="space-y-5">
          <form onSubmit={handleAddEquipment} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:grid-cols-4">
            <input required placeholder="Equipment Name" value={newEquipment.name} onChange={(e) => setNewEquipment({ ...newEquipment, name: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <input required placeholder="Category (e.g. Strength)" value={newEquipment.category} onChange={(e) => setNewEquipment({ ...newEquipment, category: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <select value={newEquipment.condition} onChange={(e) => setNewEquipment({ ...newEquipment, condition: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
              {['EXCELLENT', 'GOOD', 'FAIR', 'DAMAGED', 'OUT_OF_SERVICE'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <button type="submit" className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">Add Equipment</button>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {equipment.map((eq) => (
              <div key={eq.id} className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                <div>
                  <div className="flex items-start justify-between">
                    <h3 className="font-bold text-white">{eq.name}</h3>
                    <button onClick={() => handleDeleteEquipment(eq.id)} className="text-zinc-500 hover:text-red-400" aria-label="Remove equipment">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-zinc-400">{eq.category} • {eq.location}</p>
                </div>
                <span className={`mt-3 inline-block w-fit rounded px-2 py-0.5 text-xs font-semibold ${
                  eq.condition === 'DAMAGED' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
                }`}>
                  {eq.condition}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'content' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveAnnouncement} className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <h3 className="font-bold text-white">Publish Website Announcement</h3>
            <input required placeholder="Announcement Title" value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <textarea required rows={3} placeholder="Announcement content..." value={announcement.content} onChange={(e) => setAnnouncement({ ...announcement, content: e.target.value })} className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <button type="submit" className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">Publish Announcement</button>
          </form>

          <div className="space-y-3">
            <h3 className="font-bold text-white">Recent Member Inquiries & Tour Requests</h3>
            {inquiries.map((inq) => (
              <div key={inq.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-white">{inq.name} ({inq.email})</span>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-red-600/20 px-2 py-0.5 text-xs text-red-400">{inq.type}</span>
                    <select value={inq.status} onChange={(e) => handleInquiryStatus(inq.id, e.target.value)} className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-white">
                      {['NEW', 'CONTACTED', 'SCHEDULED_TOUR', 'CONVERTED', 'CLOSED'].map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                </div>
                <p className="mt-2 text-sm text-zinc-400">{inq.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-zinc-400">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 text-white">{log.user?.email || 'System'}</td>
                  <td className="px-4 py-3 font-semibold text-red-400">{log.action}</td>
                  <td className="px-4 py-3 text-zinc-300">{log.entity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PortalLayout>
  );
}
