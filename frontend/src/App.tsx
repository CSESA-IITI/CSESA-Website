import { lazy, Suspense, useState, useEffect } from "react";

import Footer from "./components/Footer";
import LoadingPage from "./components/Loading";
import CursorGlow from "./components/CursorGlow";
import { AuthProvider } from "./contexts/AuthContext";
import { ToastProvider } from "./contexts/ToastContext";
import FuturisticNavbar from "./components/Navbar";
import ToastContainer from "./components/ToastContainer";
import OnboardingModal from "./components/OnboardingModal";
const LazyVault = lazy(() => import("./pages/Vault"));

const LazyHome = lazy(() => import("./pages/Home"));
const LazyTeam = lazy(() => import("./pages/Team"));
const LazyEvents = lazy(() => import("./pages/Events"));
const LazyProjects = lazy(() => import("./pages/Projects"));
const LazyContact = lazy(() => import("./pages/ContactUs"));
const LazyLogin = lazy(() => import("./pages/Login"));
const LazyProfile = lazy(() => import("./pages/Profile"));
const LazyNotFound = lazy(() => import("./pages/NotFound"));

import { HashRouter as Router, Route, Routes } from "react-router-dom";
import { AnimatePresence } from "framer-motion";

import "./App.css";
import apiClient from "./apiClient";

function App() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const startTime = Date.now();
    const minLoadTime = 1500;

    const wakeUpServer = async () => {
      try {
        await apiClient.get('/events/');
      } catch (error) {
        console.error("Failed to wake up server:", error);
      } finally {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, minLoadTime - elapsed);
        setTimeout(() => {
          setIsLoading(false);
        }, remaining);
      }
    };

    wakeUpServer();
  }, []);

  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <main className="flex-grow">
            <AnimatePresence>{isLoading && <LoadingPage />}</AnimatePresence>
            <CursorGlow />
            <FuturisticNavbar />
            <Suspense fallback={null}>
              <Routes>
                <Route path="/" element={<LazyHome />} />
                <Route path="/team" element={<LazyTeam />} />
                <Route path="/events" element={<LazyEvents />} />
                <Route path="/projects" element={<LazyProjects />} />
                <Route path="/contact" element={<LazyContact />} />
                <Route path="/login" element={<LazyLogin />} />
                <Route path="/profile" element={<LazyProfile />} />
                <Route path="/vault" element={<LazyVault />} />
                <Route path="*" element={<LazyNotFound />} />
              </Routes>
            </Suspense>
            <OnboardingModal />
          </main>
          <Footer />
          <ToastContainer />
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
