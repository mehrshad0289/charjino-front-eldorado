import Link from "next/link";
import CategoryNav from "./CategoryNav";
import ChatBubble from "./ChatBubble";
import Footer from "./Footer";
import { LEGAL_CONTACT } from "@/lib/legal-contact";

/* قوانین و مقررات /terms-of-service — همان ستون الدورادو:
   max-w-[682px], mt/mb 40px, 36px font-black title, 14/21 body, numbered h6. */

const P = "mb-[16px] text-[14px] leading-[21px]";
const UL = "ms-[30px] mb-[20px]";
const LI = "text-[14px] leading-[21px]";
const LINK = "text-linkblue";
const UPDATED_ISO = "2026-12-03";

function updatedFa() {
  return new Intl.DateTimeFormat("fa-IR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${UPDATED_ISO}T00:00:00`));
}

export default function TermsOfServiceDoc() {
  const updated = updatedFa();
  return (
    <div className="min-h-screen bg-page text-ink">
      <CategoryNav />
      <main className="isolate">
        <div className="relative mx-auto w-fit max-w-full px-6">
          <div className="mx-auto mt-10 mb-10 max-w-[682px] [&_h6]:mt-5 [&_h6]:mb-3 [&_h6]:text-[16px] [&_h6]:font-bold">
            <h1 className="mb-[25px] text-[36px] font-black leading-[40px]">قوانین و مقررات</h1>
            <p className={P}>
              <b className="font-bold">آخرین به‌روزرسانی: {updated}</b>
            </p>
            <p className={P}>خرید از فروشگاه اینترنتی شارژینو به معنی قبول این قوانین است.</p>

            <h6>۱. کالاها</h6>
            <p className={P}>در شارژینو می‌توانید شارژ بازی، گیفت‌کارت و کلید بازی بخرید.</p>
            <p className={P}>
              فروشندگان اکانت، ارز، آیتم و بوست محصول خود را در شارژینو ثبت می‌کنند. این محصولات پس از بررسی و تأیید شارژینو روی سایت به فروش می‌رسد.
            </p>

            <h6>۲. ثبت سفارش</h6>
            <p className={P}>کالا را انتخاب کنید و مراحل خرید را داخل سایت کامل کنید. قبل از پرداخت، مشخصات و مبلغ را چک کنید.</p>

            <h6>۳. پرداخت</h6>
            <p className={P}>قیمت‌ها به تومان است. پرداخت فقط از درگاه داخل سایت انجام می‌شود.</p>

            <h6>۴. تحویل</h6>
            <p className={P}>بعد از تأیید پرداخت، سفارش به‌صورت دیجیتال طبق صفحهٔ همان کالا تحویل داده می‌شود.</p>

            <h6>۵. بازگشت کالا</h6>
            <p className={P}>
              طبق ماده ۳۷ قانون تجارت الکترونیکی، در خرید اینترنتی تا ۷ روز کاری حق انصراف دارید، مگر کالا دیجیتال باشد و تحویل یا استفاده شده باشد (ماده ۳۸). اگر پول رفته و کالا نرسیده، از{" "}
              <Link href="/contact-us" className={LINK}>
                تماس با ما
              </Link>{" "}
              اطلاع دهید.
            </p>

            <h6>۶. اطلاعات فروشگاه</h6>
            <p className={P}>طبق ماده ۳۳ قانون تجارت الکترونیکی، مشخصات فروشگاه شارژینو این است:</p>
            <ul className={UL}>
              <li>
                <p className={LI}>نام: شارژینو</p>
              </li>
              <li>
                <p className={LI}>
                  وب‌سایت: <span dir="ltr">charjino.ir</span>
                </p>
              </li>
              <li>
                <p className={LI}>آدرس: {LEGAL_CONTACT.address}</p>
              </li>
              <li>
                <p className={LI}>
                  تلفن:{" "}
                  <a href={LEGAL_CONTACT.phoneHref} className={LINK} dir="ltr">
                    {LEGAL_CONTACT.phone}
                  </a>
                </p>
              </li>
              <li>
                <p className={LI}>
                  ایمیل:{" "}
                  <a href={`mailto:${LEGAL_CONTACT.email}`} className={LINK} dir="ltr">
                    {LEGAL_CONTACT.email}
                  </a>
                </p>
              </li>
              <li>
                <p className={LI}>
                  ساعت پاسخگویی: <span dir="ltr">{LEGAL_CONTACT.hours}</span>
                </p>
              </li>
            </ul>

            <h6>۷. پشتیبانی</h6>
            <p className={P}>
              سؤال یا مشکل را از صفحهٔ{" "}
              <Link href="/contact-us" className={LINK}>
                تماس با ما
              </Link>{" "}
              بفرستید. نگهداری اطلاعات در{" "}
              <Link href="/privacy-policy" className={LINK}>
                حریم خصوصی
              </Link>{" "}
              آمده است.
            </p>
          </div>
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </div>
  );
}
