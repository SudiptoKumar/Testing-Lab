"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { GitHubMark } from "../github-mark";
import release from "./commands.json";
import s from "./setup.module.css";

const platforms = {
  windows: {
    name: "Windows", terminal: "PowerShell", paste: "Ctrl + V", copy: "Ctrl + C",
    hardware: "Windows 10 or 11 · x64",
    open: <>Open <b>Start</b>, type <b>PowerShell</b> and choose <b>Open</b>. Use a regular window.</>,
  },
  macos: {
    name: "macOS", terminal: "Terminal", paste: "Command + V", copy: "Command + C",
    hardware: "Mac · Apple silicon or Intel",
    open: <>Press <b>Command + Space</b>, type <b>Terminal</b> and press <b>Return</b>.</>,
  },
  linux: {
    name: "Linux", terminal: "Terminal", paste: "Ctrl + Shift + V", copy: "Ctrl + C",
    hardware: "Linux desktop · x86-64",
    open: <>Open the apps menu, search for <b>Terminal</b> and open it. On many desktops, <b>Ctrl + Alt + T</b> also works.</>,
  },
};
type Platform = keyof typeof platforms;
const tabs = Object.keys(platforms) as Platform[];
const subscribe = () => () => {};
function detect(): Platform {
  if (/Android|iPhone|iPad/i.test(navigator.userAgent)) return "windows";
  if (/Mac/.test(navigator.platform)) return "macos";
  if (/Linux/.test(navigator.platform)) return "linux";
  return "windows";
}

