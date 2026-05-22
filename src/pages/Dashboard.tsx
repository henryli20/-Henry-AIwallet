import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Copy,
  Check,
  ArrowUpRight,
  ArrowDownLeft,
  Lock,
  RefreshCw,
  ExternalLink,
  CircleDot,
  ArrowLeftRight,
  Gift,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { getBalance } from "@/lib/sepolia";
import { BottomNav } from "@/components/BottomNav";
import { GIFT_CARD_PRODUCTS } from "@/lib/giftcards";
import { toast } from "sonner";
import type { useWallet } from "@/hooks/useWallet";

interface DashboardProps {
  wallet: ReturnType<typeof useWallet>;
}

export function Dashboard({ wallet }: DashboardProps) {
  const navigate = useNavigate();
  const [balance, setBalance] = useState("0.000000");
  const [usdValue, setUsdValue] = useState("0.00");
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"assets" | "history">("assets");

  const address = wallet.wallet?.address || "";
  const shortAddress = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : "";

  const holdings = wallet.tokenHoldings;
  const ethHolding = holdings.find((h) => h.symbol === "ETH");
  const usdtHolding = holdings.find((h) => h.symbol === "USDT");
  const usdcHolding = holdings.find((h) => h.symbol === "USDC");

  const fetchBalance = useCallback(async () => {
    if (!address) return;
    try {
      setRefreshing(true);
      const bal = await getBalance(address);
      setBalance(bal);
      const ethPrice = 2115;
      setUsdValue((parseFloat(bal) * ethPrice).toFixed(2));

      // Sync chain balance to holdings
      wallet.updateTokenBalance("ETH", bal);
    } catch (err) {
      console.error("[HW] Balance fetch error:", err);
      // Use holdings if chain fetch fails
      if (ethHolding) {
        setBalance(ethHolding.balance);
        const ethPrice = 2115;
        setUsdValue((parseFloat(ethHolding.balance) * ethPrice).toFixed(2));
      }
    } finally {
      setRefreshing(false);
    }
  }, [address, ethHolding, wallet]);

  useEffect(() => {
    fetchBalance();
    const interval = setInterval(fetchBalance, 30000);
    return () => clearInterval(interval);
  }, [fetchBalance]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("地址已复制");
    } catch {
      toast.error("复制失败");
    }
  };

  const handleRefresh = () => {
    fetchBalance();
  };

  const handleLock = () => {
    wallet.lockWallet();
    toast.info("钱包已锁定");
  };

  const formatTimestamp = (ts: number) => {
    const now = Date.now();
    const diff = now - ts;
    if (diff < 60000) return "刚刚";
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
    return new Date(ts).toLocaleDateString("zh-CN");
  };

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 py-5 sm:py-6 pb-36 sm:pb-32">
      <div className="max-w-lg mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <img src="/imtoken-logo.png" alt="imToken" className="w-9 h-9 rounded-xl shadow-[0_0_10px_rgba(56,189,248,0.3)]" />
            <div>
              <span className="text-white font-bold text-lg block leading-tight">Henry-AIwallet</span>
              <span className="text-[#475569] text-[10px] block">Powered by imToken Core</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#34D399]/10 border border-[#34D399]/20">
              <CircleDot className="w-3 h-3 text-[#34D399] animate-pulse" />
              <span className="text-[#34D399] text-xs font-medium">Sepolia</span>
            </div>
            <button
              onClick={handleLock}
              className="p-2 rounded-xl bg-[#1E293B] hover:bg-[#2A3650] transition-colors"
              title="锁定钱包"
            >
              <Lock className="w-4 h-4 text-[#94A3B8]" />
            </button>
          </div>
        </div>

        {/* Address & Balance Card */}
        <div className="glass-card p-5 mb-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-[#64748B] text-xs">钱包地址</span>
              <button
                onClick={handleRefresh}
                className={`p-1 rounded hover:bg-[#1E293B] transition-colors ${
                  refreshing ? "animate-spin" : ""
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#64748B]" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3 mb-5">
            <span className="eth-address text-white text-base flex-1 break-all">
              {shortAddress}
            </span>
            <button
              onClick={handleCopy}
              className="p-2 rounded-lg bg-[#1E293B] hover:bg-[#2A3650] transition-colors flex-shrink-0"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#34D399]" />
              ) : (
                <Copy className="w-4 h-4 text-[#64748B]" />
              )}
            </button>
            <a
              href={`https://sepolia.etherscan.io/address/${address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg bg-[#1E293B] hover:bg-[#2A3650] transition-colors flex-shrink-0"
            >
              <ExternalLink className="w-4 h-4 text-[#64748B]" />
            </a>
          </div>

          {/* Balance - Crypto Asset Pool */}
          <div className="text-center pb-4 border-b border-[#1E293B]">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Wallet className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span className="text-[#64748B] text-[10px]">加密资产池</span>
            </div>
            <span
              className="text-4xl font-bold text-white tracking-tight"
              style={{ fontFamily: "'SF Mono', 'Fira Code', monospace" }}
            >
              {balance}
            </span>
            <span className="text-[#38BDF8] text-xl font-semibold ml-2">
              ETH
            </span>
            <p className="text-[#64748B] text-sm mt-1">≈ ${usdValue} USD</p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-4 gap-3 mt-4">
            <button
              onClick={() => navigate("/transfer")}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 transition-colors"
            >
              <ArrowUpRight className="w-5 h-5 text-[#38BDF8]" />
              <span className="text-white text-[10px] sm:text-xs font-medium">转账</span>
            </button>
            <div className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-[#34D399]/10">
              <ArrowDownLeft className="w-5 h-5 text-[#34D399]" />
              <span className="text-white text-[10px] sm:text-xs font-medium">收款</span>
            </div>
            <button
              onClick={() => navigate("/swap")}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-[#818CF8]/10 hover:bg-[#818CF8]/20 transition-colors"
            >
              <ArrowLeftRight className="w-5 h-5 text-[#818CF8]" />
              <span className="text-white text-[10px] sm:text-xs font-medium">兑换</span>
            </button>
            <button
              onClick={() => navigate("/giftcard")}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-[#FBBF24]/10 hover:bg-[#FBBF24]/20 transition-colors"
            >
              <Gift className="w-5 h-5 text-[#FBBF24]" />
              <span className="text-white text-[10px] sm:text-xs font-medium">礼品卡</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-4 p-1 rounded-xl bg-[#1E293B]/50">
          <button
            onClick={() => setActiveTab("assets")}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "assets"
                ? "bg-[#38BDF8]/20 text-[#38BDF8]"
                : "text-[#64748B] hover:text-white"
            }`}
          >
            资产
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "history"
                ? "bg-[#38BDF8]/20 text-[#38BDF8]"
                : "text-[#64748B] hover:text-white"
            }`}
          >
            交易记录
          </button>
        </div>

        {/* Assets Tab */}
        {activeTab === "assets" && (
          <div className="space-y-3">
            {/* ETH */}
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#627EEA]/20 flex items-center justify-center text-lg flex-shrink-0">
                ⟠
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-white text-sm font-medium">Ethereum</span>
                  <span className="text-white text-sm font-medium">{balance} ETH</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#475569] text-xs">ETH</span>
                  <span className="text-[#475569] text-xs">≈ ${usdValue}</span>
                </div>
              </div>
            </div>

            {/* USDT */}
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#26A17B]/20 flex items-center justify-center text-sm font-bold text-[#26A17B] flex-shrink-0">
                T
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-white text-sm font-medium">Tether USD</span>
                  <span className="text-white text-sm font-medium">{usdtHolding?.balance || "0.00"} USDT</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#475569] text-xs">USDT</span>
                  <span className="text-[#475569] text-xs">≈ ${usdtHolding?.balance || "0.00"}</span>
                </div>
              </div>
            </div>

            {/* USDC */}
            <div className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#2775CA]/20 flex items-center justify-center text-sm font-bold text-[#2775CA] flex-shrink-0">
                C
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-white text-sm font-medium">USD Coin</span>
                  <span className="text-white text-sm font-medium">{usdcHolding?.balance || "0.00"} USDC</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#475569] text-xs">USDC</span>
                  <span className="text-[#475569] text-xs">≈ ${usdcHolding?.balance || "0.00"}</span>
                </div>
              </div>
            </div>

            {/* Gift Card Assets */}
            {wallet.giftCardHoldings.length > 0 && (
              <>
                <div className="flex items-center gap-2 mb-2 mt-1">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#FBBF24]" />
                  <span className="text-[#FBBF24] text-[10px] font-medium">已购礼品卡</span>
                </div>
                {wallet.giftCardHoldings.map((h, idx) => {
                  const prod = GIFT_CARD_PRODUCTS.find((p) => p.id === h.productId);
                  return (
                    <div key={idx} className="glass-card p-4 flex items-center gap-3 mb-2">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center p-1.5 flex-shrink-0"
                        style={{ backgroundColor: prod?.logoBg || "#1E293B" }}
                      >
                        <img src={prod?.logo || ""} alt="" className="w-full h-full object-contain" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-white text-sm font-medium">{prod?.name || h.productId}</span>
                          <span className="text-white text-sm font-medium">${h.variantValue}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#475569] text-xs">{prod?.brand}</span>
                          <span className="text-[#475569] text-xs">≈ ¥{(h.variantValue * 6.85).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {/* Sepolia faucet hint */}
            <div className="p-4 rounded-xl bg-[#FBBF24]/5 border border-[#FBBF24]/20">
              <p className="text-[#FBBF24] text-xs">
                Sepolia 测试网代币可通过{" "}
                <a
                  href="https://sepoliafaucet.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[#FDE68A]"
                >
                  Sepolia Faucet
                </a>{" "}
                获取测试 ETH
              </p>
            </div>
          </div>
        )}

        {/* History Tab */}
        {activeTab === "history" && (
          <div>
            {wallet.transactions.length === 0 ? (
              <div className="text-center py-12">
                <img
                  src="/success-icon.png"
                  alt="No transactions"
                  className="w-16 h-16 mx-auto mb-3 opacity-30"
                />
                <p className="text-[#475569] text-sm">暂无交易记录</p>
              </div>
            ) : (
              <div className="space-y-3">
                {wallet.transactions.map((tx) => (
                  <div
                    key={tx.hash}
                    className="glass-card p-3 flex items-center gap-3"
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        tx.type === "swap"
                          ? "bg-[#818CF8]/10"
                          : tx.status === "pending"
                          ? "bg-[#FBBF24]/10"
                          : tx.status === "success"
                          ? "bg-[#34D399]/10"
                          : "bg-[#EF4444]/10"
                      }`}
                    >
                      {tx.type === "swap" ? (
                        <ArrowLeftRight className="w-5 h-5 text-[#818CF8]" />
                      ) : tx.status === "pending" ? (
                        <RefreshCw className="w-5 h-5 text-[#FBBF24] animate-spin" />
                      ) : (
                        <ArrowUpRight
                          className={`w-5 h-5 ${
                            tx.status === "success"
                              ? "text-[#34D399]"
                              : "text-[#EF4444]"
                          }`}
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-white text-sm font-medium">
                          {tx.type === "swap" ? "兑换" : "转账"}
                        </span>
                        {tx.type === "swap" ? (
                          <span className="text-[#818CF8] text-xs">
                            {tx.fromToken} → {tx.toToken}
                          </span>
                        ) : (
                          <span
                            className={`text-xs ${
                              tx.status === "pending"
                                ? "text-[#FBBF24]"
                                : tx.status === "success"
                                ? "text-[#34D399]"
                                : "text-[#EF4444]"
                            }`}
                          >
                            {tx.status === "pending"
                              ? "处理中"
                              : tx.status === "success"
                              ? "成功"
                              : "失败"}
                          </span>
                        )}
                      </div>
                      <p className="text-[#475569] text-xs truncate">
                        {tx.type === "swap"
                          ? `${tx.value} ${tx.fromToken} → ${tx.toValue} ${tx.toToken}`
                          : `至 ${tx.to.slice(0, 8)}...${tx.to.slice(-4)}`}
                      </p>
                      <p className="text-[#475569] text-xs">
                        {formatTimestamp(tx.timestamp)}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`text-sm font-medium ${
                        tx.type === "swap" ? "text-[#818CF8]" : "text-[#EF4444]"
                      }`}>
                        {tx.type === "swap"
                          ? `${tx.value} ${tx.fromToken}`
                          : `-${tx.value} ETH`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
