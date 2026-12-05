function Card({
  bg,
  imageSrc,
  imageAlt,
  imageWidth,
  imageHeight,
  title,
  text,
  buttonText,
  href,
  imgClass,
}) {
  return (
    <div
      className="flex items-center rounded-lg p-6 md:p-9"
      style={{ backgroundColor: bg }}
    >
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={imageAlt}
          width={imageWidth}
          height={imageHeight}
          loading="lazy"
          className={`h-28 w-auto shrink-0 md:h-[154px] ${imgClass || ""}`}
        />
      ) : null}
      <div className="ms-5 md:ms-[43px]">
        <div className="mb-6">
          <h3 className="mb-3.5 text-2xl font-bold text-ink">{title}</h3>
          <p className="leading-[21px] text-ink">{text}</p>
        </div>
        <a
          href={href}
          className="inline-flex min-h-[42px] w-fit items-center justify-center rounded-lg bg-darkbtn px-4 text-sm font-bold leading-[16.8px] text-white"
        >
          {buttonText}
        </a>
      </div>
    </div>
  );
}

export default function GuaranteeCards() {
  return (
    <section className="mb-16">
      <div className="mx-auto max-w-[1208px] px-4 md:px-6">
        <div className="flex flex-col gap-6 md:flex-row">
          <div className="w-full">
            <Card
              bg="var(--color-guarantee)"
              imageSrc="/home/trade-shield.svg"
              imageAlt="تضمین معامله"
              imageWidth={125}
              imageHeight={154}
              title="ضمانت بازگشت وجه"
              text="با اطمینان خرید کنید. اگر سفارش مطابق شرایط معامله تحویل داده نشود، شارژینو از حقوق شما محافظت می‌کند. امکان بازگشت وجه را فراهم می‌سازد."
              buttonText="جزئیات بیشتر"
              href="/terms-of-service"
            />
          </div>
          <div className="w-full">
            <Card
              bg="var(--color-support)"
              imageSrc="/home/chat-support.svg"
              imageAlt="پشتیبانی انسانی، همیشه در کنار شما"
              imageWidth={125}
              imageHeight={144}
              title="پشتیبانی شبانه‌روزی"
              text="در هر مرحله از خرید به راهنمایی نیاز داشتید، تیم پشتیبانی شارژینو آماده پاسخ‌گویی است. درخواست‌های شما را در تمام ساعات شبانه‌روز پیگیری می‌کند."
              buttonText="ارتباط با پشتیبانی"
              href="/contact-us"
              imgClass="md:h-36"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
