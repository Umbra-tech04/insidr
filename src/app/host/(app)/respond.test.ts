import { describe, expect, it } from "vitest";
import { hostAction } from "./respond";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("hostAction", () => {
  it("lets a plain offer change only the time", () => {
    expect(hostAction(form({ kind: "COUNTER", slotId: "s2", priceEur: "", reply: "" }))).toEqual({
      kind: "COUNTER",
      slotId: "s2",
      priceEur: undefined,
      reply: undefined,
    });
  });

  it("asks a family-village offer for a reply and a price", () => {
    expect(hostAction(form({ kind: "COUNTER", mode: "roots", slotId: "s2", priceEur: "35", reply: " " }))).toMatch(/Write your reply/);
    expect(hostAction(form({ kind: "COUNTER", mode: "roots", slotId: "", priceEur: "", reply: "I know it." }))).toMatch(/price in total/);
  });

  it("sends a family-village offer at the asked time", () => {
    expect(hostAction(form({ kind: "COUNTER", mode: "roots", slotId: "", priceEur: "35", reply: "I know it." }))).toEqual({
      kind: "COUNTER",
      slotId: undefined,
      priceEur: 35,
      reply: "I know it.",
    });
  });

  it("rejects a price out of range", () => {
    expect(hostAction(form({ kind: "COUNTER", mode: "roots", priceEur: "0", reply: "Hi" }))).toMatch(/for example 40/);
  });
});
