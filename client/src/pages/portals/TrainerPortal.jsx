import { useEffect, useState } from 'react';
import { Users, Dumbbell, Calendar, MessageSquare } from 'lucide-react';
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

  useEffect(() => {
    api.get('/workouts/assigned-members').then((r) => setMembers(r.data.members || [])).catch(() => {});
    api.get('/workouts/plans').then((r) => setPlans(r.data.plans || [])).catch(() => {});
    api.get('/classes/appointments').then((r) => setAppointments(r.data.appointments || [])).catch(() => {});
    api.get('/comm/messages').then((r) => setMessages(r.data.messages || [])).catch(() => {});
  }, []);

  return (
    <PortalLayout title="Trainer Portal" navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab}>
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
        <div className="space-y-4">
          {plans.map((p) => (
            <div key={p.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
              <h3 className="font-bold text-white">{p.title}</h3>
              <p className="text-xs text-zinc-400">For: {p.member?.user?.firstName} {p.member?.user?.lastName} • Goal: {p.goal}</p>
            </div>
          ))}
          {plans.length === 0 && <p className="text-sm text-zinc-400">No workout plans created yet.</p>}
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="space-y-3">
          {appointments.map((a) => (
            <div key={a.id} className="flex justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm">
              <span className="text-white">{a.member?.user?.firstName} {a.member?.user?.lastName}</span>
              <span className="text-zinc-400">{new Date(a.scheduledAt).toLocaleString()}</span>
            </div>
          ))}
          {appointments.length === 0 && <p className="text-sm text-zinc-400">No scheduled appointments.</p>}
        </div>
      )}

      {activeTab === 'messages' && (
        <div className="space-y-3">
          {messages.map((msg) => (
            <div key={msg.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm">
              <p className="font-semibold text-white">{msg.sender.firstName} {msg.sender.lastName}</p>
              <p className="mt-1 text-zinc-300">{msg.content}</p>
            </div>
          ))}
          {messages.length === 0 && <p className="text-sm text-zinc-400">No messages yet.</p>}
        </div>
      )}
    </PortalLayout>
  );
}
