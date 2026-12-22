import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import {
  AboutPage, PlansPage, TrainersPage, ClassesPage,
  FacilitiesPage, GalleryPage, TestimonialsPage, FaqPage, ContactPage
} from './pages/PublicPages';
import { LoginPage, RegisterPage } from './pages/AuthPages';

import AdminPortal from './pages/portals/AdminPortal';
import ReceptionistPortal from './pages/portals/ReceptionistPortal';
import TrainerPortal from './pages/portals/TrainerPortal';
import MemberPortal from './pages/portals/MemberPortal';

function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/plans" element={<PlansPage />} />
            <Route path="/trainers" element={<TrainersPage />} />
            <Route path="/classes" element={<ClassesPage />} />
            <Route path="/facilities" element={<FacilitiesPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/testimonials" element={<TestimonialsPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route
            path="/portal/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portal/receptionist"
            element={
              <ProtectedRoute allowedRoles={['RECEPTIONIST', 'ADMIN']}>
                <ReceptionistPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portal/trainer"
            element={
              <ProtectedRoute allowedRoles={['TRAINER']}>
                <TrainerPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portal/member"
            element={
              <ProtectedRoute allowedRoles={['MEMBER']}>
                <MemberPortal />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
