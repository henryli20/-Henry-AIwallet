import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, AlertCircle } from "lucide-react";

interface ImportWalletProps {
  onComplete: (mnemonic: string) => void;
}

export function ImportWallet({ onComplete }: ImportWalletProps) {
  const navigate = useNavigate();
  const [mnemonic, setMnemonic] = useState("");
  const [error, setError] = useState("");

  const validateMnemonic = (input: string): boolean => {
    const words = input.trim().split(/\s+/);
    return words.length === 12 || words.length === 15 || words.length === 18 || words.length === 21 || words.length === 24;
  };

  const handleSubmit = () => {
    setError("");
    const trimmed = mnemonic.trim().toLowerCase();
    if (!trimmed) {
      setError("请输入助记词");
      return;
    }
    if (!validateMnemonic(trimmed)) {
      setError("助记词应为 12/15/18/21/24 个单词，用空格分隔");
      return;
    }
    onComplete(trimmed);
  };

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
          <div className="w-12 h-12 rounded-xl bg-[#38BDF8]/10 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-6 h-6 text-[#38BDF8]" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">导入助记词</h1>
          <p className="text-[#94A3B8] text-sm">
            输入你的助记词以恢复钱包，所有操作在本地完成
          </p>
        </div>

        <div className="glass-card p-6 mb-6">
          <textarea
            value={mnemonic}
            onChange={(e) => setMnemonic(e.target.value)}
            placeholder="在此输入助记词，单词之间用空格分隔..."
            className="glass-input w-full h-32 resize-none px-4 py-3 text-sm"
            spellCheck={false}
            autoComplete="off"
          />
          {error && (
            <div className="flex items-center gap-2 mt-3 text-[#EF4444] text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}
        </div>

        <button onClick={handleSubmit} className="glow-btn-primary w-full py-4">
          导入钱包
        </button>
      </div>
    </div>
  );
}
