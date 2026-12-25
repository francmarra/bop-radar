import { t } from "../i18n.js";
import { html } from "../format.js";
import { app } from "../ui.js";

export async function seriesPage() {
  app.innerHTML = html`<h1>${t("series_title")}</h1>`;
}
