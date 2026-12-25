import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { clearSiteCache } from "./api/static";
import { siteFile } from "./lib/site";
import { LangProvider } from "./state/lang";
import { renderWithClient } from "./test/render";
import { server } from "./test/server";
import { siteHandlers } from "./test/site";

const open = (search: string, lang = "en") => {
  window.history.replaceState(null, "", `/compare/${search}`);
  document.documentElement.lang = lang;
  return renderWithClient(<LangProvider><App /></LangProvider>);
};
const cells = async (row: string) => {
  const rows = await screen.findAllByRole("row", { name: new RegExp(`^${row}`) });
  const tr = rows.find((r) => within(r).queryAllByRole("cell").length)!; // not the section titles
  return within(tr).getAllByRole("cell").map((c) => c.textContent);
};

beforeEach(() => {
  vi.stubEnv("VITE_SOURCE", "static");
  clearSiteCache();
  localStorage.clear();
  server.use(...siteHandlers());
});
afterEach(() => vi.unstubAllEnvs());

describe("race pace", () => {
  it("shows position, level and where it comes from for the current BoP", async () => {
    open("?ids=genesis-gr-3,huracan-gt3-15,prelude-gr-3");
    expect(await cells("Class position")).toEqual(["1 of 54 ★ best", "12 of 54", "19 of 54"]);
    expect(await cells("Level")).toEqual(["S", "A", "B"]);
    expect(await cells("Based on")).toEqual([
      "Real pace, 7 tracks (all on an older BoP)",
      "Real pace, 3 tracks (1 on an older BoP)",
      "Estimate",
    ]);
    expect(await cells("Strengths")).toEqual(["Acceleration", "Acceleration", "Acceleration"]);
    expect(await cells("Weaknesses")).toEqual(["Nothing stands out", "Nothing stands out", "Nothing stands out"]);
    expect(screen.queryByRole("row", { name: /^Level on PP/ })).not.toBeInTheDocument(); // one level at a time
  });

  it("follows the track type", async () => {
    const user = userEvent.setup();
    open("?ids=genesis-gr-3,prelude-gr-3");
    await user.click(await screen.findByRole("radio", { name: "Fast" }));
    await waitFor(async () => expect(await cells("Class position")).toEqual(["22 of 54", "20 of 54 ★ best"]));
  });

  it("is left out, with the reason, for an older version", async () => {
    open("?ids=genesis-gr-3,huracan-gt3-15&version=1.72");
    expect(await screen.findByText("Race pace is only shown for the current BoP.")).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /^Class position/ })).not.toBeInTheDocument();
    expect(await cells("Level on PP")).toEqual(["B", "B"]);
    expect(await cells("Strengths")).toEqual(["Acceleration", "Acceleration"]);
  });

  it("across classes: every car as it races now, and no best position", async () => {
    open("?ids=genesis-gr-3,tt-cup-16");
    expect(await cells("Class position")).toEqual(["1 of 54", "1 of 54"]);
    expect(screen.getByRole("option", { name: "Latest (1.73)" })).toBeInTheDocument();
    expect(screen.getByText(/^These cars are from different classes/)).toBeInTheDocument();
    expect(screen.queryByText(/has a newer BoP than/)).not.toBeInTheDocument();
  });

  it("with a car that left the game's list: the last version they share, and why there is no pace", async () => {
    open("?ids=old-gr-4,tt-cup-16");
    expect(await screen.findByRole("option", { name: "Latest they share (1.66)" })).toBeInTheDocument();
    expect(screen.getByText(/^TT Cup '16 has a newer BoP than 1\.66/)).toBeInTheDocument();
  });
});

