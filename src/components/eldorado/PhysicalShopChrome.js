import Link from "next/link";
import Logo from "./Logo";
import Footer from "./Footer";

export default function PhysicalShopChrome({ children, showFooter = true }) {
  return (
    <div className="flex min-h-screen flex-col bg-page text-ink">
      <header className="flex min-h-[72px] items-center bg-white px-4 shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px]">
        <Link href="/" prefetch aria-label="شارژینو" className="flex items-center">
          <Logo color="#0A0A0A" />
        </Link>
      </header>
      {children}
      {showFooter ? <Footer /> : null}
    </div>
  );
}
