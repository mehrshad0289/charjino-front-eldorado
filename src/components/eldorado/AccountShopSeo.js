import ShopHubSeo from "./ShopHubSeo";

export default function AccountShopSeo({ gameName, countLabel, title, intro }) {
  return <ShopHubSeo kind="accounts" gameName={gameName} countLabel={countLabel} title={title} intro={intro} />;
}
