import Navbar from "../components/Navbar";

export default function MarketplacePage() {
  const listings = [
    {
      id: 1,
      title: "MacBook Pro 14”",
      price: "₹95,000",
      location: "Trichy",
      image: "https://via.placeholder.com/400x300",
    },
    {
      id: 2,
      title: "Office Chair",
      price: "₹4,500",
      location: "Chennai",
      image: "https://via.placeholder.com/400x300",
    },
    {
      id: 3,
      title: "iPhone 13",
      price: "₹42,000",
      location: "Bangalore",
      image: "https://via.placeholder.com/400x300",
    },
  ];

  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <Navbar />

      <div className="max-w-6xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-6">Marketplace</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {listings.map((item) => (
            <div
              key={item.id}
              className="bg-neutral-900 rounded-xl overflow-hidden hover:scale-[1.02] transition"
            >
              <img
                src={item.image}
                alt={item.title}
                className="h-48 w-full object-cover"
              />

              <div className="p-4 space-y-1">
                <div className="font-semibold">{item.title}</div>
                <div className="text-blue-500 font-bold">{item.price}</div>
                <div className="text-sm text-neutral-400">{item.location}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
