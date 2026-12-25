import { t } from "../i18n.js";
import { html } from "../format.js";
import { app } from "../ui.js";

export async function metaPage() {
  app.innerHTML = html`<h1>${t("meta_title")}</h1>`;
}
