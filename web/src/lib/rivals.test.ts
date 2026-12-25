import { expect, it } from "vitest";
import type { CarSummaryDto } from "../api/client";
import { nearest } from "./rivals";

const ranking = Array.from({ length: 10 }, (_, i): CarSummaryDto => ({ id: `c${i + 1}`, name: "", maker: "", group: "gr3", rank: i + 1, tier: "A", pp: 1 }));
const ids = (id: string) => nearest(ranking, id).map((c) => c.id);

it("takes the closest cars, best first", () => {
  expect(ids("c5")).toEqual(["c3", "c4", "c6", "c7"]);
  expect(ids("c1")).toEqual(["c2", "c3", "c4", "c5"]);
  expect(ids("c10")).toEqual(["c6", "c7", "c8", "c9"]);
});

it("falls back to the top of the class", () => {
  expect(ids("unranked")).toEqual(["c1", "c2", "c3", "c4"]);
  expect(nearest([], "c1")).toEqual([]);
});
