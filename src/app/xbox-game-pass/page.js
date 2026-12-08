import XboxGamePassShopPage, { generateXboxGamePassMetadata } from "../../components/eldorado/XboxGamePassShopPage";

export const instant = false;

export async function generateMetadata(props) {
  return generateXboxGamePassMetadata(props);
}

export default function Page(props) {
  return XboxGamePassShopPage(props);
}
