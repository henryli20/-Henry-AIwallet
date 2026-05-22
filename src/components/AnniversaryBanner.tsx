import { useState } from "react";
import { Sparkles, X, ExternalLink } from "lucide-react";

interface AnniversaryBannerProps {
  mode?: "fixed" | "inline";
}

export function AnniversaryBanner({ mode = "fixed" }: AnniversaryBannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const isFixed = mode === "fixed";

  const bannerStyle = isFixed
    ? { bottom: "calc(60px + env(safe-area-inset-bottom, 0px))" }
    : {};

  return (
    <>
      {isFixed ? (
        <div
          className="fixed left-0 right-0 z-50 px-3 sm:px-4"
          style={bannerStyle}
        >
          <div className="max-w-2xl mx-auto">
            <div className="relative glass-card rounded-2xl p-4 animate-glow">
              <button
                onClick={() => setVisible(false)}
                className="absolute top-2 right-2 text-[#475569] hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(true)}
                className="w-full text-left flex items-center gap-3 group"
              >
                <Sparkles className="w-5 h-5 text-[#FBBF24] flex-shrink-0" />
                <span className="text-sm text-[#94A3B8] group-hover:text-white transition-colors flex-1">
                  <span className="text-gradient font-semibold">
                    imToken 十周年快乐！
                  </span>{" "}
                  基于 imToken Core 十年技术沉淀，点击查看核心技术演进 →
                </span>
                <ExternalLink className="w-4 h-4 text-[#38BDF8] opacity-50 group-hover:opacity-100 transition-opacity" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full px-3 sm:px-4 pt-4 pb-6">
          <div className="max-w-2xl mx-auto w-full">
            <div className="relative glass-card rounded-2xl p-4 animate-glow">
              <button
                onClick={() => setVisible(false)}
                className="absolute top-2 right-2 text-[#475569] hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(true)}
                className="w-full text-left flex items-center gap-3 group"
              >
                <Sparkles className="w-5 h-5 text-[#FBBF24] flex-shrink-0" />
                <span className="text-sm text-[#94A3B8] group-hover:text-white transition-colors flex-1">
                  <span className="text-gradient font-semibold">
                    imToken 十周年快乐！
                  </span>{" "}
                  基于 imToken Core 十年技术沉淀，点击查看核心技术演进 →
                </span>
                <ExternalLink className="w-4 h-4 text-[#38BDF8] opacity-50 group-hover:opacity-100 transition-opacity" />
              </button>
            </div>
          </div>
        </div>
      )}

      {isOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          onClick={() => setIsOpen(false)}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative glass-card rounded-3xl p-6 sm:p-8 max-w-lg w-full max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 text-[#475569] hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-3 mb-4">
                <img
                  src="/imtoken-logo.png"
                  alt="imToken"
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl shadow-[0_0_12px_rgba(56,189,248,0.3)]"
                />
                <img
                  src="/anniversary-logo.png"
                  alt="imToken 10th Anniversary"
                  className="w-20 h-20 sm:w-28 sm:h-28"
                />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">
                imToken 十周年庆典
              </h2>
              <p className="text-[#94A3B8] text-sm">
                十年安全守护，构建 Web3 未来
              </p>
            </div>

            <div className="space-y-4">
              {[
                { year: "2016", title: "imToken 诞生", desc: "首款以太坊移动端钱包上线" },
                { year: "2018", title: "TokenCore 开源", desc: "核心加密库开源，推动行业安全标准" },
                { year: "2020", title: "多链支持", desc: "BTC、Cosmos、Polkadot 等多链接入" },
                { year: "2022", title: "imToken 3.0", desc: "全新架构，硬件钱包支持" },
                { year: "2024", title: "tcx-wasm 发布", desc: "WebAssembly 版本，浏览器原生支持" },
                { year: "2026", title: "十周年庆典", desc: "AI 共创钱包大赛，开启新征程" },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-4 p-4 rounded-xl bg-[#1E293B]/50 border border-[#2A3650]/30"
                >
                  <span className="text-gradient font-bold text-lg min-w-[60px]">
                    {item.year}
                  </span>
                  <div>
                    <h3 className="text-white font-medium text-sm">
                      {item.title}
                    </h3>
                    <p className="text-[#64748B] text-xs mt-1">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 p-4 rounded-xl bg-gradient-to-r from-[#38BDF8]/10 to-[#818CF8]/10 border border-[#38BDF8]/20">
              <p className="text-[#94A3B8] text-sm text-center">
                本项目基于{" "}
                <a
                  href="https://github.com/consenlabs/token-core-monorepo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#38BDF8] hover:underline"
                >
                  token-core-monorepo
                </a>{" "}
                构建，使用 tcx-wasm 实现浏览器端多链钱包
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
