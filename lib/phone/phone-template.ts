import { PhoneInputError } from "./phone-errors.ts";
import { phoneImage } from "../shared/phone-images.ts";

const PHONE_TEMPLATE = {
  repository: "codewarnab/emuly", repositoryId: 1448948156,
};

// A prebuild is selected by repository, branch and devcontainer path. Never silently drop
// the image-specific path just because the deployment uses its own template repository.
/** The repository and devcontainer for a new phone. Google Play phones use their own devcontainer and prebuild. */
export function templateRepository(playStore = false, env: Readonly<Record<string, string | undefined>> = process.env) {
  const custom = Boolean(env.EMULY_TEMPLATE_REPO);
  const repository = custom ? env.EMULY_TEMPLATE_REPO! : PHONE_TEMPLATE.repository;
  const repositoryId = custom ? Number(env.EMULY_TEMPLATE_REPOSITORY_ID) : PHONE_TEMPLATE.repositoryId;
  const override = playStore ? env.EMULY_PLAYSTORE_DEVCONTAINER_PATH : env.EMULY_DEVCONTAINER_PATH;
  const devcontainerPath = (custom && override) || phoneImage(playStore).devcontainerPath;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository) || !Number.isSafeInteger(repositoryId) || repositoryId <= 0) {
    throw new PhoneInputError("EMULY_TEMPLATE_REPO needs a matching EMULY_TEMPLATE_REPOSITORY_ID. Unset both to use codewarnab/emuly.");
  }
  if (!/^\.devcontainer\/(?:[\w-]+\/)*devcontainer\.json$/.test(devcontainerPath)) throw new PhoneInputError("Check the phone devcontainer path in the template settings.");
  const ref = env.EMULY_TEMPLATE_REF || (repository === "SudiptoKumar/Testing-Lab" ? "main" : undefined);
  if (ref !== undefined && (!/^[\w./-]{1,100}$/.test(ref) || ref.includes("..") || ref.startsWith("-") || ref.includes("//"))) throw new PhoneInputError("EMULY_TEMPLATE_REF must be a branch name.");
  return { repository, repositoryId, devcontainerPath, ref };
}
