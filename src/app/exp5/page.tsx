import { HomePage } from "@/components/HomePage";
import { SmoothScroll } from "@/components/SmoothScroll";

export default function ExperimentFive() {
  return (
    <SmoothScroll>
      <HomePage backdrop liquid glass cardGlass grain={false} />
    </SmoothScroll>
  );
}
