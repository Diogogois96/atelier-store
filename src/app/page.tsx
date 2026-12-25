import { AtelierStory, EditorialBanner } from "@/components/home/editorial";
import { FeaturedCollections } from "@/components/home/featured-collections";
import { Hero } from "@/components/home/hero";
import { NewArrivals } from "@/components/home/new-arrivals";
import { Newsletter, Services } from "@/components/home/services-and-newsletter";

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturedCollections />
      <NewArrivals />
      <EditorialBanner />
      <AtelierStory />
      <Services />
      <Newsletter />
    </>
  );
}
