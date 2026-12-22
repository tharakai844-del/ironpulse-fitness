import { useEffect, useState } from 'react';
import { Users, Dumbbell, Calendar, MessageSquare, CheckCircle2 } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import api from '../../services/api';

const navItems = [
  { id: 'members', label: 'Assigned Members', icon: Users },
  { id: 'workouts', label: 'Workout Plans', icon: Dumbbell },
  { id: 'appointments', label: 'Appointments', icon: Calendar },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
];

export default function TrainerPortal() {
  const [activeTab, setActiveTab] = useState('members');
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [planForm, setPlanForm] = useState({ memberId: '', title: '', goal: '', nutritionNotes: '' });
  const [msgForm, setMsgForm] = useState({ receiverId: '', content: '' });
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadAll = () => {
    api.get('/workouts/assigned-members').then((r) => setMembers(r.data.members || [])).catch(() => {});
    api.get('/workouts/plans').then((r) => setPlans(r.data.plans || [])).catch(() => {});
    api.get('/classes/appointments').then((r) => setAppointments(r.data.appointments || [])).catch(() => {});
    api.get('/comm/messages').then((r) => setMessages(r.data.messages || [])).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    try {
      await api.post('/workouts/plans', { ...planForm, exercises: [] });
      setPlanForm({ memberId: '', title: '', goal: '', nutritionNotes: '' });
      notify('Workout plan created');
      loadAll();
    } catch {
      notify('Failed to create workout plan');
    }
  };

  const handleAppointmentStatus = async (id, status) => {
    try {
      await api.patch(`/classes/appointments/${id}`, { status });
      notify(`Appointment marked ${status}`);
      loadAll();
    } catch {
      notify('Failed to update appointment');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    try {
      await api.post('/comm/messages', msgForm);
      setMsgForm({ receiverId: '', content: '' });
      notify('Message sent');
      loadAll();
    } catch {
      notify('Failed to send message');
    }
  };

  return (
    <PortalLayout title="Trainer Portal" navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab}>
      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {activeTab === 'members' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m) => (
            <div key={m.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
              <h3 className="font-bold text-white">{m.user.firstName} {m.user.lastName}</h3>
              <p className="text-xs text-red-400">{m.membershipCode}</p>
              <p className="mt-2 text-xs text-zinc-400">Goal: {m.fitnessGoal || 'General Fitness'}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'workouts' && (
        <div className="space-y-6">
          <form onSubmit={handleCreatePlan} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-5 sm:grid-cols-4">
            <select required value={planForm.memberId} onChange={(e) => setPlanForm({ ...planForm, memberId: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
              <option value="">Select Assigned Member</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.user.firstName} {m.user.lastName}</option>)}
            </select>
            <input required placeholder="Plan Title" value={planForm.title} onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <input placeholder="Goal (e.g. Hypertrophy)" value={planForm.goal} onChange={(e) => setPlanForm({ ...planForm, goal: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <button type="submit" className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">Create Plan</button>
          </form>

          <div className="space-y-3">
            {plans.map((p) => (
              <div key={p.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                <h3 className="font-bold text-white">{p.title}</h3>
                <p className="text-xs text-zinc-400">For: {p.member?.user?.firstName} {p.member?.user?.lastName} • Goal: {p.goal}</p>
              </div>
            ))}
            {plans.length === 0 && <p className="text-sm text-zinc-400">No workout plans created yet.</p>}
          </div>
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="space-y-3">
          {appointments.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm">
              <div>
                <span className="font-medium text-white">{a.member?.user?.firstName} {a.member?.user?.lastName}</span>
                <span className="ml-2 text-xs text-zinc-400">{new Date(a.scheduledAt).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs">{a.status}</span>
                {a.status === 'SCHEDULED' && (
                  <button onClick={() => handleAppointmentStatus(a.id, 'COMPLETED')} className="rounded border border-zinc-700 px-2.5 py-1 text-xs text-emerald-400 hover:border-emerald-500">
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
          {appointments.length === 0 && <p className="text-sm text-zinc-400">No scheduled appointments.</p>}
        </div>
      )}

      {activeTab === 'messages' && (
        <div className="space-y-5">
          <form onSubmit={handleSendMessage} className="flex flex-wrap gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <select required value={msgForm.receiverId} onChange={(e) => setMsgForm({ ...msgForm, receiverId: e.target.value })} className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white">
              <option value="">Select Member</option>
              {members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.firstName} {m.user.lastName}</option>)}
            </select>
            <input required placeholder="Write a message..." value={msgForm.content} onChange={(e) => setMsgForm({ ...msgForm, content: e.target.value })} className="flex-1 rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white" />
            <button type="submit" className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">Send</button>
          </form>

          <div className="space-y-3">
            {messages.map((msg) => (
              <div key={msg.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm">
                <p className="font-semibold text-white">{msg.sender.firstName} {msg.sender.lastName}</p>
                <p className="mt-1 text-zinc-300">{msg.content}</p>
              </div>
            ))}
            {messages.length === 0 && <p className="text-sm text-zinc-400">No messages yet.</p>}
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
