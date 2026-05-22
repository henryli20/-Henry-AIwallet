import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Copy,
  CheckCircle2,
  Clock,
  Shield,
  AlertTriangle,
  Wallet,
  X,
} from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import {
  getOrderById,
  GIFT_CARD_PRODUCTS,
  getCryptoSymbol,
  updateOrderStatus,
} from "@/lib/giftcards";
import { toast } from "sonner";

function CryptoIcon({ method }: { method: string }) {
  const symbol = getCryptoSymbol(method as "ethereum" | "usdt" | "usdc");
  const colors: Record<string, string> = {
    ETH: "from-[#627EEA] to-[#3C5FC0]",
    USDT: "from-[#26A17B] to-[#118C66]",
    USDC: "from-[#2775CA] to-[#1859A3]",
  };
  const bg = colors[symbol] || colors.ETH;

  // Adaptive font size based on symbol length
  const fontSize = symbol.length <= 3 ? "text-lg sm:text-xl" : "text-sm sm:text-base";

  return (
    <div
      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br ${bg} flex items-center justify-center shadow-[0_0_20px_rgba(0,0,0,0.3)] border-2 border-white/20`}
    >
      <span className={`text-white font-black ${fontSize}`}>{symbol}</span>
    </div>
  );
}

export function GiftCardPay() {
  const navigate = useNavigate();
  const { orderId } = useParams<{ orderId: string }>();
  const order = getOrderById(orderId || "");
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState(1800);
  const [isPaid, setIsPaid] = useState(false);

  const product = order ? GIFT_CARD_PRODUCTS.find((p) => p.id === order.productId) : null;

  useEffect(() => {
    if (!order) return;
    const timer = setInterval(() => setCountdown((prev) => (prev <= 1 ? 0 : prev - 1)), 1000);
    return () => clearInterval(timer);
  }, [order]);

  const handleCopy = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.paymentAddress);
      setCopied(true);
      toast.success("地址已复制");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("复制失败");
    }
  };

  const handleSimulatePay = () => {
    if (!order) return;
    setIsPaid(true);
    updateOrderStatus(order.id, "paid");
    toast.success("支付确认成功！");
    setTimeout(() => navigate(`/giftcard/redeem/${order.id}`), 1500);
  };

  const handleCancel = () => {
    if (!order) return;
    updateOrderStatus(order.id, "delivered");
    toast.info("支付已取消，订单已关闭");
    navigate("/giftcard");
  };

  const formatTime = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  if (!order || !product) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex items-center justify-center">
        <div className="text-center">
          <p className="text-[#94A3B8] mb-4">订单不存在或已过期</p>
          <button onClick={() => navigate("/giftcard")} className="text-[#38BDF8] hover:underline">
            返回礼品卡列表
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 pt-5 sm:pt-6 pb-36 sm:pb-32">
      <div className="max-w-lg mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-[#64748B] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
          <h1 className="text-white font-bold text-base">确认支付</h1>
          <div className="w-14" />
        </div>

        {/* Branding banner: Bitrefill logo | info | crypto icon */}
        <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-[#E4393C]/10 via-[#0B1120] to-[#38BDF8]/10 border border-[#38BDF8]/20">
          <div className="flex items-center justify-between">
            {/* Left: Bitrefill logo */}
            <div className="flex items-center gap-2">
              <img
                src="/bitrefill-logo.png"
                alt="Bitrefill"
                className="w-12 h-12 rounded-lg object-contain"
              />
              <div>
                <p className="text-white text-sm font-medium">Bitrefill</p>
                <p className="text-[#475569] text-[10px]">安全支付网关</p>
              </div>
            </div>

            {/* Center: order info */}
            <div className="text-center">
              <p className="text-white text-sm font-semibold">{product.name}</p>
              <p className="text-[#64748B] text-xs">${order.variantValue}</p>
            </div>

            {/* Right: crypto icon */}
            <div className="flex flex-col items-center">
              <CryptoIcon method={order.paymentMethod} />
              <span className="text-[#38BDF8] text-[10px] font-medium mt-1">
                {order.amountCrypto} {getCryptoSymbol(order.paymentMethod)}
              </span>
            </div>
          </div>
        </div>

        {/* Countdown */}
        <div className="flex items-center justify-center gap-2 mb-5 p-3 rounded-xl bg-[#FBBF24]/5 border border-[#FBBF24]/20">
          <Clock className="w-4 h-4 text-[#FBBF24]" />
          <span className="text-[#FBBF24] text-sm font-medium">支付倒计时：{formatTime(countdown)}</span>
        </div>

        {/* QR Code with dynamic crypto icon in center */}
        <div className="flex flex-col items-center mb-5">
          <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-2xl bg-white p-4 shadow-[0_0_25px_rgba(56,189,248,0.15)]">
            <div className="w-full h-full bg-[#0B1120] rounded-xl flex items-center justify-center relative overflow-hidden">
              {/* QR pattern */}
              <div className="absolute inset-4 grid grid-cols-9 grid-rows-9 gap-[2px]">
                {Array.from({ length: 81 }).map((_, i) => {
                  const row = Math.floor(i / 9);
                  const col = i % 9;
                  const isCorner =
                    (row < 3 && col < 3) ||
                    (row < 3 && col > 5) ||
                    (row > 5 && col < 3);
                  const hash = ((i * 7 + 13) % 100) / 100;
                  return (
                    <div
                      key={i}
                      className={`rounded-sm ${
                        isCorner || hash > 0.3 ? "bg-white" : "bg-transparent"
                      }`}
                    />
                  );
                })}
              </div>
              {/* Center crypto icon overlay */}
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="bg-[#0B1120] rounded-full p-1">
                  <CryptoIcon method={order.paymentMethod} />
                </div>
              </div>
            </div>
          </div>
          <span className="text-[#475569] text-xs mt-2">
            打开钱包扫描二维码，支付 {getCryptoSymbol(order.paymentMethod)}
          </span>
        </div>

        {/* Payment address */}
        <div className="mb-5 p-4 rounded-2xl bg-[#1E293B]/60 border border-[#2A3650]/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[#64748B] text-xs">收款地址</span>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 p-1.5 rounded-lg bg-[#0B1120] hover:bg-[#1E293B] transition-colors"
            >
              {copied ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#64748B]" />
              )}
              <span className="text-[#64748B] text-[10px]">{copied ? "已复制" : "复制"}</span>
            </button>
          </div>
          <p className="text-white text-xs font-mono break-all">{order.paymentAddress}</p>
        </div>

        {/* Warning */}
        <div className="flex items-start gap-2 mb-5 p-3 rounded-xl bg-[#FBBF24]/5 border border-[#FBBF24]/20">
          <AlertTriangle className="w-4 h-4 text-[#FBBF24] flex-shrink-0 mt-0.5" />
          <p className="text-[#FBBF24] text-xs leading-relaxed">
            请确保转账金额准确。本页面为演示，使用 Sepolia 测试网。
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <button
            onClick={handleCancel}
            className="flex-1 py-3.5 rounded-xl bg-[#1E293B] border border-[#2A3650] text-[#94A3B8] font-medium text-sm hover:bg-[#2A3650] hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <X className="w-4 h-4" />
            取消支付
          </button>
          <button
            onClick={handleSimulatePay}
            disabled={isPaid}
            className={`flex-[2] py-3.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
              isPaid
                ? "bg-[#34D399]/20 text-[#34D399]"
                : "bg-gradient-to-r from-[#38BDF8] to-[#818CF8] text-[#0B1120] hover:shadow-[0_0_20px_rgba(56,189,248,0.3)]"
            }`}
          >
            {isPaid ? (
              <><CheckCircle2 className="w-5 h-5" />支付已确认</>
            ) : (
              <><Wallet className="w-5 h-5" />确认支付</>
            )}
          </button>
        </div>

        <div className="text-center pt-3">
          <span className="text-[#475569] text-[10px] flex items-center justify-center gap-1">
            <Shield className="w-2.5 h-2.5 text-[#34D399]" />
            由 Bitrefill 提供安全支付网关
          </span>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
