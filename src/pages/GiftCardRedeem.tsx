import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Gift, Mail, Copy, CheckCircle2, AlertTriangle, Smartphone, Monitor } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { getOrderById, GIFT_CARD_PRODUCTS, getProductVariants } from "@/lib/giftcards";
import { useState } from "react";
import { toast } from "sonner";

export function GiftCardRedeem() {
  const navigate = useNavigate();
  const { orderId } = useParams<{ orderId: string }>();
  const order = getOrderById(orderId || "");
  const product = order ? GIFT_CARD_PRODUCTS.find((p) => p.id === order.productId) : null;

  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText("DEMO-CODE-1234-5678");
      setCopied(true);
      toast.success("兑换码已复制");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("复制失败");
    }
  };

  if (!order || !product) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex items-center justify-center">
        <div className="text-center">
          <p className="text-[#94A3B8] mb-4">订单不存在</p>
          <button onClick={() => navigate("/giftcard")} className="text-[#38BDF8] hover:underline">
            返回礼品卡列表
          </button>
        </div>
      </div>
    );
  }

  const variants = getProductVariants(product.id);
  const variant = variants.find((v) => v.id === order.variantId);

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 pt-5 sm:pt-6 pb-36 sm:pb-32">
      <div className="max-w-lg mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate("/giftcard")}
            className="flex items-center gap-2 text-[#64748B] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#34D399] to-[#10B981] flex items-center justify-center">
              <Gift className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-white font-bold text-lg">发放成功</h1>
          </div>
          <div className="w-14" />
        </div>

        {/* Success banner */}
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-[#34D399]/10 to-[#10B981]/10 border border-[#34D399]/20">
          <div className="flex items-center justify-center gap-2 mb-2">
            <CheckCircle2 className="w-6 h-6 text-[#34D399]" />
            <span className="text-[#34D399] font-bold text-lg">支付确认成功</span>
          </div>
          <p className="text-[#94A3B8] text-sm text-center">
            {product.name} ${variant?.value || "-"} (≈ ¥{((variant?.value || 0) * 6.85).toFixed(2)})
          </p>
        </div>

        {/* Redeem code card */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1E293B] to-[#151E32] border border-[#2A3650] mb-5">
          <div className="text-center mb-4">
            <h3 className="text-[#94A3B8] text-sm mb-1">礼品卡兑换码</h3>
            <div className="flex items-center justify-center gap-2">
              <span className="text-white text-2xl font-mono font-bold tracking-wider">
                DEMO-CODE-1234
              </span>
              <button
                onClick={handleCopy}
                className="p-1.5 rounded-lg bg-[#0B1120] hover:bg-[#1E293B] transition-colors"
              >
                {copied ? (
                  <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                ) : (
                  <Copy className="w-4 h-4 text-[#64748B]" />
                )}
              </button>
            </div>
          </div>

          {/* Simulated card visual */}
          <div className="relative p-4 rounded-xl bg-gradient-to-r from-[#38BDF8]/20 to-[#818CF8]/20 border border-[#38BDF8]/30 mb-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-white font-bold">{product.brand}</span>
              <span className="text-[#38BDF8] text-xs">Gift Card</span>
            </div>
            <div className="text-white text-lg font-mono tracking-widest">
              ****-****-****-5678
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-[#94A3B8] text-[10px]">有效期至 2027-12-31</span>
              <div className="text-right">
                <span className="text-[#FBBF24] text-sm font-bold">${variant?.value || "-"}</span>
                <span className="text-[#64748B] text-[10px] block">≈ ¥{((variant?.value || 0) * 6.85).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Alert */}
          <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FBBF24]/5 border border-[#FBBF24]/20">
            <AlertTriangle className="w-4 h-4 text-[#FBBF24] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[#FBBF24] text-xs font-medium">此兑换码为演示用途</p>
              <p className="text-[#475569] text-[10px] mt-1">
                真实场景中，兑换码将通过邮件发送至您登记的邮箱：{order.email}
              </p>
            </div>
          </div>
        </div>

        {/* Email notification */}
        <div className="p-4 rounded-2xl bg-[#1E293B]/60 border border-[#2A3650]/50 mb-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-[#38BDF8]/10 flex items-center justify-center">
              <Mail className="w-5 h-5 text-[#38BDF8]" />
            </div>
            <div>
              <h3 className="text-white text-sm font-medium">邮件通知已发送</h3>
              <p className="text-[#64748B] text-xs">{order.email}</p>
            </div>
          </div>
          <p className="text-[#475569] text-xs leading-relaxed">
            真实场景下，系统将调用 Bitrefill /orders/{"{id}"} API 获取兑换码，
            并通过邮件服务将兑换码发送至您的邮箱。此处仅作演示。
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handleCopy}
            className="flex-1 py-3 rounded-xl bg-[#1E293B] border border-[#2A3650] text-[#94A3B8] text-sm font-medium hover:bg-[#2A3650] transition-all flex items-center justify-center gap-2"
          >
            <Copy className="w-4 h-4" />
            复制兑换码
          </button>
          <button
            onClick={async () => {
              // Detect mobile
              const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
              if (isMobile) {
                // Mobile: use Web Share API or fallback
                try {
                  const canvas = document.createElement("canvas");
                  canvas.width = 600;
                  canvas.height = 340;
                  const ctx = canvas.getContext("2d");
                  if (ctx) {
                    // Draw gift card visual
                    ctx.fillStyle = "#0B1120";
                    ctx.fillRect(0, 0, 600, 340);
                    // Border
                    ctx.strokeStyle = "#38BDF8";
                    ctx.lineWidth = 2;
                    ctx.strokeRect(8, 8, 584, 324);
                    // Brand
                    ctx.fillStyle = "#FFFFFF";
                    ctx.font = "bold 28px sans-serif";
                    ctx.fillText(product.brand, 40, 60);
                    // Card number
                    ctx.fillStyle = "#94A3B8";
                    ctx.font = "20px monospace";
                    ctx.fillText("DEMO-CODE-1234-5678", 40, 160);
                    // Value: USD on top, CNY below
                    ctx.fillStyle = "#FBBF24";
                    ctx.font = "bold 32px sans-serif";
                    ctx.fillText("$" + (variant?.value || "-"), 40, 250);
                    ctx.fillStyle = "#64748B";
                    ctx.font = "16px sans-serif";
                    ctx.fillText("≈ ¥" + ((variant?.value || 0) * 6.85).toFixed(2), 40, 278);
                    // Date
                    ctx.fillStyle = "#475569";
                    ctx.font = "14px sans-serif";
                    ctx.fillText("有效期至 2027-12-31", 40, 310);
                  }
                  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
                  const file = new File([blob], `${product.brand}_giftcard.png`, { type: "image/png" });
                  if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    await navigator.share({ files: [file], title: `${product.brand} 礼品卡` });
                    toast.success("已唤起分享");
                  } else {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `${product.brand}_giftcard.png`;
                    a.click();
                    URL.revokeObjectURL(url);
                    toast.success("已保存到相册");
                  }
                } catch {
                  toast.error("保存失败");
                }
              } else {
                // PC: download file
                try {
                  const canvas = document.createElement("canvas");
                  canvas.width = 600;
                  canvas.height = 340;
                  const ctx = canvas.getContext("2d");
                  if (ctx) {
                    ctx.fillStyle = "#0B1120";
                    ctx.fillRect(0, 0, 600, 340);
                    ctx.strokeStyle = "#38BDF8";
                    ctx.lineWidth = 2;
                    ctx.strokeRect(8, 8, 584, 324);
                    ctx.fillStyle = "#FFFFFF";
                    ctx.font = "bold 28px sans-serif";
                    ctx.fillText(product.brand, 40, 60);
                    ctx.fillStyle = "#94A3B8";
                    ctx.font = "20px monospace";
                    ctx.fillText("DEMO-CODE-1234-5678", 40, 160);
                    // Value: USD on top, CNY below
                    ctx.fillStyle = "#FBBF24";
                    ctx.font = "bold 32px sans-serif";
                    ctx.fillText("$" + (variant?.value || "-"), 40, 250);
                    ctx.fillStyle = "#64748B";
                    ctx.font = "16px sans-serif";
                    ctx.fillText("≈ ¥" + ((variant?.value || 0) * 6.85).toFixed(2), 40, 278);
                    // Date
                    ctx.fillStyle = "#475569";
                    ctx.font = "14px sans-serif";
                    ctx.fillText("有效期至 2027-12-31", 40, 310);
                  }
                  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${product.brand}_giftcard.png`;
                  a.click();
                  URL.revokeObjectURL(url);
                  toast.success("已下载至电脑");
                } catch {
                  toast.error("下载失败");
                }
              }
            }}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#38BDF8] to-[#818CF8] text-[#0B1120] text-sm font-medium hover:shadow-[0_0_15px_rgba(56,189,248,0.3)] transition-all flex items-center justify-center gap-2"
          >
            {typeof navigator !== "undefined" && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ? (
              <><Smartphone className="w-4 h-4" />保存到相册</>
            ) : (
              <><Monitor className="w-4 h-4" />下载到电脑</>
            )}
          </button>
        </div>

        {/* Bitrefill branding */}
        <div className="mt-6 text-center">
          <p className="text-[#475569] text-[10px] mb-2">由 Bitrefill 技术支持</p>
          <p className="text-[#475569] text-[10px] leading-relaxed">
            加密货币最终回归消费场景
            <br />
            用数字资产，买遍全球
          </p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
