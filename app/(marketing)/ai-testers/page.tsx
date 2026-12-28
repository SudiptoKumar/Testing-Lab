import { GitHubMark } from "../github-mark";
import { cloud, labMetadata, LabShell } from "../lab-shell";
import common from "../landing.module.css";
import s from "./ai-testers.module.css";
import { CopyCommand } from "./copy-command";

export const metadata = labMetadata(
  "/ai-testers",
  "AI Testers — Android Testing Lab",
  "20 AI users test your Android and iOS app in parallel on GitHub Actions and report bugs with screenshots. Batch reports, not a live phone. Model cost applies.",
);

const facts = [
  {
    value: "20 personas",
    text: "Sizes, languages, RTL, large text",
  },
  {
    value: "Android + iOS",
    text: "Virtual devices on GitHub Actions, not physical phones",
  },
  {
    value: "Start with 4",
    text: "2 Android + 2 iOS first",
  },
  {
    value: "One report",
    text: "Steps, severity, screenshots",
  },
];

const steps = [
  {
    title: "Create your testers repository",
    text: "Public is fine for a demo and uses free GitHub runners. For a real or private app, create it private instead and expect Actions minutes, with macOS minutes counting ten times.",
    code: "gh repo create my-testers --public --template pierridotite/mobile-agent-testers --clone",
    label: "Create testers repository from template",
  },
  {
    title: "Run setup in your own account",
    text: "Setup creates encryption keys and asks for your own model credential. Enter it only in GitHub secrets, never on this site. Windows: use .\\setup.ps1 instead.",
    code: "cd my-testers && ./setup.sh",
    label: "Run testers setup",
  },
  {
    title: "Run 4 starter testers",
    text: "Replace the model name with a Flash-Lite model from your own Google AI Studio quota page, and the repository and app ID with yours. Keep the free key in the GEMINI_API_KEY secret of your testers repository.",
    code: "gh workflow run agent-testers.yml -f source_repo=you/app -f app_id=com.you.app -f model=gemini:<flash-lite-model> -f android_personas=anna,malik -f ios_personas=clara,jonas",
    label: "Run four starter AI testers",
  },
  {
    title: "Collect the report",
    text: "Wait for the run to finish, copy its run ID, then decrypt the report on your own computer and open the local dashboard.",
    code: "gh run list --workflow agent-testers.yml\nbash scripts/collect.sh <run_id>\npython3 scripts/dashboard.py runs/<run_id>",
    label: "Collect and open AI tester report",
  },
];

export default function AiTestersPage() {
  return (
    <LabShell guide>
      <div className={s.layout}>
        <p className={s.eyebrow}>AI Testers</p>
        <h1>Twenty users. One report.</h1>
        <p className={s.lead}>
          AI personas explore your app like new users and report broken flows,
          layout, translation and accessibility bugs. Batch report, not a live
          phone. Live control stays in Cloud Android.
        </p>

        <section className={s.facts} aria-label="AI Testers summary">
          {facts.map(({ value, text }) => (
            <div key={value} className={s.fact}>
              <strong>{value}</strong>
              <p>{text}</p>
            </div>
          ))}
        </section>

        <div className={s.warning}>
          <strong>Cost and privacy, honestly</strong>
          <p>
            With Claude, upstream measured a median model cost of $0.27 per
            phone. A Google Gemini free API key route may fit 4 starter
            testers, but quota and finding quality are not verified yet, so
            check your own AI Studio limits first. Free-tier Gemini content
            may be used to improve Google products: use test accounts and
            synthetic data only, never production or personal data.
          </p>
          <p className={s.note}>
            Findings can be wrong. Keep runs non-blocking and confirm each bug
            before fixing.
          </p>
        </div>

        <div className={s.actions}>
          <a
            className={`${common.primary} ${s.primary}`}
            href="https://github.com/pierridotite/mobile-agent-testers"
            target="_blank"
            rel="noopener noreferrer"
          >
            <GitHubMark />
            View on GitHub
          </a>
          <a
            className={s.cloud}
            href="https://pierridotite.github.io/mobile-agent-testers/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Dashboard demo
          </a>
          <a className={s.cloud} href={cloud}>
            Use Cloud instead
          </a>
        </div>

        <section className={s.steps} aria-label="Set up in your GitHub account">
          <ol>
            {steps.map(({ title, text, code, label }, index) => (
              <li key={title}>
                <span aria-hidden="true" className={s.number}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className={s.stepBody}>
                  <h2>{title}</h2>
                  <p>{text}</p>
                  <CopyCommand code={code} label={label} />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <p className={s.credit}>
          Built on{" "}
          <a
            href="https://github.com/pierridotite/mobile-agent-testers"
            rel="noreferrer"
          >
            Mobile Agent Testers
          </a>{" "}
          by pierridotite (MIT), linked, not bundled.
        </p>
      </div>
    </LabShell>
  );
}
