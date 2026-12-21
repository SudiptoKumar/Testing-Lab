import { labMetadata, LabShell } from "../lab-shell";
import { RealPhoneSetup } from "./setup";

export const metadata = labMetadata(
  "/real-phone",
  "Mirror your Android phone — Android Testing Lab",
  "Set up local Android mirroring with one command on Windows, macOS or Linux. Connect over USB or private Wi-Fi.",
);

export default function RealPhonePage() {
  return (
    <LabShell guide textHeader>
      <RealPhoneSetup />
    </LabShell>
  );
}
