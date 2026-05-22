import { useState, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Mail, AlertCircle, ChevronRight, CreditCard } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import {
  GIFT_CARD_PRODUCTS,
  getProductVariants,
  type GiftCardVariant,
  getCryptoSymbol,
  convertToCrypto,
  PAYMENT_ADDRESSES,
  saveOrder,
  addHolding,
  usdToCNY,
  type GiftCardOrder,
  type GiftCardHolding,
} from "@/lib/giftcards";
import { toast } from "sonner";
import type { useWallet } from "@/hooks/useWallet";

interface GiftCardBuyProps {
  wallet: ReturnType<typeof useWallet>;
}

export function GiftCardBuy({ wallet }: GiftCardBuyProps) {
  const navigate = useNavigate();
  const { productId } = useParams<{ productId: string }>();
  const product = GIFT_CARD_PRODUCTS.find((p) => p.id === productId);

  const variants = useMemo(() => product ? getProductVariants(product.id) : [], [product]);

  const [selectedVariant, setSelectedVariant] = useState<GiftCardVariant | null>(null);
  const [email, setEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"ethereum" | "usdt" | "usdc">("ethereum");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get ETH balance from tokenHoldings
  const ethHolding = wallet.tokenHoldings.find((t) => t.symbol === "ETH");
  const ethBalance = parseFloat(ethHolding?.balance || "0");

  if (!product) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex items-center justify-center">
        <div className="text-center">
          <p className="text-[#94A3B8] mb-4">礼品卡不存在</p>
          <button onClick={() => navigate("/giftcard")} className="text-[#38BDF8] hover:underline">
            返回礼品卡列表
          </button>
        </div>
      </div>
    );
  }

  const handleCreateOrder = () => {
    if (!selectedVariant) { toast.error("请选择面值"); return; }
    if (!email || !email.includes("@")) { toast.error("请输入有效的邮箱地址"); return; }

    const priceUSD = selectedVariant.priceUSD;
    const cryptoAmount = parseFloat(convertToCrypto(priceUSD, paymentMethod));

    // Check balance
    const tokenHolding = wallet.tokenHoldings.find((h) => h.symbol === getCryptoSymbol(paymentMethod));
    const tokenBalance = parseFloat(tokenHolding?.balance || "0");

    if (paymentMethod === "ethereum" && ethBalance < cryptoAmount) {
      toast.error(`ETH 余额不足。当前：${ethBalance.toFixed(6)} ETH，需要：${cryptoAmount.toFixed(6)} ETH`);
      return;
    }
    if ((paymentMethod === "usdt" || paymentMethod === "usdc") && tokenBalance < cryptoAmount) {
      toast.error(`${getCryptoSymbol(paymentMethod)} 余额不足。当前：${tokenBalance.toFixed(2)}，需要：${cryptoAmount.toFixed(2)}`);
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const order: GiftCardOrder = {
        id: "gc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 5),
        productId: product.id,
        variantId: selectedVariant.id,
        variantValue: selectedVariant.value,
        email,
        paymentMethod,
        paymentAddress: PAYMENT_ADDRESSES[paymentMethod],
        amountCrypto: cryptoAmount.toFixed(6),
        amountUSD: priceUSD,
        status: "pending",
        createdAt: Date.now(),
      };

      saveOrder(order);

      // Add to gift card asset pool
      const holding: GiftCardHolding = {
        productId: product.id,
        variantValue: selectedVariant.value,
        variantId: selectedVariant.id,
        amountUSD: priceUSD,
        purchasedAt: Date.now(),
      };
      addHolding(holding);

      // Deduct from crypto asset pool
      if (paymentMethod === "ethereum") {
        wallet.updateBalance((ethBalance - cryptoAmount).toFixed(6));
      } else {
        const newBal = (tokenBalance - cryptoAmount).toFixed(2);
        wallet.updateTokenBalance(getCryptoSymbol(paymentMethod), newBal);
      }

      toast.success("订单创建成功，请前往支付");
      navigate(`/giftcard/pay/${order.id}`);
      setIsSubmitting(false);
    }, 800);
  };

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 pt-5 sm:pt-6 pb-36 sm:pb-32">
      <div className="max-w-lg mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate("/giftcard")} className="flex items-center gap-2 text-[#64748B] hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
          <div className="flex items-center gap-2">
            <img src="/bitrefill-logo.png" alt="Bitrefill" className="w-6 h-6 rounded-lg" />
            <h1 className="text-white font-bold text-base">购买{product.brand}礼品卡</h1>
          </div>
          <div className="w-14" />
        </div>

        {/* Product info */}
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#1E293B]/60 border border-[#2A3650]/50 mb-5">
          <div className="w-16 h-16 rounded-xl flex items-center justify-center p-2 flex-shrink-0" style={{ backgroundColor: product.logoBg }}>
            <img src={product.logo} alt={product.brand} className="w-full h-full object-contain" />
          </div>
          <div>
            <h2 className="text-white font-semibold text-base">{product.name}</h2>
            <p className="text-[#64748B] text-xs">{product.redeemMethod}</p>
          </div>
        </div>

        {/* Select variant - small amounts */}
        <div className="mb-5">
          <h3 className="text-[#94A3B8] text-sm font-medium mb-3">选择面值</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {variants.map((variant) => {
              const isSelected = selectedVariant?.id === variant.id;
              return (
                <button
                  key={variant.id}
                  onClick={() => setSelectedVariant(variant)}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    isSelected
                      ? "border-[#38BDF8] bg-[#38BDF8]/10"
                      : "border-[#2A3650] bg-[#1E293B]/60 hover:border-[#38BDF8]/30"
                  }`}
                >
                  <div className="text-white font-bold text-lg">
                    ${variant.priceUSD.toFixed(variant.priceUSD < 1 ? 2 : 0)}
                  </div>
                  <div className="text-[#64748B] text-[10px] mt-1">
                    {usdToCNY(variant.priceUSD)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Payment method */}
        <div className="mb-5">
          <h3 className="text-[#94A3B8] text-sm font-medium mb-3">支付方式</h3>
          <div className="flex gap-2">
            {(["ethereum", "usdt", "usdc"] as const).map((method) => (
              <button
                key={method}
                onClick={() => setPaymentMethod(method)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                  paymentMethod === method
                    ? "border-[#38BDF8] bg-[#38BDF8]/10 text-[#38BDF8]"
                    : "border-[#2A3650] bg-[#1E293B]/60 text-[#94A3B8] hover:border-[#38BDF8]/30"
                }`}
              >
                {getCryptoSymbol(method)}
              </button>
            ))}
          </div>
        </div>

        {/* Email */}
        <div className="mb-5">
          <h3 className="text-[#94A3B8] text-sm font-medium mb-3">接收邮箱</h3>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#475569]" />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@email.com" className="glass-input w-full pl-10 pr-4 py-3 text-sm" />
          </div>
          <p className="text-[10px] text-[#475569] mt-1.5 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            礼品卡兑换码将发送至该邮箱
          </p>
        </div>

        {/* Summary */}
        {selectedVariant && (
          <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-[#38BDF8]/5 to-[#818CF8]/5 border border-[#38BDF8]/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[#94A3B8] text-sm">卡面价值</span>
              <div className="text-right">
                <span className="text-white text-sm font-medium">${selectedVariant.value}</span>
                <span className="text-[#475569] text-[10px] block">≈ ¥{(selectedVariant.value * 6.85).toFixed(2)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[#94A3B8] text-sm">折扣价</span>
              <span className="text-[#34D399] text-sm font-medium">${selectedVariant.priceUSD.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#2A3650]/30">
              <span className="text-[#94A3B8] text-sm">需支付</span>
              <span className="text-[#38BDF8] text-base font-bold">
                {convertToCrypto(selectedVariant.priceUSD, paymentMethod)} {getCryptoSymbol(paymentMethod)}
              </span>
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          onClick={handleCreateOrder}
          disabled={isSubmitting || !selectedVariant || !email}
          className={`w-full py-4 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
            selectedVariant && email && !isSubmitting
              ? "bg-gradient-to-r from-[#E4393C] to-[#C62828] text-white hover:shadow-[0_0_20px_rgba(228,57,60,0.3)]"
              : "bg-[#1E293B] text-[#475569] cursor-not-allowed"
          }`}
        >
          {isSubmitting ? (
            <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />创建订单中...</>
          ) : (
            <><CreditCard className="w-4 h-4" />创建订单<ChevronRight className="w-4 h-4" /></>
          )}
        </button>
      </div>
      <BottomNav />
    </div>
  );
}
