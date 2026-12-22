import { Link } from 'react-router-dom';
import { Dumbbell, Phone, Mail, MapPin, MessageCircle } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-zinc-800 bg-zinc-950 text-zinc-400">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2 text-lg font-black text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white">
              <Dumbbell className="h-4 w-4" />
            </span>
            IRON<span className="text-red-500">PULSE</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed">
            Engineered for peak performance. State-of-the-art strength, conditioning, and recovery facilities.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Quick Links</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/plans" className="hover:text-red-500">Membership Plans</Link></li>
            <li><Link to="/classes" className="hover:text-red-500">Fitness Classes</Link></li>
            <li><Link to="/trainers" className="hover:text-red-500">Expert Trainers</Link></li>
            <li><Link to="/contact" className="hover:text-red-500">Book a Gym Tour</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Opening Hours</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>Mon – Fri: 05:00 AM – 11:00 PM</li>
            <li>Saturday: 06:00 AM – 10:00 PM</li>
            <li>Sunday: 07:00 AM – 08:00 PM</li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Contact</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-red-500" /> 742 Ironwood Ave, Metro City</li>
            <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-red-500" /> +1 (555) 234-5678</li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-red-500" /> hello@ironpulse.fit</li>
          </ul>
          <a
            href="https://wa.me/15552345678?text=Hi%20IronPulse%20Fitness%2C%20I%20would%20like%20to%20inquire%20about%20membership."
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600/20 px-3 py-1.5 text-xs font-semibold text-emerald-400 transition hover:bg-emerald-600/30"
          >
            <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
          </a>
        </div>
      </div>
      <div className="border-t border-zinc-900 py-5 text-center text-xs text-zinc-500">
        © {new Date().getFullYear()} IronPulse Fitness. All rights reserved.
      </div>
    </footer>
  );
}
