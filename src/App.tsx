import { useState, useEffect, useRef } from "react";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { initTcx } from "@/lib/tcx";
import { useWallet } from "@/hooks/useWallet";
import { Welcome } from "@/pages/Welcome";
import { CreateWallet } from "@/pages/CreateWallet";
import { ImportWallet } from "@/pages/ImportWallet";
import { SetPassword } from "@/pages/SetPassword";
import { Dashboard } from "@/pages/Dashboard";
import { Transfer } from "@/pages/Transfer";
import { LockScreen } from "@/pages/LockScreen";
import { Swap } from "@/pages/Swap";
import { NFTPage } from "@/pages/NFT";
import { SettingsPage } from "@/pages/SettingsPage";
import { WhitelistPage } from "@/pages/Whitelist";
import { AIWallet } from "@/pages/AIWallet";
import { GiftCardProducts } from "@/pages/GiftCardProducts";
import { GiftCardBuy } from "@/pages/GiftCardBuy";
import { GiftCardPay } from "@/pages/GiftCardPay";
import { GiftCardRedeem } from "@/pages/GiftCardRedeem";
import { AnniversaryBanner } from "@/components/AnniversaryBanner";
import { Fireworks } from "@/components/Fireworks";
import { BirthdayCakes } from "@/components/BirthdayCakes";
import { Toaster } from "@/components/ui/sonner";

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const wallet = useWallet();
  const [tcxReady, setTcxReady] = useState(false);
  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    initTcx()
      .then(() => { setTcxReady(true); })
      .catch(() => { setTcxReady(true); });
  }, []);

  // Single unified redirect effect
  useEffect(() => {
    if (!tcxReady) return;
    const path = location.pathname;

    // Always allow setup flow
    if (["/create", "/import", "/password"].includes(path)) return;

    if (wallet.isLoggedOut && path !== "/") {
      // Prevent double navigation causing flash
      if (!hasNavigatedRef.current) {
        hasNavigatedRef.current = true;
        navigate("/", { replace: true });
      }
      return;
    }

    // Reset the gate when user is back at / after logout
    if (path === "/") {
      hasNavigatedRef.current = false;
    }

    if (wallet.isLocked && wallet.isInitialized) {
      if (path !== "/lock") navigate("/lock", { replace: true });
      return;
    }

    if (wallet.isInitialized && !wallet.isLocked && !wallet.isLoggedOut) {
      if (path === "/" || path === "/lock") {
        navigate("/dashboard", { replace: true });
      }
    }
  }, [tcxReady, wallet.isLocked, wallet.isLoggedOut, wallet.isInitialized, location.pathname, navigate]);

  if (!tcxReady) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-[#38BDF8] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const isWelcome = location.pathname === "/";
  const isLock = location.pathname === "/lock";
  // Pages that need extra bottom padding for the fixed AnniversaryBanner
  const showBanner = !isLock;

  return (
    <div className="min-h-screen bg-[#0B1120] relative">
      {/* Celebration effects: only when NOT on welcome page (prevent exit flash) */}
      {!isWelcome && <Fireworks />}
      {!isWelcome && <BirthdayCakes />}

      {/* Main content area with bottom safe padding for fixed Banner */}
      <div className={showBanner ? "pb-52 sm:pb-44" : ""}>
        <Routes>
          <Route path="/" element={<Welcome
            onCreate={() => navigate("/create")}
            onImport={() => navigate("/import")}
            wallet={wallet}
          />} />
          <Route path="/create" element={<CreateWallet onComplete={(m) => navigate("/password", { state: { mnemonic: m, mode: "create" } })} />} />
          <Route path="/import" element={<ImportWallet onComplete={(m) => navigate("/password", { state: { mnemonic: m, mode: "import" } })} />} />
          <Route path="/password" element={<SetPassword wallet={wallet} onComplete={() => navigate("/dashboard")} refreshTokenBalances={(addr) => wallet.refreshTokenBalances(addr)} />} />
          <Route path="/dashboard" element={<Dashboard wallet={wallet} />} />
          <Route path="/transfer" element={<Transfer wallet={wallet} />} />
          <Route path="/lock" element={<LockScreen wallet={wallet} />} />
          <Route path="/swap" element={<Swap wallet={wallet} />} />
          <Route path="/nft" element={<NFTPage wallet={wallet} />} />
          <Route path="/settings" element={<SettingsPage wallet={wallet} />} />
          <Route path="/whitelist" element={<WhitelistPage />} />
          <Route path="/ai" element={<AIWallet wallet={wallet} />} />
          <Route path="/giftcard" element={<GiftCardProducts />} />
          <Route path="/giftcard/buy/:productId" element={<GiftCardBuy wallet={wallet} />} />
          <Route path="/giftcard/pay/:orderId" element={<GiftCardPay />} />
          <Route path="/giftcard/redeem/:orderId" element={<GiftCardRedeem />} />
        </Routes>
      </div>

      {/* AnniversaryBanner: fixed at bottom, hidden on lock screen */}
      {showBanner && <AnniversaryBanner />}

      <Toaster position="top-right" toastOptions={{ style: { background: "#151E32", color: "#94A3B8", border: "1px solid #2A3650" } }} />
    </div>
  );
}

export default App;
