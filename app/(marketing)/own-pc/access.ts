// A release owner sets this to the SHA-256 of the reviewed proof record, then rebuilds.
export function proofRecorded() {
  return /^[0-9a-f]{64}$/.test(process.env.LAB_OWN_PC_CACHYOS_PROOF_SHA256 ?? "");
}
