import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Zap, Globe, Rocket, LogIn, Sparkles } from "lucide-react";
import { CrystalBackground } from "@/components/CrystalBackground";
import type { useWallet } from "@/hooks/useWallet";

interface WelcomeProps {
  onCreate: () => void;
  onImport: () => void;
  wallet: ReturnType<typeof useWallet>;
}

function TechOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frameId: number;
    let w = 0, h = 0;

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const scanY = (Date.now() * 0.05) % (h + 100) - 50;
      const grad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
      grad.addColorStop(0, "rgba(56,189,248,0)");
      grad.addColorStop(0.5, "rgba(56,189,248,0.06)");
      grad.addColorStop(1, "rgba(56,189,248,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, scanY - 40, w, 80);

      ctx.strokeStyle = "rgba(56,189,248,0.025)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 60) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 60) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frameId); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-[2]" />;
}

export function Welcome({ onCreate, onImport, wallet }: WelcomeProps) {
  const navigate = useNavigate();
  const hasAccounts = wallet.accounts.length > 0;

  const handleReenter = () => {
    wallet.switchAccount(wallet.accounts[0]?.id || "");
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col">
      <CrystalBackground />
      <TechOverlay />

      {/* Top nav */}
      <nav className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-4 backdrop-blur-md bg-[#0B1120]/60 border-b border-[#38BDF8]/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-[#38BDF8] to-[#818CF8] flex items-center justify-center shadow-[0_0_12px_rgba(56,189,248,0.3)]">
            <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <span className="text-white font-bold text-base sm:text-lg tracking-tight">Henry-AIwallet</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <img src="/bitrefill-logo.png" alt="Bitrefill" className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg object-contain" />
          <img src="/imtoken-logo.png" alt="imToken" className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg" />
          <img src="/anniversary-logo.png" alt="10th Anniversary" className="w-8 h-8 sm:w-10 sm:h-10" />
          <span className="text-[#FBBF24] text-xs sm:text-sm font-medium hidden sm:inline">imToken 10th Anniversary</span>
        </div>
      </nav>

      {/* Hero content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 text-center pb-8">

        {/* Anniversary badge */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[#FBBF24]/30 bg-[#FBBF24]/10 mb-6 shadow-[0_0_20px_rgba(251,191,36,0.15)]">
            <Sparkles className="w-5 h-5 text-[#FBBF24]" />
            <span className="text-[#FBBF24] text-lg sm:text-xl font-bold">
              祝愿imToken十周年快乐！
            </span>
            <Sparkles className="w-5 h-5 text-[#FBBF24]" />
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/5">
            <Zap className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span className="text-[#38BDF8] text-xs font-medium">Powered by imToken Core (tcx-wasm)</span>
          </div>
        </div>

        {/* Main title - gradient glow with Rocket icons */}
        <div className="flex items-center justify-center gap-2 sm:gap-4">
          <Rocket className="w-6 h-6 sm:w-10 sm:h-10 text-[#A78BFA] drop-shadow-[0_0_8px_rgba(167,139,250,0.5)] flex-shrink-0" />
          <h1
            className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight"
            style={{
              background: "linear-gradient(135deg, #FFFFFF 0%, #38BDF8 50%, #818CF8 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              filter: "drop-shadow(0 0 20px rgba(56,189,248,0.3)) drop-shadow(0 0 40px rgba(129,140,248,0.15))",
              letterSpacing: "-0.02em",
            }}
          >
            未来货币，已可消费
          </h1>
          <Rocket className="w-6 h-6 sm:w-10 sm:h-10 text-[#38BDF8] drop-shadow-[0_0_8px_rgba(56,189,248,0.5)] flex-shrink-0" />
        </div>

        <p className="text-[#94A3B8] text-base sm:text-lg max-w-lg mt-4 sm:mt-6 mb-8 sm:mb-10 leading-relaxed px-2">
          基于 imToken Core 十年技术沉淀，构建你的下一代 Web3 资产管家
        </p>

        {/* Buttons */}
        <div className="flex flex-col gap-3 w-full max-w-md px-2 sm:px-0">
          {hasAccounts && (
            <button
              onClick={handleReenter}
              className="glow-btn-primary w-full py-3.5 sm:py-4 shadow-[0_0_20px_rgba(56,189,248,0.2)] flex items-center justify-center gap-2"
            >
              <LogIn className="w-5 h-5" />
              重新进入钱包
            </button>
          )}
          <button
            onClick={onCreate}
            className={`w-full py-3.5 sm:py-4 rounded-xl font-semibold text-sm sm:text-base transition-all ${
              hasAccounts
                ? "bg-[#1E293B] border border-[#2A3650] text-[#38BDF8] hover:bg-[#38BDF8]/10 hover:border-[#38BDF8]/40"
                : "glow-btn-primary shadow-[0_0_20px_rgba(56,189,248,0.2)]"
            }`}
          >
            创建全新钱包
          </button>
          <button onClick={onImport} className="glow-btn-secondary w-full py-3.5 sm:py-4 text-sm sm:text-base">
            导入已有助记词
          </button>
        </div>

        <div className="mt-8 sm:mt-12 flex items-center gap-4 sm:gap-8 text-[#475569]">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-[10px] sm:text-xs">本地签名</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-[10px] sm:text-xs">Sepolia 测试网</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-[10px] sm:text-xs">多链支持</span>
          </div>
        </div>
      </div>
    </div>
  );
}
