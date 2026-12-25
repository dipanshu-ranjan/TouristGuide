import Link from "next/link";
import { Compass, ExternalLink, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-forest-950 text-cream-200 border-t border-gold-400/20 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <span className="h-9 w-9 rounded-xl bg-forest-800 border border-gold-400/30 flex items-center justify-center text-gold-300">
                <Compass className="h-5 w-5" />
              </span>
              <div>
                <p className="font-serif text-lg font-bold text-white">Tourist Guide India</p>
                <p className="text-[11px] tracking-widest uppercase text-gold-300">
                  Verified Travel Discovery
                </p>
              </div>
            </div>
            <p className="text-sm text-cream-300/80 leading-relaxed">
              An architecture-first India travel discovery platform grounded in official state
              tourism boards, Archaeological Survey of India records, OpenStreetMap, and
              Ministry of Tourism data.
            </p>
          </div>

          <div>
            <h3 className="font-serif text-base font-semibold text-gold-300 mb-3">
              Featured States & UTs
            </h3>
            <ul className="space-y-2 text-sm">
              {[
                { name: "Bihar Tourism", href: "/states/bihar" },
                { name: "Madhya Pradesh", href: "/states/madhya-pradesh" },
                { name: "Delhi (UT)", href: "/states/delhi" },
                { name: "Uttar Pradesh", href: "/states/uttar-pradesh" },
                { name: "Himachal Pradesh", href: "/states/himachal-pradesh" },
                { name: "Kerala", href: "/states/kerala" },
              ].map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className="hover:text-gold-300 transition-colors">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-base font-semibold text-gold-300 mb-3">
              Platform Modules
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/explore" className="hover:text-gold-300 transition-colors">
                  Explore India Interactive Map
                </Link>
              </li>
              <li>
                <Link href="/places" className="hover:text-gold-300 transition-colors">
                  Tourist Places & UNESCO Sites
                </Link>
              </li>
              <li>
                <Link href="/hotels" className="hover:text-gold-300 transition-colors">
                  Verified Hotels & Heritage Stays
                </Link>
              </li>
              <li>
                <Link href="/transport" className="hover:text-gold-300 transition-colors">
                  Rail, Metro, Air & Road Transport
                </Link>
              </li>
              <li>
                <Link href="/planner" className="hover:text-gold-300 transition-colors">
                  Smart AI Trip Planner & PDF Export
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-gold-300 transition-colors">
                  Data Governance & Attribution
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-base font-semibold text-gold-300 mb-3">
              Official Public Portals
            </h3>
            <ul className="space-y-2 text-sm">
              {[
                { name: "Ministry of Tourism / Incredible India", url: "https://tourism.gov.in/" },
                { name: "Archaeological Survey of India", url: "https://asi.nic.in/" },
                { name: "Indian Railways / IRCTC", url: "https://www.irctc.co.in/" },
                { name: "Delhi Metro Rail (DMRC)", url: "https://delhimetrorail.com/" },
                { name: "Open Government Data (data.gov.in)", url: "https://data.gov.in/" },
              ].map((ext) => (
                <li key={ext.url}>
                  <a
                    href={ext.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-gold-300 transition-colors"
                  >
                    {ext.name}
                    <ExternalLink className="h-3 w-3 opacity-70" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-gold-300/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cream-300/75">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-gold-400" />
            <span>
              Indicative fares & timings are clearly separated from live API feeds. Always verify
              seasonal passes and permits on official portals.
            </span>
          </div>
          <p>© {new Date().getFullYear()} Tourist Guide India Platform.</p>
        </div>
      </div>
    </footer>
  );
}
