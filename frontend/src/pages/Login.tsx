import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Magnet from "../components/ui/Magnet";
import { ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setError("");
    try {
      await login(email, password);
      window.location.href = '/profile'; 
    } catch (err) {
      setError("Login failed. Please check your credentials.");
      console.error('Login failed:', err);
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.95, y: 20 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: "easeOut",
        when: "beforeChildren", 
        staggerChildren: 0.1, 
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4, ease: "easeOut" },
    },
  };

  const errorVariants = {
    initial: { opacity: 0, height: 0, y: -10 },
    animate: { opacity: 1, height: "auto", y: 0 },
    exit: { opacity: 0, height: 0, y: -10 },
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#070b14] text-white px-4 py-24">
      <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(rgba(100,220,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(100,220,255,.07) 1px, transparent 1px)", backgroundSize: "54px 54px", maskImage: "radial-gradient(ellipse at center, black, transparent 75%)" }} />
      <div className="pointer-events-none absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-blue-600/10 blur-3xl" />
      <motion.div
        className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-white/10 bg-[#101827]/90 px-7 py-10 shadow-[0_30px_100px_rgba(0,0,0,.55)] backdrop-blur-2xl md:px-10"
        variants={cardVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="relative z-10">
          <motion.h2
            className="text-3xl font-semibold text-center mb-3 text-white tracking-tight"
            variants={itemVariants}
          >
            CSESA <span className="text-cyan-300">/</span> LOGIN
          </motion.h2>
          <motion.div variants={itemVariants} className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-200/20 bg-cyan-300/10 text-cyan-200"><Sparkles size={21}/></div>
            <p className="text-sm text-slate-400">Your community. Your workspace. One secure sign-in.</p>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-6 ">
            <motion.div variants={itemVariants}>
              <label
                className="block text-sm font-medium mb-2 text-slate-200"
                htmlFor="email"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                className="w-full px-4 py-3 rounded-xl bg-[#080f1b] text-white border border-white/10 focus:outline-none focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-300/10 placeholder:text-slate-600"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </motion.div>

            <motion.div variants={itemVariants}>
              <label
                className="block text-sm font-medium mb-2 text-slate-200"
                htmlFor="password"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                className="w-full px-4 py-3 rounded-xl bg-[#080f1b] text-white border border-white/10 focus:outline-none focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-300/10 placeholder:text-slate-600"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </motion.div>

            <AnimatePresence>
              {error && (
                <motion.div
                  className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-red-300 text-sm font-medium text-center"
                  variants={errorVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div
              className="text-center text-sm text-gray-400 pt-2"
              variants={itemVariants}
            >
              <Magnet padding={500} disabled={false} magnetStrength={10}>
                <motion.button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-6 py-4 font-semibold text-slate-950 transition-all shadow-[0_10px_35px_rgba(103,232,249,.15)] hover:bg-cyan-200"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Sign in <ArrowUpRight size={18}/>
                </motion.button>
              </Magnet>
            </motion.div>
          </form>
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500"><ShieldCheck size={14} className="text-emerald-300"/> Secure member access</div>
        </div>
      </motion.div>
    </section>
  );
};

export default Login;
