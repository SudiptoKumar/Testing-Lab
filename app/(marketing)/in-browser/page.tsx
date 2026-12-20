import { labMetadata } from "../lab-shell";
import { Option } from "../option";

export const metadata = labMetadata(
  "/in-browser",
  "In-browser Android — Android Testing Lab",
  "Run Android in a desktop browser without an account. Check the download size, memory requirements and ARM64 APK support before launch.",
);

export default function InBrowserPage() {
  return (
    <Option
      title="In-browser Android"
      intro="Run Android in a tab without signing in. Your computer runs the emulator. Guest internet is off."
      warning={{
        title: "About 440 MB on first launch",
        text: "Keep 2–3 GB of RAM free. With less memory, the browser tab may crash.",
      }}
      action="Launch in-browser Android"
      destination="https://android-lab-runtime.pages.dev/"
      heading="Before you launch"
      steps={[
        {
          title: "Use a desktop browser",
          text: "Chrome or Edge works best. iPhone and iPad are not supported.",
        },
        {
          title: "Keep the new tab open",
          text: "Wait for Android to start. The first download and boot can take a while.",
        },
        {
          title: "Choose an ARM64 APK",
          text: "Select or drop the file in the runtime. Online features won’t work in the guest.",
        },
      ]}
    />
  );
}
