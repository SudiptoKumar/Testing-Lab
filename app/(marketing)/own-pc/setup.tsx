"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { GitHubMark } from "../github-mark";
import { CopyLine } from "../real-phone/setup";
import s from "../real-phone/setup.module.css";
import release from "./commands.json";

const systems = {
  linux: {
    name: "Linux", terminal: "Terminal", paste: "Ctrl + Shift + V", enter: "Enter",
    spec: "64-bit Linux · 8 GB RAM · 12 GiB free",
    open: "Open your apps menu and search for Terminal.",
    note: "You need a kernel with Android binder and binderfs. We check both before starting Docker.",
    prompt: "If Linux asks for your password to load binder or install packages, type it and press Enter. The characters stay hidden.",
  },
  macos: {
    name: "macOS", terminal: "Terminal", paste: "Command + V", enter: "Return",
    spec: "Apple silicon · 12 GiB RAM · 40 GiB free",
    open: "Press Command + Space, type Terminal and press Return.",
    note: "Lima sets up a private Ubuntu virtual machine. Intel Macs are unsupported. Allow several GB for the first download.",
    prompt: "Wait while Lima starts Linux and checks Docker. You can leave Terminal open while it works.",
  },
  windows: {
    name: "Windows", terminal: "PowerShell", paste: "Ctrl + V", enter: "Enter",
    spec: "Windows x64 · 12 GB RAM · 40 GiB free",
    open: "Open Start, type PowerShell and choose Open. Use a regular window.",
    note: "Windows has no native server. Setup installs a Linux VM using VirtualBox. Allow several GB and 15–30 minutes or more. You may need a restart.",
    prompt: "Approve only Oracle VirtualBox or the Windows OpenSSH feature. Networking may pause. After a restart, paste the same line again.",
  },
};
type System = keyof typeof systems;
const keys = Object.keys(systems) as System[];
const subscribe = () => () => {};
function detect(): System {
  if (/Win/.test(navigator.platform)) return "windows";
  if (/Mac/.test(navigator.platform)) return "macos";
  return "linux";
}
const management = {
  status: "Check whether the portal or virtual machine is running. Android readiness appears inside the portal.",
  stop: "End your sessions in the portal first. Stop keeps the installation. Paste the setup command to start it again.",
  uninstall: "End your sessions first. Type REMOVE when asked to erase the Lab data and its private VM, if any. Shared apps such as VirtualBox or Docker stay installed.",
};

export function OwnPcSetup({ proof }: { proof: boolean }) {
  const detected = useSyncExternalStore(subscribe, detect, () => "linux" as const);
  const [selected, select] = useState<System>();
  const platform = selected ?? detected;
  const info = systems[platform];
  const { commands, path, sha } = release[platform];
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = { ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(keys[next]);
    document.getElementById("os-" + keys[next])?.focus();
  }
  return <div className={s.layout}>
    <header className={s.intro}>
      <div className={s.candidate}>{proof && platform === "linux" ? "CachyOS proof recorded" : "Candidate · NOT VERIFIED"}</div>
      <h1>Own PC</h1>
      <p>Run Android 15 on your computer and test an APK in a private browser tab.</p>
      <div className={s.tabs} role="tablist" aria-label="Computer operating system">
        {keys.map((key, index) => <button key={key} role="tab" id={"os-" + key} type="button"
          aria-selected={key === platform} aria-controls="instructions" tabIndex={key === platform ? 0 : -1}
          onKeyDown={event => navigate(event, index)} onClick={() => select(key)}>{systems[key].name}</button>)}
      </div>
      <p className={s.hardware}>{info.spec}</p>
      <p className={s.mac}>{info.note}</p>
      <aside className={s.warning}>
        <strong>Use a dedicated computer</strong>
        <p>Docker has full control of the Linux host. Use trusted APKs, keep the password private and never share ports or enable public access.</p>
      </aside>
    </header>
    <section className={s.steps} id="instructions" role="tabpanel" aria-labelledby={"os-" + platform}>
      <div className={s.stepHead}><h2>Set up on {info.name}</h2></div>
      <ol>
        <li><h3>Copy one line</h3>
          <p>{proof ? "Run this on the computer you want to use." : "For private testing. The copy command requires the matching release on apptestlab.vercel.app."}</p>
          <CopyLine key={platform} platform={platform} line={commands.start} />
        </li>
        <li><h3>Paste it in {info.terminal}</h3>
          <p>{info.open} Paste with <b>{info.paste}</b>, then press <b>{info.enter}</b>.</p>
        </li>
        <li><h3>Wait for the checks</h3>
          <p>Follow the progress in {info.terminal}. Setup downloads and verifies the tools for you. {info.prompt}</p>
        </li>
        <li><h3>Sign in when the tab opens</h3>
          <p>Use the password printed in {info.terminal}. Create an Android 15 session and upload your APK. The local address is <b>127.0.0.1:18808</b>.</p>
        </li>
      </ol>
    </section>
    <div className={s.more} key={platform}>
      <div className={s.help}>
        <details><summary>Check the installer</summary>
          <p>Read the script before you run it. The command checks the file against this SHA-256. Stop if a check fails. Never turn off security checks.</p>
          <a href={path}>Read the {info.name} script</a><p><code>{sha}</code></p>
          <p>The portal uses password login. Automatic Chromium downloads are off. Google Play is unavailable. For a USB phone, use <Link prefetch={false} href="/real-phone">Real phone</Link>.</p>
        </details>
        <details><summary>Setup stopped or no tab?</summary>
          <p>Read the last message in {info.terminal}. Free space or check your connection, then paste the same command. It reuses completed steps.</p>
          <p>If binder is missing, the Linux kernel needs Android support. If the VM cannot start, check virtualization. Leave port 18808 free.</p>
          <p>Run Status below. If the password gate is up, open http://127.0.0.1:18808 on this computer. Rerun setup to see your password.</p>
          <p>Find the log in <code>{platform === "windows" ? "%LOCALAPPDATA%\\AndroidTestingLab-OwnPC\\progress.log" : "~/.android-testing-lab-own-pc/progress.log"}</code>.</p>
        </details>
        <details><summary>Status, stop or uninstall</summary>
          {(Object.keys(management) as (keyof typeof management)[]).map(action => <div className={s.manage} key={action}>
            <p>{management[action]}</p>
            <CopyLine action={action} platform={platform} line={commands[action]} />
          </div>)}
        </details>
      </div>
      <div className={s.credit}><a href="https://github.com/holtdroid/holtdroid/tree/v1.0.0" rel="noreferrer"><GitHubMark />Source</a>
        <span>Powered by Holtdroid (Apache-2.0)</span>
      </div>
    </div>
  </div>;
}