describe("start", () => {
  it("offers the best cars of each class and compares them in one tap", async () => {
    const user = userEvent.setup();
    open("");
    await user.click(await screen.findByRole("button", { name: /^Gr\.3/ }));
    expect(window.location.search).toBe("?ids=genesis-gr-3,huracan-gt3-15,prelude-gr-3&set=m");
    expect(await screen.findByRole("table", { name: "BoP 1.73, medium tracks" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Genesis Gr.3 vs Huracán GT3 '15 vs Prelude Gr.3" })).toHaveFocus(); // the button is gone, the keyboard stays at the result
    expect(screen.queryByRole("button", { name: /^Gr\.4/ })).not.toBeInTheDocument(); // a single car is no comparison
  });

  it("with one car, suggests its neighbours in the class", async () => {
    const user = userEvent.setup();
    open("?ids=genesis-gr-3");
    expect(await screen.findByRole("heading", { name: "Add a rival for the Genesis Gr.3" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Genesis Gr.3" })).toBeInTheDocument();
    const adds = await screen.findAllByRole("button", { name: /Add$/ });
    expect(adds.map((b) => b.querySelector("b")!.textContent)).toEqual(["Huracán GT3 '15", "Prelude Gr.3"]);
    await user.click(screen.getByRole("button", { name: /Prelude Gr\.3.*Add$/ }));
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(document.title).toBe("Genesis Gr.3 vs Prelude Gr.3 — GT7 BoP Radar");
  });

  it("says when the only car doesn't exist", async () => {
    open("?ids=nope");
    expect(await screen.findByText("Car not found: nope. Remove it or pick another one.")).toBeInTheDocument();
  });
});

describe("pictures and versions", () => {
  it("shows the picture of a car that has one and a silhouette otherwise", async () => {
    open("?ids=genesis-gr-3,prelude-gr-3");
    const [genesis, prelude] = await screen.findAllByRole("columnheader");
    await waitFor(() => expect(genesis!.querySelector("img")).toHaveAttribute("src", "../img/cars/genesis-gr-3-s.webp"));
    expect(genesis!.querySelector("a")).toHaveAttribute("href", "../car/genesis-gr-3/");
    expect(prelude!.querySelector("img")).toBeNull();
    expect(prelude!.querySelector(".car-sil")).not.toBeNull();
  });

  it("only offers versions every car has", async () => {
    open("?ids=genesis-gr-3,huracan-gt3-15");
    const select = await screen.findByRole("combobox", { name: "Version" });
    await waitFor(() => expect(within(select).getAllByRole("option").map((o) => o.textContent)).toEqual(["Latest (1.73)", "1.73", "1.72"]));
  });

  it("offers a way out when a car didn't exist in the chosen version", async () => {
    const user = userEvent.setup();
    open("?ids=genesis-gr-3,prelude-gr-3&version=1.72");
    expect(await screen.findByText("BoP 1.72 has no values for Prelude Gr.3.")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Remove Prelude Gr.3" })).toBeInTheDocument(); // the name, not the id
    await user.click(screen.getByRole("button", { name: "Show the latest version they share" }));
    expect(await screen.findByRole("table", { name: "BoP 1.73, medium tracks" })).toBeInTheDocument();
  });

  it("a failed download can be retried", async () => {
    server.use(http.get(siteFile("data/cars/prelude-gr-3.json"), () => HttpResponse.error(), { once: true }));
    const user = userEvent.setup();
    open("?ids=genesis-gr-3,prelude-gr-3");
    expect(await screen.findByText(/^We couldn't load the data/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("table")).toBeInTheDocument();
  });
});

describe("Portuguese", () => {
  it("translates the page, with decimal commas", async () => {
    open("?ids=genesis-gr-3,prelude-gr-3", "pt");
    expect(screen.getByRole("heading", { level: 1, name: "Comparar carros" })).toBeInTheDocument();
    expect(await screen.findByRole("table", { name: "BoP 1.73, pistas médias" })).toBeInTheDocument();
    expect(await cells("Com base em")).toEqual(["Ritmo real, 7 pistas (todas com BoP antiga)", "Estimativa"]);
    expect(await cells("PP")).toEqual(["681,94", "689,97 ★ melhor"]);
    expect(await cells("Pontos fortes")).toEqual(["Aceleração", "Aceleração"]);
  });

  it("links to the Portuguese pages of the site", async () => {
    open("?ids=genesis-gr-3,prelude-gr-3", "pt");
    const [genesis] = await screen.findAllByRole("columnheader");
    expect(genesis!.querySelector("a")).toHaveAttribute("href", "../pt/car/genesis-gr-3/");
    expect(screen.getByRole("link", { name: "GT7 BoP Radar" })).toHaveAttribute("href", "../pt/");
    expect(screen.getByRole("link", { name: "Esta semana" })).toHaveAttribute("href", "../pt/week/");
  });

  it("switches language, saves it like the site and keeps the comparison", async () => {
    const user = userEvent.setup();
    open("?ids=genesis-gr-3,prelude-gr-3&set=m&lang=pt", "pt");
    await screen.findByRole("table");
    await user.click(screen.getByRole("button", { name: "EN", hidden: true })); // inside the settings popover
    expect(screen.getByRole("heading", { level: 1, name: "Compare cars" })).toBeInTheDocument();
    expect(localStorage.getItem("lang")).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(window.location.search).toBe("?ids=genesis-gr-3,prelude-gr-3&set=m&lang=en");
  });

  it("follows the address when Back reaches one in another language", async () => {
    open("?ids=genesis-gr-3,prelude-gr-3&lang=en");
    await screen.findByRole("table");
    window.history.replaceState(null, "", "?ids=genesis-gr-3,prelude-gr-3&set=m&lang=pt");
    act(() => void window.dispatchEvent(new PopStateEvent("popstate")));
    expect(await screen.findByRole("heading", { level: 1, name: "Comparar carros" })).toBeInTheDocument();
  });
});
