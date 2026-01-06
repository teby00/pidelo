import { BannerHome } from "@/components/banner-home";
import { ListSectionsHome } from "@/components/list-sections-home";
import { getBanners } from "./services";

export default async function Home() {
  const { data } = await getBanners();
  return (
    <div className="space-y-8">
      <BannerHome data={data} />
      <ListSectionsHome />
    </div>
  );
}
