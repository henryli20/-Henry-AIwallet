import { useState, useCallback } from "react";

export interface NFTItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  owner: string;
  createdAt: number;
  tokenId: string;
}

const NFTS_KEY = "hw_nfts";

function loadNFTs(): NFTItem[] {
  try {
    const raw = localStorage.getItem(NFTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveNFTs(nfts: NFTItem[]) {
  localStorage.setItem(NFTS_KEY, JSON.stringify(nfts));
}

export function useNFTs() {
  const [nfts, setNfts] = useState<NFTItem[]>(loadNFTs);

  const addNFT = useCallback(
    (name: string, description: string, imageUrl: string, owner: string) => {
      const newNft: NFTItem = {
        id: "nft_" + Date.now().toString(36),
        name,
        description,
        imageUrl,
        owner,
        createdAt: Date.now(),
        tokenId: Math.floor(Math.random() * 1000000).toString(),
      };
      setNfts((prev) => {
        const updated = [newNft, ...prev];
        saveNFTs(updated);
        return updated;
      });
      return newNft;
    },
    []
  );

  const removeNFT = useCallback((id: string) => {
    setNfts((prev) => {
      const updated = prev.filter((n) => n.id !== id);
      saveNFTs(updated);
      return updated;
    });
  }, []);

  return { nfts, addNFT, removeNFT };
}
