import PlayStationPlusShopPage, { generatePlayStationPlusMetadata } from "../../components/eldorado/PlayStationPlusShopPage";

export const instant = false;

export async function generateMetadata(props) {
  return generatePlayStationPlusMetadata(props);
}

export default function Page(props) {
  return PlayStationPlusShopPage(props);
}
