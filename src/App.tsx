import { AnimatePresence, motion } from 'motion/react';
import { ResortProvider, useResort } from './context/ResortConfigContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomePage } from './pages/HomePage';
import { RoomsPage } from './pages/RoomsPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { BookingPage } from './pages/BookingPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { BookingPolicyPage } from './pages/BookingPolicyPage';
import { AdminPage } from './pages/AdminPage';

function ResortAppShell() {
  const { activePage } = useResort();

  if (activePage === 'admin') {
    return <AdminPage />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'rooms':
        return <RoomsPage />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'booking':
        return <BookingPage />;
      case 'my-bookings':
        return <MyBookingsPage />;
      case 'policy':
        return <BookingPolicyPage />;
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0A2240]">
      <Navbar />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ResortProvider>
        <ResortAppShell />
      </ResortProvider>
    </ErrorBoundary>
  );
}
