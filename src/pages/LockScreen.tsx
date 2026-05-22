import { useState } from "react";
import { Lock, Eye, EyeOff, Shield, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import type { useWallet } from "@/hooks/useWallet";

interface LockScreenProps {
  wallet: ReturnType<typeof useWallet>;
}

export function LockScreen({ wallet }: LockScreenProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [focused, setFocused] = useState(false);

  const handleUnlock = () => {
    setError("");
    if (!password) {
      setError("请输入密码");
      return;
    }
    const success = wallet.unlockWallet(password);
    if (success) {
      toast.success("钱包已解锁");
    } else {
      setError("密码错误");
      toast.error("密码错误");
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] relative overflow-hidden flex flex-col items-center justify-center px-6">
      {/* Animated background rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[500px] h-[500px] rounded-full border border-[#38BDF8]/5 absolute" />
        <div className="w-[400px] h-[400px] rounded-full border border-[#38BDF8]/10 absolute animate-pulse-slow" />
        <div className="w-[300px] h-[300px] rounded-full border border-[#38BDF8]/15 absolute" />
      </div>

      <div className="relative z-10 w-full max-w-sm w-full">
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-3 mb-6">
            <img src="/imtoken-logo.png" alt="imToken" className="w-10 h-10 rounded-xl shadow-[0_0_15px_rgba(56,189,248,0.3)]" />
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br from-[#38BDF8] to-[#818CF8] flex items-center justify-center transition-all duration-500 ${focused ? "shadow-[0_0_30px_rgba(56,189,248,0.4)]" : ""}`}>
              <Lock className="w-5 h-5 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">钱包已锁定</h1>
          <p className="text-[#64748B] text-sm">超过 10 分钟无操作，钱包已自动锁定</p>
        </div>

        <div className="glass-card p-6">
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={(e) => e.key === "Enter" && handleUnlock()}
              placeholder="输入钱包密码"
              className={`glass-input w-full px-4 py-4 pr-12 text-base transition-all duration-300 ${focused ? "shadow-[0_0_20px_rgba(56,189,248,0.15)] border-[#38BDF8]" : ""}`}
              autoFocus
            />
            <button
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-white transition-colors"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 mt-3 text-[#EF4444] text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <button onClick={handleUnlock} className="glow-btn-primary w-full py-4 mt-4">
            解锁
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 mt-6 text-[#475569]">
          <Shield className="w-4 h-4" />
          <span className="text-xs">由 imToken Core (tcx-wasm) 保护</span>
        </div>
      </div>
    </div>
  );
}
