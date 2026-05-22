import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpDown, Settings, AlertCircle, TrendingUp } from "lucide-react";
import { calculateSwapOutput } from "@/lib/tokens";
import { BottomNav } from "@/components/BottomNav";
import { toast } from "sonner";
import type { useWallet } from "@/hooks/useWallet";

interface SwapProps {
  wallet: ReturnType<typeof useWallet>;
}

const TOKENS = [
  { symbol: "ETH", name: "Ethereum", icon: "⟠", decimals: 18 },
  { symbol: "USDT", name: "Tether USD", icon: "💵", decimals: 6 },
  { symbol: "USDC", name: "USD Coin", icon: "💲", decimals: 6 },
];

export function Swap({ wallet }: SwapProps) {
  const navigate = useNavigate();
  const [fromToken, setFromToken] = useState("ETH");
  const [toToken, setToToken] = useState("USDT");
  const [fromAmount, setFromAmount] = useState("");
  const [slippage, setSlippage] = useState("0.5");
  const [showSettings, setShowSettings] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const [error, setError] = useState("");

  const toAmount = useMemo(() => {
    if (!fromAmount || parseFloat(fromAmount) <= 0) return "0";
    return calculateSwapOutput(fromToken, toToken, fromAmount);
  }, [fromToken, toToken, fromAmount]);

  const rate = useMemo(() => {
    return calculateSwapOutput(fromToken, toToken, "1");
  }, [fromToken, toToken]);

  const handleSwitch = () => {
    setFromToken(toToken);
    setToToken(fromToken);
    setFromAmount("");
  };

  const handleSwap = async () => {
    setError("");
    if (!fromAmount || parseFloat(fromAmount) <= 0) {
      setError("请输入兑换数量");
      return;
    }
    if (!wallet.wallet?.address) {
      toast.error("请先创建或导入钱包");
      return;
    }

    const fromAmt = parseFloat(fromAmount);
    const toAmt = parseFloat(toAmount);

    // Check balance
    const fromHolding = wallet.tokenHoldings.find((h) => h.symbol === fromToken);
    const fromBal = parseFloat(fromHolding?.balance || "0");
    if (fromBal < fromAmt) {
      setError(`${fromToken} 余额不足 (可用: ${fromBal.toFixed(4)})`);
      return;
    }

    setIsSwapping(true);
    await new Promise((r) => setTimeout(r, 2000));

    // Update balances
    const newFromBal = (fromBal - fromAmt).toFixed(6);
    wallet.updateTokenBalance(fromToken, newFromBal);

    const toHolding = wallet.tokenHoldings.find((h) => h.symbol === toToken);
    const toBal = parseFloat(toHolding?.balance || "0");
    const newToBal = (toBal + toAmt).toFixed(6);
    wallet.updateTokenBalance(toToken, newToBal);

    // Record swap transaction
    wallet.addTransaction({
      hash: "swap_" + Date.now().toString(36),
      to: "swap",
      from: wallet.wallet.address,
      value: fromAmount,
      timestamp: Date.now(),
      status: "success",
      gasPrice: "0",
      nonce: 0,
      type: "swap",
      fromToken,
      toToken,
      toValue: toAmount,
    });

    setIsSwapping(false);
    toast.success(`成功将 ${fromAmount} ${fromToken} 兑换为 ${toAmount} ${toToken}`);
    setFromAmount("");
  };

  const fromTokenInfo = TOKENS.find((t) => t.symbol === fromToken)!;
  const toTokenInfo = TOKENS.find((t) => t.symbol === toToken)!;

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 py-5 sm:py-6">
      <div className="max-w-lg mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-[#64748B] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
          <div className="flex items-center gap-2">
            <img src="/imtoken-logo.png" alt="imToken" className="w-6 h-6 rounded-lg opacity-60" />
            <h1 className="text-white font-bold text-lg">兑换</h1>
          </div>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 rounded-xl bg-[#1E293B] hover:bg-[#2A3650] transition-colors"
          >
            <Settings className="w-4 h-4 text-[#94A3B8]" />
          </button>
        </div>

        {/* Slippage settings */}
        {showSettings && (
          <div className="glass-card p-4 mb-4">
            <h3 className="text-white text-sm font-medium mb-3">滑点容差</h3>
            <div className="flex gap-2">
              {["0.5", "1.0", "2.0", "5.0"].map((s) => (
                <button
                  key={s}
                  onClick={() => setSlippage(s)}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                    slippage === s
                      ? "bg-[#38BDF8]/20 border border-[#38BDF8] text-[#38BDF8]"
                      : "bg-[#1E293B] border border-[#2A3650] text-[#94A3B8] hover:border-[#38BDF8]/30"
                  }`}
                >
                  {s}%
                </button>
              ))}
            </div>
          </div>
        )}

        {/* From Token */}
        <div className="glass-card p-5 mb-2">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[#64748B] text-sm">支付</span>
            <span className="text-[#475569] text-xs">
              余额: {wallet.wallet?.address ? "--" : "0.00"} {fromToken}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="number"
              value={fromAmount}
              onChange={(e) => setFromAmount(e.target.value)}
              placeholder="0.0"
              className="glass-input flex-1 px-4 py-3 text-2xl font-bold text-white"
            />
            <div className="relative">
              <select
                value={fromToken}
                onChange={(e) => {
                  setFromToken(e.target.value);
                  if (e.target.value === toToken) setToToken(fromToken);
                }}
                className="appearance-none glass-input pl-10 pr-8 py-3 text-white font-medium cursor-pointer"
              >
                {TOKENS.map((t) => (
                  <option key={t.symbol} value={t.symbol}>
                    {t.symbol}
                  </option>
                ))}
              </select>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg">
                {fromTokenInfo.icon}
              </span>
            </div>
          </div>
        </div>

        {/* Switch button */}
        <div className="flex justify-center -my-3 relative z-10">
          <button
            onClick={handleSwitch}
            className="w-10 h-10 rounded-full bg-[#1E293B] border border-[#2A3650] flex items-center justify-center hover:bg-[#2A3650] hover:border-[#38BDF8] transition-all"
          >
            <ArrowUpDown className="w-4 h-4 text-[#38BDF8]" />
          </button>
        </div>

        {/* To Token */}
        <div className="glass-card p-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[#64748B] text-sm">接收</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 px-4 py-3 text-2xl font-bold text-white bg-[#1E293B]/50 rounded-xl border border-[#2A3650]">
              {toAmount}
            </div>
            <div className="relative">
              <select
                value={toToken}
                onChange={(e) => {
                  setToToken(e.target.value);
                  if (e.target.value === fromToken) setFromToken(toToken);
                }}
                className="appearance-none glass-input pl-10 pr-8 py-3 text-white font-medium cursor-pointer"
              >
                {TOKENS.map((t) => (
                  <option key={t.symbol} value={t.symbol}>
                    {t.symbol}
                  </option>
                ))}
              </select>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg">
                {toTokenInfo.icon}
              </span>
            </div>
          </div>
        </div>

        {/* Rate info */}
        <div className="glass-card p-4 mb-6">
          <div className="flex items-center justify-between">
            <span className="text-[#64748B] text-sm flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              汇率
            </span>
            <span className="text-white text-sm">
              1 {fromToken} ≈ {rate} {toToken}
            </span>
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-[#64748B] text-sm">滑点容差</span>
            <span className="text-[#38BDF8] text-sm">{slippage}%</span>
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-[#64748B] text-sm">网络</span>
            <span className="text-[#34D399] text-sm">Sepolia Testnet</span>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-[#EF4444] text-sm mb-4">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        <button
          onClick={handleSwap}
          disabled={isSwapping}
          className={`glow-btn-primary w-full py-4 ${isSwapping ? "opacity-70" : ""}`}
        >
          {isSwapping ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-[#0B1120] border-t-transparent rounded-full animate-spin" />
              处理中...
            </span>
          ) : (
            "确认兑换"
          )}
        </button>
      </div>
      <BottomNav />
    </div>
  );
}
