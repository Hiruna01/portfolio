import { PondCanvas } from "@/components/koi/pond-canvas";
import { getPondSettings } from "@/lib/store";

/** The koi pond behind every public page, started with the settings saved at /admin/pond. */
export async function PondBackground() {
  return <PondCanvas defaults={await getPondSettings()} />;
}
