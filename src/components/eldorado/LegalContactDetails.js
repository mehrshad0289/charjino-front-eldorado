import { LEGAL_CONTACT } from "@/lib/legal-contact";

const ROWS = [
  { label: "آدرس", value: LEGAL_CONTACT.address },
  { label: "تلفن", value: LEGAL_CONTACT.phone, href: LEGAL_CONTACT.phoneHref, dir: "ltr" },
  { label: "پست الکترونیکی", value: LEGAL_CONTACT.email, href: `mailto:${LEGAL_CONTACT.email}`, dir: "ltr" },
  { label: "ساعت پاسخگویی", value: LEGAL_CONTACT.hours, dir: "ltr" },
];

export default function LegalContactDetails({ compact = false }) {
  if (compact) {
    return (
      <address className="not-italic text-sm leading-6 text-footlink">
        <p>{LEGAL_CONTACT.address}</p>
        <p>
          تلفن:{" "}
          <a href={LEGAL_CONTACT.phoneHref} className="hover:text-white" dir="ltr">
            {LEGAL_CONTACT.phone}
          </a>
        </p>
        <p>
          پست الکترونیکی:{" "}
          <a href={`mailto:${LEGAL_CONTACT.email}`} className="hover:text-white" dir="ltr">
            {LEGAL_CONTACT.email}
          </a>
        </p>
        <p>
          ساعت پاسخگویی: <span dir="ltr">{LEGAL_CONTACT.hours}</span>
        </p>
      </address>
    );
  }

  return (
    <section className="mt-5 w-full" aria-labelledby="legal-contact-heading">
      <div className="rounded-xl border-[0.8px] border-cardborder bg-card p-6 shadow-[0_2px_4px_rgba(9,9,11,0.05),0_12px_8px_rgba(9,9,11,0.02)]">
        <h2 id="legal-contact-heading" className="mb-5 text-[20px] font-bold leading-[30px]">
          اطلاعات تماس
        </h2>
        <dl className="flex flex-col gap-4 text-sm leading-[21px]">
          {ROWS.map((row) => (
            <div key={row.label}>
              <dt className="font-bold text-ink">{row.label}</dt>
              <dd className="mt-1 text-graytext">
                {row.href ? (
                  <a href={row.href} className="text-linkblue" dir={row.dir || "auto"}>
                    {row.value}
                  </a>
                ) : (
                  <span dir={row.dir || "auto"}>{row.value}</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
