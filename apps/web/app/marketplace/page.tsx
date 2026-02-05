"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";
import AuthGuard from "../components/AuthGuard";
import { useVisibility } from "../components/VisibilityContext";

type MarketItem = {
  id: number;
  name: string;
  description: string | null;
  price: string;
  image_url: string | null;
  images: string[];
  created_at: string;
  seller_id: number;
  seller_name: string;
};

const SORT_OPTIONS = [
  { value: "recent", label: "Most recent" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name_asc", label: "Name: A-Z" },
];

export default function MarketplacePage() {
  const router = useRouter();
  const [items, setItems] = useState<MarketItem[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [time, setTime] = useState("all");
  const [advanced, setAdvanced] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [loading, setLoading] = useState(false);
  const { showIds, showTimestamps } = useVisibility();

  const fallbackImage =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'>" +
        "<rect width='100%' height='100%' fill='#1f2937'/>" +
        "<text x='50%' y='50%' fill='#e5e7eb' font-size='20' text-anchor='middle' dominant-baseline='middle'>Item</text>" +
        "</svg>"
    );

  function formatDate(value?: string) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString();
  }

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const timer = setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams({
        search: query,
        sort,
        time,
      });
      if (advanced && start) params.set("start", start);
      if (advanced && end) params.set("end", end);

      const res = await fetch(
        `http://localhost:4000/market/items?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      }
      setLoading(false);
    }, 200);

    return () => clearTimeout(timer);
  }, [query, sort, time, advanced, start, end]);

  const hasItems = useMemo(() => items.length > 0, [items]);

  return (
    <AuthGuard>
      <main className="min-h-screen bg-neutral-950 text-white">
        <Navbar />

        <div className="max-w-6xl mx-auto p-4 space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold">Marketplace</h1>
              <p className="text-sm text-neutral-400">
                Browse items from people nearby and message sellers
                instantly.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                className="bg-blue-600 px-4 py-2 rounded-lg text-sm font-semibold"
                onClick={() => router.push("/marketplace/new")}
              >
                Sell
              </button>
              <button
                className="bg-neutral-800 px-4 py-2 rounded-lg text-sm font-semibold"
                onClick={() => router.push("/marketplace/my")}
              >
                My Items
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or description..."
              className="flex-1 bg-neutral-900 rounded-lg px-4 py-2 text-sm outline-none"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
            >
              <option value="all">All time</option>
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
            <button
              className="bg-neutral-800 px-3 py-2 rounded-lg text-sm"
              onClick={() => setAdvanced((v) => !v)}
            >
              {advanced ? "Hide" : "Advanced"} dates
            </button>
          </div>
          {advanced && (
            <div className="flex flex-wrap gap-2">
              <input
                type="datetime-local"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
              />
              <input
                type="datetime-local"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
              />
            </div>
          )}

          {loading && (
            <div className="text-sm text-neutral-400">
              Loading items...
            </div>
          )}

          {!loading && !hasItems && (
            <div className="text-sm text-neutral-400">
              No items found. Try a different search or add a new
              listing.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {items.map((item) => {
              const primaryImage =
                item.images && item.images.length > 0
                  ? item.images[0]
                  : item.image_url;
              return (
                <div
                  key={item.id}
                  className="bg-neutral-900 rounded-xl overflow-hidden border border-neutral-800"
                >
                  <div className="h-44 bg-neutral-800">
                    <img
                      src={
                        primaryImage || fallbackImage
                      }
                      alt={item.name}
                      className="h-44 w-full object-cover"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (
                          img.dataset.retry !== "true" &&
                          img.src.startsWith("http://")
                        ) {
                          img.dataset.retry = "true";
                          img.src = img.src.replace(
                            "http://",
                            "https://"
                          );
                          return;
                        }
                        img.src = fallbackImage;
                      }}
                    />
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold">{item.name}</div>
                        {showIds && (
                          <div className="text-xs text-neutral-500">
                            Item ID: {item.id}
                          </div>
                        )}
                        <div className="text-sm text-neutral-400">
                          Seller: {item.seller_name}
                        </div>
                        {showTimestamps && (
                          <div className="text-xs text-neutral-500">
                            Posted: {formatDate(item.created_at)}
                          </div>
                        )}
                      </div>
                      <div className="text-blue-400 font-semibold">
                        ₹{Number(item.price).toFixed(2)}
                      </div>
                    </div>

                    {item.description && (
                      <div className="text-sm text-neutral-300 line-clamp-3">
                        {item.description}
                      </div>
                    )}

                    <button
                      className="w-full bg-blue-600 rounded-lg py-2 text-sm font-semibold"
                      onClick={() => {
                        const message = `I want to buy ${item.name} from you.`;
                        router.push(
                          `/chat?user=${item.seller_id}&message=${encodeURIComponent(
                            message
                          )}`
                        );
                      }}
                    >
                      Message Seller
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}
