export default function ProductMeta({ amountIrr, availability = "instock" }) {
  const amount = Number(amountIrr);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const stock = availability === "outofstock" || availability === "oos" ? "oos" : "instock";
  return (
    <>
      <meta property="og:type" content="product" />
      <meta property="product:price:amount" content={String(amount)} />
      <meta property="product:price:currency" content="IRR" />
      <meta property="product:availability" content={stock} />
    </>
  );
}
