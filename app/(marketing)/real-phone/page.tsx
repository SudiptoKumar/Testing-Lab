import { labMetadata } from "../lab-shell";
import { Option } from "../option";

export const metadata = labMetadata(
  "/real-phone",
  "Real phone mirroring — Android Testing Lab",
  "Use Paneless on Windows or Linux to mirror your Android phone locally. Connect with USB or wireless debugging on a trusted computer.",
);

export default function RealPhonePage() {
  return (
    <Option
      title="Real phone"
      intro="Paneless mirrors a real Android phone on Windows or Linux. It runs locally on your computer."
      warning={{
        title: "Debugging gives full control",
        text: "Pair only with a trusted computer. Turn off debugging and revoke access when you finish.",
      }}
      action="Download Paneless"
      destination="https://github.com/Stiviemain/paneless/releases"
      repository="https://github.com/Stiviemain/paneless"
      heading="Connect your phone"
      steps={[
        {
          title: "Set up Paneless",
          text: "Install the release for your computer and enable Developer options on your phone.",
        },
        {
          title: "Connect by USB or Wi-Fi",
          text: "For USB, enable USB debugging, plug in a data cable and approve the phone prompt.",
          alternative:
            "For Wi-Fi, use the same trusted network. Enable Wireless debugging. In Paneless, choose Add device, then Pair with a code.",
        },
        {
          title: "Start mirroring",
          text: "Select your phone in Paneless to mirror its screen.",
        },
      ]}
    />
  );
}