export function CopyLine({ line, platform, remove = false, action }: { line: string; platform: Platform; remove?: boolean; action?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const box = useRef<HTMLDetailsElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const label = action ? "Copy " + action + " command" : remove ? "Copy uninstall command" : "Copy command";
  async function copy() {
    try {
      await navigator.clipboard.writeText(line);
      setStatus("copied");
    } catch {
      if (box.current) box.current.open = true;
      text.current?.focus();
      text.current?.select();
      setStatus("manual");
    }
  }
  return <div className={s.command}>
    <div className={s.copyRow}>
      <button type="button" onClick={() => void copy()} className={remove || action ? s.secondary : s.primary}>
        {status === "copied" ? "Copied" : label}
      </button>
      <button type="button" className={s.inspect} onClick={() => {
        if (box.current) { box.current.open = true; text.current?.focus(); text.current?.select(); }
      }}>View command</button>
    </div>
    <span className={s.feedback} role="status">
      {status === "copied" && "One line copied. Paste it in " + platforms[platform].terminal + " on your computer."}
      {status === "manual" && "Clipboard blocked. Copy the selected line with " + platforms[platform].copy + " or long-press and choose Copy."}
    </span>
    <details className={s.preview} ref={box}>
      <summary>Hide command</summary>
      <textarea aria-label={action ? action + " command" : remove ? "Uninstall command" : "Setup command"} ref={text} rows={6}
        readOnly value={line} spellCheck={false} onFocus={event => event.currentTarget.select()} />
    </details>
  </div>;
}

function Help({ platform }: { platform: Platform }) {
  return <div className={s.help}>
    <details>
      <summary>What gets installed?</summary>
      <p>The setup checks SHA-256 before running the installer and tools. It keeps a portable copy of Node.js 24.24.0 and {platform === "macos" ? "scrcpy 5.1 with ADB" : "Paneless 1.0.0-beta.10 with ADB and scrcpy 5.0.1"} in your home folder. Allow 1 GB of free space.</p>
      <p>A temporary helper runs on Android. Your screen stays on the local connection. Never share your viewer link or a pairing code.</p>
      <p>Only paste commands from a source you trust. Cancel an administrator prompt or publisher warning and check the source. Never disable security checks.</p>
      <a href={new URL(release.source).pathname} target="_blank" rel="noreferrer">Read the setup script</a>
      <p>Installer SHA-256</p><code>{release.sum}</code>
    </details>
    <details>
      <summary>Setup stuck or no picture?</summary>
      <p><b>No phone found.</b> Disconnect other phones and emulators. Unlock yours and try a USB data cable. For a driver or permissions error, try Wi-Fi.</p>
      <p><b>Pairing failed.</b> Use a fresh code on private Wi-Fi. The pairing screen and connection screen show different ports. Use the second port to connect.</p>
      <p><b>Download failed.</b> Check internet access, then retry. If a safety check fails, stop and verify the release with the publisher.</p>
      <p><b>No tab.</b> Use a current Chrome or Edge browser. {platform === "macos" ? "Keep Terminal open and reconnect. The Mac viewer supports video and touch without sound." : "In Paneless, select your phone and choose Mirror in browser. Existing profiles may require this once per session."} Some apps block capture.</p>
    </details>
    <details>
      <summary>Stop or uninstall</summary>
      <p>Close the viewer {platform === "macos" ? "and wait for Terminal to finish" : "and quit Paneless"}. Turn off debugging. In Wireless debugging, tap the computer and choose <b>Forget</b>. For USB, <b>Revoke USB debugging authorizations</b> removes all trusted computers.</p>
      <p>To remove the Lab copy, paste this line in {platforms[platform].terminal} and type <b>REMOVE</b> when asked. Other apps, Windows Paneless settings and shared ADB keys stay in place.</p>
      <CopyLine remove line={release.commands[platform].uninstall} platform={platform} />
    </details>
  </div>;
}

export function RealPhoneSetup() {
  const detected = useSyncExternalStore(subscribe, detect, () => "windows" as const);
  const [manual, select] = useState<Platform>();
  const platform = manual ?? detected;
  const [method, choose] = useState<"usb" | "wifi">("usb");
  const info = platforms[platform];
  const wifi = method === "wifi";
  const mac = platform === "macos";
  function navigate(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = { ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(tabs[next]);
    document.getElementById("os-" + tabs[next])?.focus();
  }
  return <div className={s.layout}>
    <header className={s.intro}>
      <h1>Real phone</h1>
      <p>Mirror your Android screen in a browser tab on your computer. One command installs the tools for you.</p>
      <div className={s.tabs} role="tablist" aria-label="Computer operating system">
        {tabs.map((key, index) => <button key={key} role="tab" id={"os-" + key} type="button"
          aria-selected={key === platform} aria-controls="instructions" tabIndex={key === platform ? 0 : -1}
          onKeyDown={e => navigate(e, index)} onClick={() => select(key)}>{platforms[key].name}</button>)}
      </div>
      <p className={s.hardware}>{info.hardware} · {mac ? "scrcpy" : "Paneless"}</p>
      {mac && <p className={s.mac}>Paneless has no Mac release. This setup uses scrcpy for local video and touch without audio.</p>}
      <aside className={s.warning}>
        <strong>Debugging gives full control</strong>
        <p>Only connect to a computer you trust. Cancel any admin or sudo prompt. Turn off debugging when you finish.</p>
      </aside>
    </header>
    <section className={s.steps} id="instructions" role="tabpanel" aria-labelledby={"os-" + platform}>
      <div className={s.stepHead}>
        <h2>Connect by</h2>
        <div className={s.switch} role="group" aria-label="Connection">
          <button type="button" aria-pressed={!wifi} onClick={() => choose("usb")}>USB</button>
          <button type="button" aria-pressed={wifi} onClick={() => choose("wifi")}>Wi-Fi</button>
        </div>
      </div>
      <ol>
        <li>
          <h3>Prepare your phone</h3>
          <p>In <b>Settings</b>, search for <b>Build number</b>. Tap it seven times, then search for <b>Developer options</b>.</p>
          {wifi ? <p>On Android 11 or newer, use the same private Wi-Fi as your computer. Turn on <b>Wireless debugging</b>. Wait for the terminal to ask before opening a pairing code.</p>
            : <p>Turn on <b>USB debugging</b>. Plug in a USB data cable and keep the phone unlocked.</p>}
        </li>
        <li><h3>Open {info.terminal} on your computer</h3><p>{info.open}</p></li>
        <li>
          <h3>Run the setup command</h3>
          <p>Copy the line, paste it with <b>{info.paste}</b> and press <b>{mac ? "Return" : "Enter"}</b>.</p>
          <CopyLine key={platform + method} platform={platform} line={release.commands[platform][method]} />
        </li>
        <li><h3>{wifi ? "Pair your phone" : "Allow the connection"}</h3>
          <p>{wifi ? "In Wireless debugging, tap Pair device with pairing code. Enter the address and code only in the terminal. Then use the main Wireless debugging address." : "When your phone asks to allow USB debugging, tap Allow if you started this connection."}</p>
          <p>Follow the five steps in {info.terminal}. Keep it open until you finish using the local tab.</p>
        </li>
      </ol>
    </section>
    <div className={s.more}>
      <Help key={platform} platform={platform} />
      <div className={s.credit}>
        <a href={mac ? "https://github.com/Genymobile/scrcpy" : "https://github.com/Stiviemain/paneless"} rel="noreferrer">
          <GitHubMark />{mac ? "scrcpy" : "Paneless"}</a>
        <span>{mac ? "by Genymobile (Apache 2.0)" : "by Stiviemain (MIT)"}</span>
      </div>
    </div>
  </div>;
}
