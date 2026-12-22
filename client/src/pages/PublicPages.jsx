import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Calendar, MapPin, Clock, Send } from 'lucide-react';
import api from '../services/api';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-black text-white">ABOUT <span className="text-red-500">IRONPULSE</span></h1>
      <p className="mt-4 text-lg text-zinc-400">
        Founded with a single mission: to build a training environment where serious athletes and everyday beginners alike have access to elite equipment, science-backed programming, and unwavering community support.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <h3 className="text-lg font-bold text-white">Our Philosophy</h3>
          <p className="mt-2 text-sm text-zinc-400">Consistency beats intensity. We track every workout, measurement, and milestone so your progress is measurable and sustainable.</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <h3 className="text-lg font-bold text-white">22,000 Sq. Ft. Facility</h3>
          <p className="mt-2 text-sm text-zinc-400">Equipped with Olympic lifting platforms, turf conditioning lanes, boxing ring, and dedicated recovery zones.</p>
        </div>
      </div>
    </div>
  );
}

export function PlansPage() {
  const [plans, setPlans] = useState([]);
  useEffect(() => {
    api.get('/public/plans').then((res) => setPlans(res.data.plans || [])).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-black text-white">MEMBERSHIP PLANS</h1>
      <p className="mt-2 text-zinc-400">Choose the plan that fits your training schedule and goals.</p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((p) => (
          <div key={p.id} className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <div>
              <h3 className="text-xl font-bold text-white">{p.name}</h3>
              <p className="mt-1 text-xs text-zinc-400">{p.description}</p>
              <p className="mt-4 text-3xl font-black text-red-500">${Number(p.price).toFixed(2)}</p>
              <ul className="mt-5 space-y-2">
                {(p.features || []).map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-zinc-300">
                    <CheckCircle2 className="h-4 w-4 text-red-500" /> {f}
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/register" className="mt-6 block rounded-lg bg-red-600 py-2.5 text-center text-sm font-bold text-white hover:bg-red-700">
              Get Started
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrainersPage() {
  const [trainers, setTrainers] = useState([]);
  useEffect(() => {
    api.get('/public/trainers').then((res) => setTrainers(res.data.trainers || [])).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-black text-white">EXPERT TRAINERS</h1>
      <p className="mt-2 text-zinc-400">Work 1-on-1 or in group sessions with our certified coaching staff.</p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {trainers.map((t) => (
          <div key={t.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <h3 className="text-xl font-bold text-white">{t.user.firstName} {t.user.lastName}</h3>
            <p className="text-sm font-semibold text-red-500">{t.specialty}</p>
            <p className="mt-3 text-sm text-zinc-400">{t.bio || 'Certified personal trainer.'}</p>
            <p className="mt-4 text-xs text-zinc-500">Experience: {t.experienceYrs} years • {t.availability}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ClassesPage() {
  const [classes, setClasses] = useState([]);
  useEffect(() => {
    api.get('/public/classes').then((res) => setClasses(res.data.classes || [])).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-black text-white">FITNESS CLASSES</h1>
      <p className="mt-2 text-zinc-400">High-energy group sessions led by specialized coaches.</p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {classes.map((c) => (
          <div key={c.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <span className="rounded bg-red-600/20 px-2.5 py-0.5 text-xs font-bold text-red-400">{c.category}</span>
            <h3 className="mt-3 text-xl font-bold text-white">{c.title}</h3>
            <div className="mt-4 space-y-1.5 text-xs text-zinc-400">
              <p className="flex items-center gap-2"><Calendar className="h-4 w-4 text-red-500" /> {c.scheduleDay} at {c.startTime}</p>
              <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-red-500" /> {c.durationMin} mins • Capacity: {c.capacity}</p>
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-red-500" /> {c.location}</p>
            </div>
            <Link to="/login" className="mt-5 block rounded-lg border border-zinc-700 py-2 text-center text-xs font-bold text-white hover:border-red-500">
              Log in to Book
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FacilitiesPage() {
  const zones = [
    { name: 'Olympic Lifting Zone', desc: '12 calibrated power racks, bumper plates, and deadlift platforms.' },
    { name: 'Cardio & Conditioning Deck', desc: 'Commercial treadmills, Concept2 rowers, assault bikes, and stair climbers.' },
    { name: 'Combat & Turf Studio', desc: '30-meter sled turf, heavy punching bags, and kettlebell racks.' },
    { name: 'Locker & Recovery Suites', desc: 'Private showers, digital lockers, and stretching/mobility area.' },
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-black text-white">GYM FACILITIES</h1>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {zones.map((z) => (
          <div key={z.name} className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <h3 className="text-xl font-bold text-white">{z.name}</h3>
            <p className="mt-2 text-sm text-zinc-400">{z.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GalleryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-black text-white">FACILITY GALLERY</h1>
      <p className="mt-2 text-zinc-400">Inside IronPulse Fitness.</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {['Main Strength Floor', 'Turf Conditioning', 'Boxing Studio', 'Cardio Deck', 'Yoga & Mobility', 'Recovery Lounge'].map((label) => (
          <div key={label} className="flex h-48 items-end rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-800 to-zinc-950 p-4">
            <span className="rounded bg-zinc-950/80 px-3 py-1 text-xs font-semibold text-white">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TestimonialsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-black text-white">TESTIMONIALS</h1>
      <div className="mt-8 space-y-4">
        {[
          { name: 'Jordan K.', text: 'Lost 14kg in 5 months with structured coaching and consistent tracking.' },
          { name: 'Samantha R.', text: 'Best HIIT and Boxing classes in town. The coaches genuinely care.' },
          { name: 'David M.', text: 'Top-tier equipment, zero wait times, and super clean locker rooms.' },
        ].map((t) => (
          <div key={t.name} className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <p className="text-zinc-300">"{t.text}"</p>
            <p className="mt-2 text-xs font-bold text-red-500">— {t.name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FaqPage() {
  const faqs = [
    { q: 'How does QR check-in work?', a: 'Once you register, your Member Portal generates a unique QR code. Scan it at the front desk for instant check-in.' },
    { q: 'Can I freeze my membership?', a: 'Yes, memberships can be frozen for travel or medical reasons through the front desk or administration.' },
    { q: 'Do you offer a free gym tour?', a: 'Yes! Use the Contact Us page to schedule a complimentary facility tour.' },
  ];
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-black text-white">FREQUENTLY ASKED QUESTIONS</h1>
      <div className="mt-8 space-y-4">
        {faqs.map((f) => (
          <div key={f.q} className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <h3 className="font-bold text-white">{f.q}</h3>
            <p className="mt-2 text-sm text-zinc-400">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', type: 'MEMBERSHIP', message: '' });
  const [status, setStatus] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/public/inquiries', form);
      setStatus(res.data.message);
      setForm({ name: '', email: '', phone: '', type: 'MEMBERSHIP', message: '' });
    } catch {
      setStatus('Failed to submit inquiry. Please check your inputs.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-black text-white">CONTACT & GYM TOURS</h1>
      <p className="mt-2 text-zinc-400">Have questions or want to book a free facility tour? Send us a message.</p>
      <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        {status && <div className="rounded-lg bg-emerald-500/15 p-3 text-sm text-emerald-400">{status}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white" />
          <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <input placeholder="Phone (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white" />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white">
            <option value="MEMBERSHIP">Membership Inquiry</option>
            <option value="GYM_TOUR">Request a Gym Tour</option>
            <option value="GENERAL">General Question</option>
          </select>
        </div>
        <textarea required rows={4} placeholder="Your message..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white" />
        <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-red-700">
          <Send className="h-4 w-4" /> Submit Inquiry
        </button>
      </form>
    </div>
  );
}
