"use client";

import Image from "next/image";
import Link from "next/link";

const categories = [
  { name: "Mobiles", image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=200&h=200&fit=crop", slug: "electronics/mobiles" },
  { name: "Fashion", image: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=200&h=200&fit=crop", slug: "fashion" },
  { name: "Electronics", image: "https://images.unsplash.com/photo-1498049860654-af1a5c5668ba?w=200&h=200&fit=crop", slug: "electronics" },
  { name: "Home", image: "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=200&h=200&fit=crop", slug: "home-kitchen" },
  { name: "Appliances", image: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=200&h=200&fit=crop", slug: "home-kitchen/appliances" },
  { name: "Beauty", image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=200&h=200&fit=crop", slug: "beauty" },
  { name: "Toys", image: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=200&h=200&fit=crop", slug: "books-toys" },
  { name: "Furniture", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=200&h=200&fit=crop", slug: "home-kitchen/furniture" },
  { name: "Grocery", image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=200&h=200&fit=crop", slug: "grocery" },
  { name: "Sports", image: "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=200&h=200&fit=crop", slug: "sports" },
];

export default function CategoryGrid() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
      <div className="grid grid-cols-5 md:grid-cols-10 gap-3 md:gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.slug}
            href={`/category/${cat.slug}`}
            className="flex flex-col items-center gap-2 group"
          >
            <div className="relative w-14 h-14 md:w-16 md:h-16 rounded-full overflow-hidden border-2 border-gray-100 group-hover:border-fleet-blue transition-colors">
              <Image
                src={cat.image}
                alt={cat.name}
                fill
                className="object-cover group-hover:scale-110 transition-transform"
              />
            </div>
            <span className="text-xs md:text-sm text-center text-gray-700 font-medium group-hover:text-fleet-blue transition-colors line-clamp-1">
              {cat.name}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
