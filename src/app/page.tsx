import { HomePage } from "@/components/HomePage";
import { SmoothScroll } from "@/components/SmoothScroll";

export default function Home() {
  return (
    <SmoothScroll>
      <HomePage
        liquid
        glass
        cardGlass
        grain={false}
        liquidLook="sample"
        colorCards
        fitViewport
      />
    </SmoothScroll>
  );
}
