import { useLocation, useNavigate } from "react-router-dom";
import { Wallet, ArrowLeftRight, Image, Settings, Bot } from "lucide-react";

interface NavItem {
  path: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  img?: string;
}

const NAV_ITEMS: NavItem[] = [
  { path: "/dashboard", label: "首页", icon: Wallet },
  { path: "/swap", label: "兑换", icon: ArrowLeftRight },
  { path: "/ai", label: "AI", icon: Bot },
  { path: "/giftcard", label: "礼品卡", img: "/bitrefill-logo.png" },
  { path: "/nft", label: "NFT", icon: Image },
  { path: "/settings", label: "设置", icon: Settings },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#0B1120]/80 backdrop-blur-md border-t border-[#1E293B]" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
      <div className="max-w-lg mx-auto w-full flex items-center justify-around py-1.5">
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + "/");
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all ${
                isActive
                  ? "text-[#38BDF8]"
                  : "text-[#475569] hover:text-[#94A3B8]"
              }`}
            >
              {item.img ? (
                <img
                  src={item.img}
                  alt={item.label}
                  className={`w-5 h-5 rounded-full object-contain ${isActive ? "ring-2 ring-[#38BDF8] ring-offset-1 ring-offset-[#0B1120]" : ""}`}
                />
              ) : item.icon ? (
                <item.icon className="w-5 h-5" />
              ) : null}
              <span className="text-[9px] sm:text-[10px] font-medium">{item.label}</span>
              {isActive && (
                <span className="w-1 h-1 rounded-full bg-[#38BDF8] mt-0.5" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
