import { HomePage } from "@/components/HomePage";
import { SmoothScroll } from "@/components/SmoothScroll";

export default function ExperimentThree() {
  return (
    <SmoothScroll>
      <HomePage backdrop glass cardGlass grain={false} />
    </SmoothScroll>
  );
}
