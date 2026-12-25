import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { compare155vs963 } from "../test/fixtures";
import { renderWithClient as render } from "../test/render";
import { CompareTable } from "./CompareTable";

const cellsOf = (row: string) => {
  const tr = screen.getByRole("row", { name: new RegExp(`^${row}`) });
  return within(tr).getAllByRole("cell");
};

it("marks the best PP", () => {
  render(<CompareTable data={compare155vs963} />);
  const [first, second] = cellsOf("PP");
  expect(first).not.toHaveTextContent("best");
  expect(second).toHaveTextContent("best");
});

it("marks the lowest weight as best", () => {
  render(<CompareTable data={compare155vs963} />);
  const [first, second] = cellsOf("Weight");
  expect(first).not.toHaveTextContent("best");
  expect(second).toHaveTextContent("best");
});

it("shows a dash for a missing PS/t and does not mark it", () => {
  render(<CompareTable data={compare155vs963} />);
  const [first, second] = cellsOf("PS/t");
  expect(second).toHaveTextContent("—");
  expect(second).not.toHaveTextContent("best");
  expect(first).toHaveTextContent("best");
});

it("has a caption with version and set", () => {
  render(<CompareTable data={compare155vs963} />);
  expect(screen.getByRole("table", { name: "BoP 1.71, medium tracks" })).toBeInTheDocument();
});

it("does not mark Rank as best when the cars are in different groups", () => {
  render(<CompareTable data={compare155vs963} />);
  for (const cell of cellsOf("Position on PP")) expect(cell).not.toHaveTextContent("best");
});

it("marks the lower Rank as best when all cars share a group", () => {
  const [a, b] = compare155vs963.cars;
  const data = { ...compare155vs963, cars: [a!, { ...b!, group: a!.group }] };
  render(<CompareTable data={data} />);
  const [first, second] = cellsOf("Position on PP");
  expect(first).not.toHaveTextContent("best");
  expect(second).toHaveTextContent("best");
});

it("shows a star icon in best cells only", () => {
  render(<CompareTable data={compare155vs963} />);
  const [first, second] = cellsOf("PP");
  expect(first).not.toHaveTextContent("★");
  expect(second).toHaveTextContent("★");
});

it("marks nobody when every car has the same value", () => {
  const [a, b] = compare155vs963.cars;
  render(<CompareTable data={{ ...compare155vs963, cars: [a!, { ...b!, stats: { ...b!.stats, powerPs: a!.stats.powerPs } }] }} />);
  for (const cell of cellsOf("Power")) expect(cell).not.toHaveTextContent("best");
});
