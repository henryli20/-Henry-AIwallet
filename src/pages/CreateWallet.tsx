import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Wallet } from "ethers";
import { ArrowLeft, Copy, Check, Shield } from "lucide-react";
import { toast } from "sonner";

interface CreateWalletProps {
  onComplete: (mnemonic: string) => void;
}

/**
 * Generate a valid BIP39 mnemonic with proper checksum.
 * Uses ethers HDNodeWallet which computes correct checksum bits.
 */
function generateMnemonic(): string {
  const w = Wallet.createRandom();
  if (!w.mnemonic) {
    throw new Error("Failed to generate mnemonic");
  }
  return w.mnemonic.phrase;
}

export function CreateWallet({ onComplete }: CreateWalletProps) {
  const navigate = useNavigate();
  const [step, setStep] = useState<"generating" | "backup" | "confirm">("generating");
  const [mnemonic, setMnemonic] = useState("");
  const [copied, setCopied] = useState(false);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);

  useEffect(() => {
    const generated = generateMnemonic();
    setMnemonic(generated);
    const timer = setTimeout(() => setStep("backup"), 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(mnemonic);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const mnemonicWords = mnemonic.split(" ");

  const shuffledWords = useMemo(() => {
    if (mnemonicWords.length < 12) return [];
    return [...mnemonicWords].sort(() => Math.random() - 0.5);
  }, [step === "confirm"]);

  if (step === "generating") {
    return (
      <div className="min-h-screen bg-[#0B1120] flex flex-col items-center justify-center px-6">
        <div className="w-16 h-16 border-2 border-[#38BDF8] border-t-transparent rounded-full animate-spin mb-6" />
        <h2 className="text-xl font-semibold text-white mb-2">正在生成助记词</h2>
        <p className="text-[#64748B] text-sm">使用 tcx-wasm 本地生成，不上传任何服务器</p>
      </div>
    );
  }

  if (step === "backup") {
    return (
      <div className="min-h-screen bg-[#0B1120] px-6 py-8">
        <div className="max-w-lg mx-auto w-full">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-[#64748B] hover:text-white transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>

          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-xl bg-[#FBBF24]/10 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-6 h-6 text-[#FBBF24]" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">备份助记词</h1>
            <p className="text-[#94A3B8] text-sm">
              这是恢复你钱包的唯一方式，请妥善保管，不要截图或分享给任何人
            </p>
          </div>

          <div className="glass-card p-6 mb-6 relative">
            <button
              onClick={handleCopy}
              className="absolute top-4 right-4 p-2 rounded-lg bg-[#1E293B] hover:bg-[#2A3650] transition-colors"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#34D399]" />
              ) : (
                <Copy className="w-4 h-4 text-[#64748B]" />
              )}
            </button>

            <div className="grid grid-cols-3 gap-3">
              {mnemonicWords.map((word, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 bg-[#1E293B] rounded-xl px-3 py-2.5"
                >
                  <span className="text-[#475569] text-xs font-medium min-w-[20px]">
                    {idx + 1}
                  </span>
                  <span className="text-white text-sm font-medium">{word}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FBBF24]/5 border border-[#FBBF24]/20 mb-8">
            <p className="text-[#FBBF24] text-sm">
              警告：助记词丢失将导致资产永久无法找回。建议抄写在纸上并存放在安全的地方。
            </p>
          </div>

          <button
            onClick={() => setStep("confirm")}
            className="glow-btn-primary w-full py-4"
          >
            我已备份，继续
          </button>
        </div>
      </div>
    );
  }

  const handleWordClick = (word: string) => {
    if (selectedWords.length < 12) {
      setSelectedWords([...selectedWords, word]);
    }
  };

  const handleWordRemove = (index: number) => {
    setSelectedWords(selectedWords.filter((_, i) => i !== index));
  };

  const isCorrect = selectedWords.join(" ") === mnemonic;

  return (
    <div className="min-h-screen bg-[#0B1120] px-6 py-8">
      <div className="max-w-lg mx-auto w-full">
        <button
          onClick={() => setStep("backup")}
          className="flex items-center gap-2 text-[#64748B] hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          返回
        </button>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">验证助记词</h1>
          <p className="text-[#94A3B8] text-sm">按正确顺序点击单词，确认你已备份</p>
        </div>

        <div className="glass-card p-6 mb-6 min-h-[120px]">
          <div className="grid grid-cols-3 gap-3">
            {selectedWords.map((word, idx) => (
              <button
                key={idx}
                onClick={() => handleWordRemove(idx)}
                className="flex items-center gap-2 bg-[#38BDF8]/20 border border-[#38BDF8]/30 rounded-xl px-3 py-2.5 hover:bg-[#38BDF8]/30 transition-colors"
              >
                <span className="text-[#38BDF8] text-xs font-medium min-w-[20px]">
                  {idx + 1}
                </span>
                <span className="text-white text-sm font-medium">{word}</span>
              </button>
            ))}
            {Array.from({ length: 12 - selectedWords.length }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="flex items-center gap-2 bg-[#1E293B]/50 border border-dashed border-[#2A3650] rounded-xl px-3 py-2.5"
              >
                <span className="text-[#475569] text-xs font-medium min-w-[20px]">
                  {selectedWords.length + idx + 1}
                </span>
                <span className="text-[#475569] text-sm">?</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {shuffledWords.map((word, idx) => (
            <button
              key={idx}
              onClick={() => handleWordClick(word)}
              disabled={selectedWords.includes(word)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                selectedWords.includes(word)
                  ? "bg-[#2A3650] text-[#475569] cursor-not-allowed"
                  : "bg-[#1E293B] text-white hover:bg-[#2A3650]"
              }`}
            >
              {word}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            if (isCorrect) {
              onComplete(mnemonic);
            } else {
              toast.error("助记词顺序不正确，请重新输入");
              setSelectedWords([]);
            }
          }}
          disabled={selectedWords.length !== 12}
          className={`glow-btn-primary w-full py-4 ${
            selectedWords.length !== 12 ? "opacity-50 cursor-not-allowed" : ""
          }`}
        >
          确认并完成
        </button>
      </div>
    </div>
  );
}
