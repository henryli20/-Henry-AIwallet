import { useNavigate } from "react-router-dom";
import { Star, ChevronRight, MapPin, Zap, Mail, CreditCard } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { GIFT_CARD_PRODUCTS } from "@/lib/giftcards";

export function GiftCardProducts() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0B1120] pb-36 sm:pb-32">
      {/* Header with Bitrefill branding */}
      <div className="sticky top-0 z-40 bg-[#0B1120]/95 backdrop-blur-md border-b border-[#1E293B] px-4 py-4">
        <div className="max-w-lg mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/bitrefill-logo.png"
              alt="Bitrefill"
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl"
            />
            <div>
              <h1 className="text-white font-bold text-lg sm:text-xl leading-tight">礼品卡</h1>
              <p className="text-[#475569] text-[10px] sm:text-xs">Bitrefill</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[#FBBF24] text-xs font-medium">Powered by</p>
            <p className="text-[#94A3B8] text-[10px]">Bitrefill</p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto w-full px-4 pt-4">
        {/* Tagline */}
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-[#FBBF24]/10 via-[#38BDF8]/10 to-[#818CF8]/10 border border-[#FBBF24]/20">
          <p className="text-[#FBBF24] font-bold text-base sm:text-lg text-center">
            Bitrefill 可以买遍全球！
          </p>
          <p className="text-[#94A3B8] text-xs text-center mt-1">
            用 ETH / USDT / USDC 购买全球礼品卡
          </p>
        </div>

        {/* Product cards - Bitrefill style */}
        <div className="space-y-6">
          {GIFT_CARD_PRODUCTS.map((product) => (
            <div
              key={product.id}
              className="rounded-2xl bg-[#1E293B]/60 border border-[#2A3650]/50 overflow-hidden"
            >
              {/* Product header with logo */}
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-4 mb-4">
                  {/* Large logo card */}
                  <div
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl flex items-center justify-center flex-shrink-0 p-3 relative"
                    style={{ backgroundColor: product.logoBg }}
                  >
                    <img
                      src={product.logo}
                      alt={product.brand}
                      className="absolute inset-0 m-auto w-[80%] h-[80%] object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-white font-bold text-lg sm:text-xl mb-1">{product.name}</h2>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < Math.floor(product.rating)
                                ? "text-[#FBBF24] fill-[#FBBF24]"
                                : i < product.rating
                                ? "text-[#FBBF24] fill-[#FBBF24]/50"
                                : "text-[#2A3650]"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[#FBBF24] text-xs font-medium">{product.rating}</span>
                      <span className="text-[#475569] text-xs">({product.ratingCount})</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {product.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] text-[#94A3B8] bg-[#0B1120] px-2 py-0.5 rounded-full border border-[#2A3650]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Features list */}
                <div className="space-y-2 mb-4">
                  {product.features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <ChevronRight className="w-3.5 h-3.5 text-[#E4393C] flex-shrink-0" />
                      <span className="text-[#94A3B8] text-xs">{feature}</span>
                    </div>
                  ))}
                </div>

                {/* Region badge */}
                <div className="flex items-center gap-3 mb-4 text-[10px] text-[#475569]">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {product.country === "US" ? "美国" : "中国"}
                  </div>
                  <div className="flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    加密货币支付
                  </div>
                  <div className="flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    邮件交付
                  </div>
                </div>

                {/* Discount badge */}
                <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#34D399]/10 border border-[#34D399]/20 mb-4">
                  <span className="text-[#34D399] text-xs font-semibold">{product.discount}</span>
                </div>
              </div>

              {/* Buy button */}
              <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                <button
                  onClick={() => navigate(`/giftcard/buy/${product.id}`)}
                  className="w-full py-3.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-[#E4393C] to-[#C62828] text-white hover:shadow-[0_0_20px_rgba(228,57,60,0.3)]"
                >
                  <CreditCard className="w-4 h-4" />
                  选择面值购买
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Info footer */}
        <div className="mt-6 mb-4 p-3 rounded-xl bg-[#1E293B]/30 border border-[#2A3650]/30">
          <p className="text-[#475569] text-[10px] text-center leading-relaxed">
            本页面为演示功能，展示加密货币购买礼品卡的完整流程。
            <br />
            实际购买需连接 Bitrefill API。
          </p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
