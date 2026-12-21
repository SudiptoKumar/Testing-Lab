import { notFound } from "next/navigation";
import { LabShell, labMetadata } from "../lab-shell";
import { proofRecorded } from "./access";
import { OwnPcSetup } from "./setup";

export const metadata = {
  ...labMetadata("/own-pc", "Own PC — Android Testing Lab", "Set up a private Android 15 session on your own computer."),
  robots: { index: false, follow: false },
};

export default function OwnPcPage() {
  const proof = proofRecorded();
  if (!proof && process.env.LAB_OWN_PC_PREVIEW !== "1") notFound();
  return <LabShell guide textHeader><OwnPcSetup proof={proof} /></LabShell>;
}
