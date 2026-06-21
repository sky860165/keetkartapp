"use client";

import Link from "next/link";

// V3 Trust Bar + Footer
export default function Footer() {
  return (
    <footer style={{ background: "#0f0f1a", color: "#fff", marginTop: "16px" }}>
      {/* Trust bar */}
      <div className="max-w-[1380px] mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 border border-white/[0.07] rounded-[20px] overflow-hidden my-6 shadow-[0_1px_4px_rgba(0,0,0,0.06)]" style={{ background: "rgba(255,255,255,0.03)" }}>
          {[
            { icon: <svg className="w-[22px] h-[22px] stroke-[#ff2d78]" fill="none" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>, title: "Free Delivery", sub: "On all orders ₹499+" },
            { icon: <svg className="w-[22px] h-[22px] stroke-[#ff2d78]" fill="none" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.51"/></svg>, title: "Easy Returns", sub: "7-day hassle-free returns" },
            { icon: <svg className="w-[22px] h-[22px] stroke-[#ff2d78]" fill="none" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>, title: "100% Secure", sub: "Safe & encrypted payments" },
            { icon: <svg className="w-[22px] h-[22px] stroke-[#ff2d78]" fill="none" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>, title: "All Payments", sub: "UPI · Cards · COD · EMI" },
          ].map((cell, i) => (
            <div key={i} className="flex items-center gap-3.5 px-6 py-5 border-r border-white/[0.07] last:border-r-0">
              <div className="w-[46px] h-[46px] rounded-[12px] bg-[#fff0f5]/10 flex items-center justify-center shrink-0">
                {cell.icon}
              </div>
              <div>
                <div className="text-[13.5px] font-bold text-white">{cell.title}</div>
                <div className="text-[11px] text-[#6b7280] mt-0.5">{cell.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main footer */}
      <div className="border-t border-white/[0.07]">
        <div className="max-w-[1380px] mx-auto px-6 pt-11 pb-9 grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="text-[22px] font-black mb-2.5">
              Keet<em className="not-italic text-[#ff2d78]">kart</em>
            </div>
            <p className="text-[13px] text-[#6b7280] leading-relaxed mb-4">
              India's most loved shopping destination. Quality products, unbeatable prices, lightning-fast delivery.
            </p>
            <div className="flex gap-2">
              {[
                <svg key="fb" className="w-[15px] h-[15px] stroke-white" fill="none" strokeWidth="2" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>,
                <svg key="ig" className="w-[15px] h-[15px] stroke-white" fill="none" strokeWidth="2" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>,
                <svg key="yt" className="w-[15px] h-[15px] stroke-white" fill="none" strokeWidth="2" viewBox="0 0 24 24"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58A2.78 2.78 0 0 0 3.41 19.54C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"/><polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02"/></svg>,
                <svg key="tw" className="w-[15px] h-[15px] stroke-white" fill="none" strokeWidth="2" viewBox="0 0 24 24"><path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/></svg>,
              ].map((icon, i) => (
                <a key={i} href="#" className="w-[34px] h-[34px] bg-white/7 border border-white/10 rounded-[8px] flex items-center justify-center hover:bg-[#ff2d78] transition-colors">
                  {icon}
                </a>
              ))}
            </div>
          </div>

          {/* Links columns */}
          {[
            { heading: "Company", links: [["About Us", "/about"], ["Careers", "/careers"], ["Press", "/press"], ["Blog", "/blog"], ["Sitemap", "/sitemap"]] },
            { heading: "Help", links: [["Help Center", "/help"], ["Track Order", "/order-tracking"], ["Returns", "/returns"], ["Shipping", "/shipping"], ["FAQ", "/faq"]] },
            { heading: "Policy", links: [["Privacy Policy", "/privacy"], ["Terms of Use", "/terms"], ["Security", "/security"], ["Cookie Policy", "/cookies"]] },
            { heading: "Contact", links: [["keetkart0@gmail.com", "#"], ["1800-123-4567", "#"], ["Live Chat", "#"], ["Bangalore, India", "#"]] },
          ].map((col) => (
            <div key={col.heading}>
              <h4 className="text-[11px] font-bold text-[#ff2d78] uppercase tracking-[1.2px] mb-4">{col.heading}</h4>
              <ul className="space-y-[9px]">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="text-[13px] text-[#6b7280] hover:text-white transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/[0.07] max-w-[1380px] mx-auto px-6 py-4 flex items-center justify-between flex-wrap gap-3">
          <span className="text-[12px] text-[#374151]">© 2026 Keetkart. All rights reserved.</span>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-[#374151]">Payments:</span>
            {["Visa", "Mastercard", "RuPay", "UPI", "Paytm", "COD"].map((p) => (
              <span key={p} className="text-[11px] bg-white/6 border border-white/10 px-2.5 py-1 rounded-[8px] text-[#6b7280]">{p}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
