import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Dumbbell, Flame, ShieldCheck, Users, Star } from 'lucide-react';
import api from '../services/api';

export default function Home() {
  const [plans, setPlans] = useState([]);
  const [trainers, setTrainers] = useState([]);

  useEffect(() => {
    api.get('/public/plans').then((res) => setPlans(res.data.plans || [])).catch(() => {});
    api.get('/public/trainers').then((res) => setTrainers(res.data.trainers || [])).catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-800 bg-zinc-950 py-20 sm:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(220,38,38,0.18),transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-red-400">
              <Flame className="h-3.5 w-3.5" /> Performance-Driven Training
            </span>
            <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-6xl">
              FORGE YOUR <span className="text-red-500">STRONGEST</span> SELF.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-zinc-400">
              IronPulse Fitness combines Olympic-grade strength equipment, data-backed coaching, and high-energy group classes in a distraction-free environment.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-red-700"
              >
                Start Membership <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-6 py-3.5 text-sm font-bold text-white transition hover:border-zinc-500"
              >
                Book a Free Tour
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-2 gap-6 border-t border-zinc-800 pt-10 sm:grid-cols-4">
            {[
              { label: 'Active Members', value: '1,200+' },
              { label: 'Certified Trainers', value: '15+' },
              { label: 'Weekly Classes', value: '45+' },
              { label: 'Sq. Ft. Facility', value: '22,000' },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-3xl font-black text-white">{stat.value}</p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wider text-zinc-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Facilities Highlight */}
      <section className="border-b border-zinc-800 bg-zinc-900/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-black text-white">WORLD-CLASS FACILITIES</h2>
            <p className="mt-2 text-zinc-400">Everything you need under one roof.</p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {[
              { icon: Dumbbell, title: 'Strength & Power Zone', desc: '12 Olympic lifting platforms, calibrated plates, and custom Hammer Strength machines.' },
              { icon: Users, title: 'Group & Combat Studios', desc: 'Dedicated turf zone, heavy boxing bags, and climate-controlled yoga & cycling studios.' },
              { icon: ShieldCheck, title: 'Recovery & Tracking', desc: 'Digital QR check-in, body composition scanning, and personalized workout tracking.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-red-600/15 text-red-500">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm text-zinc-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Membership Plans */}
      <section className="border-b border-zinc-800 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div>
              <h2 className="text-3xl font-black text-white">MEMBERSHIP PLANS</h2>
              <p className="mt-1 text-zinc-400">Transparent pricing with zero hidden fees.</p>
            </div>
            <Link to="/plans" className="text-sm font-semibold text-red-500 hover:text-red-400">
              Compare All Plans →
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-xl border p-6 ${
                  plan.isPopular ? 'border-red-600 bg-zinc-900' : 'border-zinc-800 bg-zinc-900/60'
                }`}
              >
                <div>
                  {plan.isPopular && (
                    <span className="mb-3 inline-block rounded bg-red-600 px-2.5 py-0.5 text-xs font-bold uppercase text-white">
                      Most Popular
                    </span>
                  )}
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  <p className="mt-1 text-xs text-zinc-400">{plan.description}</p>
                  <p className="mt-4 text-3xl font-black text-white">
                    ${Number(plan.price).toFixed(2)}
                    <span className="text-xs font-normal text-zinc-500"> / {plan.duration.toLowerCase()}</span>
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {(plan.features || []).map((f) => (
                      <li key={f} className="flex items-center gap-2 text-xs text-zinc-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-red-500" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/register"
                  className="mt-6 block w-full rounded-lg bg-red-600 py-2.5 text-center text-sm font-bold text-white transition hover:bg-red-700"
                >
                  Choose Plan
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trainers Preview */}
      {trainers.length > 0 && (
        <section className="border-b border-zinc-800 bg-zinc-900/30 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-black text-white">MEET OUR COACHES</h2>
            <p className="mt-1 text-zinc-400">Certified specialists dedicated to your results.</p>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {trainers.slice(0, 5).map((t) => (
                <div key={t.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600/20 text-lg font-bold text-red-500">
                    {t.user.firstName[0]}{t.user.lastName[0]}
                  </div>
                  <h3 className="mt-4 font-bold text-white">{t.user.firstName} {t.user.lastName}</h3>
                  <p className="text-xs font-medium text-red-400">{t.specialty}</p>
                  <p className="mt-2 text-xs text-zinc-400">{t.experienceYrs} yrs experience</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-black text-white">MEMBER STORIES</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {[
              { name: 'Jordan K.', quote: 'Lost 14kg in 5 months with Coach Alex. The QR check-in and workout tracking keep me accountable every single day.' },
              { name: 'Samantha R.', quote: 'The Inferno HIIT and Boxing classes are unmatched. Cleanest facility and best equipment in the city.' },
              { name: 'David M.', quote: 'As a powerlifter, having 12 calibrated racks and zero wait times is a dream. Worth every penny.' },
            ].map((item) => (
              <div key={item.name} className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
                <div className="flex gap-1 text-red-500">
                  {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                </div>
                <p className="mt-4 text-sm italic text-zinc-300">"{item.quote}"</p>
                <p className="mt-4 text-xs font-bold text-white">— {item.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
