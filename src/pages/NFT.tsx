import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Upload, ImagePlus, Trash2, X, Shield } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { toast } from "sonner";
import type { useWallet } from "@/hooks/useWallet";
import { useNFTs } from "@/hooks/useNFTs";

interface NFTProps {
  wallet: ReturnType<typeof useWallet>;
}

const MAX_SIZE = 2 * 1024 * 1024; // 2MB

export function NFTPage({ wallet }: NFTProps) {
  const navigate = useNavigate();
  const { nfts, addNFT, removeNFT } = useNFTs();
  const [showMint, setShowMint] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [isMinting, setIsMinting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const address = wallet.wallet?.address || "";
  const shortAddress = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_SIZE) {
      toast.error(`图片大小超过 2MB 限制 (当前: ${(file.size / 1024 / 1024).toFixed(2)} MB)`);
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("仅支持 JPG/PNG 图片格式");
      return;
    }

    setFileSize(file.size);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPreviewUrl(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleMint = async () => {
    if (!previewUrl) {
      toast.error("请上传图片");
      return;
    }
    if (!name.trim()) {
      toast.error("请输入 NFT 名称");
      return;
    }
    if (!address) {
      toast.error("请先创建钱包");
      return;
    }

    setIsMinting(true);
    // Simulate minting delay
    await new Promise((r) => setTimeout(r, 2500));

    addNFT(name.trim(), description.trim(), previewUrl, address);
    toast.success(`NFT "${name}" 铸造成功！`);

    setIsMinting(false);
    setShowMint(false);
    setName("");
    setDescription("");
    setPreviewUrl("");
    setFileSize(0);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 py-6 pb-36 sm:pb-32">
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
            <h1 className="text-white font-bold text-lg">我的 NFT</h1>
          </div>
          <button
            onClick={() => setShowMint(true)}
            className="p-2 rounded-xl bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 transition-colors"
          >
            <ImagePlus className="w-4 h-4 text-[#38BDF8]" />
          </button>
        </div>

        {/* Mint Modal */}
        {showMint && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => !isMinting && setShowMint(false)} />
            <div className="relative glass-card rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto">
              <button
                onClick={() => !isMinting && setShowMint(false)}
                className="absolute top-4 right-4 text-[#475569] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <h2 className="text-xl font-bold text-white mb-4">铸造 NFT</h2>

              {/* Image upload */}
              <div className="mb-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-square max-h-[240px] rounded-xl border-2 border-dashed border-[#2A3650] hover:border-[#38BDF8] flex flex-col items-center justify-center cursor-pointer transition-colors bg-[#1E293B]/50 overflow-hidden"
                >
                  {previewUrl ? (
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-[#475569] mb-2" />
                      <span className="text-[#475569] text-sm">点击上传 JPG/PNG</span>
                      <span className="text-[#475569] text-xs mt-1">最大 2MB</span>
                    </>
                  )}
                </div>
                {fileSize > 0 && (
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[#34D399] text-xs">{formatSize(fileSize)}</span>
                    <span className="text-[#475569] text-xs">/ 2MB</span>
                  </div>
                )}
              </div>

              {/* Name */}
              <div className="mb-4">
                <label className="block text-[#94A3B8] text-sm mb-2">名称</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="NFT 名称"
                  className="glass-input w-full px-4 py-3"
                />
              </div>

              {/* Description */}
              <div className="mb-4">
                <label className="block text-[#94A3B8] text-sm mb-2">描述</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="描述你的 NFT..."
                  className="glass-input w-full px-4 py-3 h-20 resize-none"
                />
              </div>

              {/* Mint to */}
              <div className="mb-6 p-3 rounded-xl bg-[#38BDF8]/5 border border-[#38BDF8]/20">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#38BDF8]" />
                  <span className="text-[#38BDF8] text-xs">铸造到</span>
                  <span className="text-[#94A3B8] text-xs">{shortAddress}</span>
                </div>
              </div>

              <button
                onClick={handleMint}
                disabled={isMinting}
                className={`glow-btn-primary w-full py-4 ${isMinting ? "opacity-70" : ""}`}
              >
                {isMinting ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-[#0B1120] border-t-transparent rounded-full animate-spin" />
                    铸造中...
                  </span>
                ) : (
                  "铸造 NFT"
                )}
              </button>
            </div>
          </div>
        )}

        {/* NFT Grid */}
        <div className="pb-24">
        {nfts.length === 0 ? (
          <div className="text-center py-16">
            <ImagePlus className="w-16 h-16 text-[#475569] mx-auto mb-4 opacity-30" />
            <p className="text-[#475569] text-sm">暂无 NFT</p>
            <p className="text-[#475569] text-xs mt-1">点击右上角 + 铸造你的第一个 NFT</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {nfts.map((nft) => (
              <div key={nft.id} className="glass-card overflow-hidden group">
                <div className="aspect-square relative">
                  <img
                    src={nft.imageUrl}
                    alt={nft.name}
                    className="w-full h-full object-contain"
                  />
                  <button
                    onClick={() => removeNFT(nft.id)}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#EF4444]/80 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-white" />
                  </button>
                </div>
                <div className="p-3">
                  <h3 className="text-white text-sm font-medium truncate">{nft.name}</h3>
                  <p className="text-[#475569] text-xs truncate">{nft.description || "无描述"}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[#38BDF8] text-xs">#{nft.tokenId}</span>
                    <span className="text-[#475569] text-xs">
                      {new Date(nft.createdAt).toLocaleDateString("zh-CN")}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
