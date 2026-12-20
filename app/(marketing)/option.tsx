import { GitHubMark } from "./github-mark";
import { cloud, LabShell } from "./lab-shell";
import common from "./landing.module.css";
import s from "./option.module.css";

type Step = { title: string; text: string; alternative?: string };
type Guide = {
  title: string;
  intro: string;
  warning: Step;
  action: string;
  destination: string;
  repository?: string;
  heading: string;
  steps: readonly Step[];
};

function Actions({
  action,
  destination,
  repository,
}: Pick<Guide, "action" | "destination" | "repository">) {
  return (
    <div className={s.actions}>
      <a
        className={common.primary}
        href={destination}
        target="_blank"
        rel="noopener noreferrer"
      >
        {repository && <GitHubMark />}
        {action}
        <span className={s.srOnly}> (opens in a new tab)</span>
      </a>
      <a className={s.cloud} href={cloud}>
        Use Cloud instead
      </a>
    </div>
  );
}

function Instructions({ heading, steps }: Pick<Guide, "heading" | "steps">) {
  return (
    <section className={s.instructions} aria-labelledby="steps-title">
      <h2 id="steps-title">{heading}</h2>
      <ol>
        {steps.map(({ title, text, alternative }, index) => (
          <li key={title}>
            <span aria-hidden="true" className={s.number}>
              {index + 1}
            </span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
              {alternative && <p>{alternative}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Option(props: Guide) {
  const { title, intro, warning, repository } = props;
  return (
    <LabShell guide>
      <div className={s.layout}>
        <div className={s.overview}>
          <h1>{title}</h1>
          <p className={s.lead}>{intro}</p>
          <div className={s.warning}>
            <strong>{warning.title}</strong>
            <p>{warning.text}</p>
          </div>
          <Actions {...props} />
          {repository && (
            <div className={s.credit}>
              <a href={repository} rel="noreferrer">
                Paneless on GitHub
              </a>
              <span>by Stiviemain (MIT)</span>
            </div>
          )}
        </div>
        <Instructions {...props} />
      </div>
    </LabShell>
  );
}
