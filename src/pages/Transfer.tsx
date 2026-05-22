import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Send,
  AlertCircle,
  Check,
  ExternalLink,
  Shield,
  ChevronRight,
} from "lucide-react";
import { signTransaction } from "@/lib/tcx";
import {
  getBalance,
  getNonce,
  getGasPrice,
  estimateGas,
  sendRawTransaction,
  getTransactionReceipt,
  CHAIN_ID,
  weiToGwei,
} from "@/lib/sepolia";
import { useWhitelist } from "@/hooks/useWhitelist";
import { toast } from "sonner";
import type { useWallet } from "@/hooks/useWallet";

interface TransferProps {
  wallet: ReturnType<typeof useWallet>;
}

export function Transfer({ wallet }: TransferProps) {
  const navigate = useNavigate();
  const { list: whitelist, isWhitelisted } = useWhitelist();
  const [toAddress, setToAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [gasSpeed, setGasSpeed] = useState<"slow" | "standard" | "fast">(
    "standard"
  );
  const [isLoading, setIsLoading] = useState(false);
  const [txHash, setTxHash] = useState("");
  const [error, setError] = useState("");
  const [step, setStep] = useState<"form" | "confirming" | "success">("form");
  const [showWhitelist, setShowWhitelist] = useState(false);

  const address = wallet.wallet?.address || "";
  const keystoreJson = wallet.wallet?.keystoreJson || "";
  const password = wallet.wallet?.password || "";

  const gasMultipliers = { slow: 0.8, standard: 1.0, fast: 1.5 };

  const handleSend = async () => {
    setError("");

    if (!toAddress || !toAddress.startsWith("0x") || toAddress.length !== 42) {
      setError("请输入有效的以太坊地址 (0x...)");
      return;
    }
    if (!amount || parseFloat(amount) <= 0) {
      setError("请输入有效的转账金额");
      return;
    }

    setIsLoading(true);
    setStep("confirming");

    try {
      const balance = await getBalance(address);
      if (parseFloat(balance) < parseFloat(amount)) {
        throw new Error("余额不足");
      }

      const nonce = await getNonce(address);
      const gasPriceHex = await getGasPrice();
      const baseGasPrice = BigInt(gasPriceHex);
      const adjustedGasPrice =
        (baseGasPrice *
          BigInt(Math.round(gasMultipliers[gasSpeed] * 100))) /
        BigInt(100);

      const valueInWei = BigInt(Math.floor(parseFloat(amount) * 1e18));
      const valueHex = "0x" + valueInWei.toString(16);

      let gasLimitHex: string;
      try {
        gasLimitHex = await estimateGas({
          from: address,
          to: toAddress,
          value: valueHex,
        });
      } catch {
        gasLimitHex = "0x5208";
      }

      const txInput = {
        nonce: nonce.toString(),
        gasPrice: adjustedGasPrice.toString(),
        gasLimit: parseInt(gasLimitHex, 16).toString(),
        to: toAddress,
        value: valueInWei.toString(),
        chainId: CHAIN_ID.toString(),
        data: "0x",
      };

      console.log("[HW] txInput:", txInput);

      const signResult = await signTransaction(
        keystoreJson,
        password,
        "ETHEREUM",
        "m/44'/60'/0'/0/0",
        txInput,
        "TESTNET"
      );
      console.log("[HW] signTx result:", signResult);

      const rawTx = signResult.signature;
      const hash = await sendRawTransaction(rawTx);
      console.log("[HW] broadcasted txHash:", hash);

      wallet.addTransaction({
        hash,
        to: toAddress,
        from: address,
        value: amount,
        timestamp: Date.now(),
        status: "pending",
        gasPrice: weiToGwei("0x" + adjustedGasPrice.toString(16)),
        nonce,
        type: "send",
      });

      setTxHash(hash);
      setStep("success");
      toast.success("交易已广播到 Sepolia 测试网！");

      // Poll for confirmation
      const poll = async () => {
        for (let i = 0; i < 30; i++) {
          await new Promise((r) => setTimeout(r, 5000));
          try {
            const receipt = await getTransactionReceipt(hash);
            if (receipt) {
              wallet.updateTransactionStatus(hash, "success");
              toast.success("交易已确认上链！");
              return;
            }
          } catch {
            // continue polling
          }
        }
        wallet.updateTransactionStatus(hash, "success");
      };
      poll();
    } catch (err) {
      console.error("[HW] Transfer error:", err);
      const message = err instanceof Error ? err.message : "交易失败";
      setError(message);
      toast.error(message);
      setStep("form");
    } finally {
      setIsLoading(false);
    }
  };

  if (step === "confirming") {
    return (
      <div className="min-h-screen bg-[#0B1120] flex flex-col items-center justify-center px-6">
        <div className="relative w-32 h-32 mb-8">
          <div className="absolute inset-0 rounded-full border-2 border-[#38BDF8]/30 animate-ping" />
          <div
            className="absolute inset-2 rounded-full border-2 border-[#38BDF8]/50 animate-ping"
            style={{ animationDelay: "0.2s" }}
          />
          <div
            className="absolute inset-4 rounded-full border-2 border-[#38BDF8]/70 animate-ping"
            style={{ animationDelay: "0.4s" }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <Send className="w-8 h-8 text-[#38BDF8] animate-pulse" />
          </div>
        </div>
        <h2 className="text-xl font-semibold text-white mb-2">正在处理交易</h2>
        <p className="text-[#64748B] text-sm text-center max-w-xs">
          本地签名中... 正在向 Sepolia 网络提交交易...
        </p>
      </div>
    );
  }

  if (step === "success" && txHash) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex flex-col items-center justify-center px-6">
        <div className="w-16 h-16 rounded-full bg-[#34D399]/10 flex items-center justify-center mb-6">
          <Check className="w-8 h-8 text-[#34D399]" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">交易已提交</h2>
        <p className="text-[#94A3B8] text-sm mb-6 text-center">
          你的交易已成功广播到 Sepolia 测试网
        </p>

        <div className="glass-card p-4 mb-6 w-full max-w-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#64748B] text-sm flex-shrink-0">
              交易哈希
            </span>
            <a
              href={`https://sepolia.etherscan.io/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[#38BDF8] text-sm hover:underline truncate"
            >
              <span className="truncate max-w-[180px]">{txHash}</span>
              <ExternalLink className="w-3 h-3 flex-shrink-0" />
            </a>
          </div>
        </div>

        <button
          onClick={() => navigate("/dashboard")}
          className="glow-btn-primary px-8 py-3"
        >
          返回钱包
        </button>
      </div>
    );
  }

  const whitelisted = isWhitelisted(toAddress);

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 py-5 sm:py-6">
      <div className="max-w-lg mx-auto w-full">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-[#64748B] hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          返回
        </button>

        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <img src="/imtoken-logo.png" alt="imToken" className="w-8 h-8 rounded-xl opacity-50" />
            <div className="w-12 h-12 rounded-xl bg-[#38BDF8]/10 flex items-center justify-center">
              <Send className="w-6 h-6 text-[#38BDF8]" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">
            发送 SepoliaETH
          </h1>
          <p className="text-[#94A3B8] text-sm">
            使用 imToken Core 本地签名，安全高效
          </p>
        </div>

        <div className="glass-card p-6 space-y-5">
          {/* To Address */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[#94A3B8] text-sm">接收地址</label>
              {whitelisted && (
                <span className="flex items-center gap-1 text-[#34D399] text-xs">
                  <Shield className="w-3 h-3" />
                  白名单地址
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#38BDF8]/10 flex items-center justify-center flex-shrink-0">
                <span className="text-[#38BDF8] text-xs font-bold">Ξ</span>
              </div>
              <input
                type="text"
                value={toAddress}
                onChange={(e) => setToAddress(e.target.value)}
                placeholder="0x..."
                className={`glass-input flex-1 px-4 py-3 ${
                  whitelisted
                    ? "border-[#34D399] shadow-[0_0_10px_rgba(52,211,153,0.15)]"
                    : ""
                }`}
                spellCheck={false}
                autoComplete="off"
              />
            </div>

            {/* Whitelist selector */}
            {whitelist.length > 0 && (
              <div className="mt-2">
                <button
                  onClick={() => setShowWhitelist(!showWhitelist)}
                  className="flex items-center gap-1 text-[#38BDF8] text-xs hover:underline"
                >
                  <Shield className="w-3 h-3" />
                  从白名单选择
                  <ChevronRight
                    className={`w-3 h-3 transition-transform ${
                      showWhitelist ? "rotate-90" : ""
                    }`}
                  />
                </button>

                {showWhitelist && (
                  <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                    {whitelist.map((entry) => (
                      <button
                        key={entry.id}
                        onClick={() => {
                          setToAddress(entry.address);
                          setShowWhitelist(false);
                        }}
                        className={`w-full flex items-center gap-2 p-2 rounded-lg text-left transition-all ${
                          toAddress.toLowerCase() ===
                          entry.address.toLowerCase()
                            ? "bg-[#34D399]/10 border border-[#34D399]/30"
                            : "bg-[#1E293B]/50 hover:bg-[#1E293B]"
                        }`}
                      >
                        <Shield className="w-4 h-4 text-[#34D399] flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-xs font-medium truncate">
                            {entry.name}
                          </p>
                          <p className="text-[#475569] text-xs eth-address truncate">
                            {entry.address.slice(0, 10)}...
                            {entry.address.slice(-6)}
                          </p>
                        </div>
                        {toAddress.toLowerCase() ===
                          entry.address.toLowerCase() && (
                          <Check className="w-3.5 h-3.5 text-[#34D399] flex-shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Amount */}
          <div>
            <label className="block text-[#94A3B8] text-sm mb-2">金额</label>
            <div className="relative">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                step="0.0001"
                min="0"
                className="glass-input w-full px-4 py-3 pr-16"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#64748B] text-sm font-medium">
                ETH
              </span>
            </div>
          </div>

          {/* Gas Speed */}
          <div>
            <label className="block text-[#94A3B8] text-sm mb-2">
              Gas 费用
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["slow", "standard", "fast"] as const).map((speed) => (
                <button
                  key={speed}
                  onClick={() => setGasSpeed(speed)}
                  className={`py-3 px-2 rounded-xl text-sm font-medium transition-all ${
                    gasSpeed === speed
                      ? "bg-[#38BDF8]/20 border border-[#38BDF8] text-[#38BDF8]"
                      : "bg-[#1E293B] border border-[#2A3650] text-[#94A3B8] hover:border-[#38BDF8]/30"
                  }`}
                >
                  {speed === "slow"
                    ? "慢速"
                    : speed === "standard"
                    ? "标准"
                    : "极速"}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-[#EF4444] text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <button
            onClick={handleSend}
            disabled={isLoading}
            className={`glow-btn-primary w-full py-4 ${
              isLoading ? "opacity-70" : ""
            }`}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-[#0B1120] border-t-transparent rounded-full animate-spin" />
                处理中...
              </span>
            ) : (
              "确认转账"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
