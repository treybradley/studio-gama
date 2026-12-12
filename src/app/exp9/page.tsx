import { HomePage } from "@/components/HomePage";
import { SmoothScroll } from "@/components/SmoothScroll";

export default function ExperimentNine() {
  return (
    <SmoothScroll>
      <HomePage backdrop liquid glass cardGlass grain={false} invert />
    </SmoothScroll>
  );
}
