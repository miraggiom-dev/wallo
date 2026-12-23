import { describe, expect, it } from "vitest";
import { getPasswordValidationError } from "./passwordPolicy";

describe("getPasswordValidationError", () => {
  it("accepts a password meeting every requirement", () => {
    expect(getPasswordValidationError("Abcdefg1!")).toBeNull();
  });

  it.each([
    ["short", "Ab1!"],
    ["lowercase", "ABCDEFG1!"],
    ["uppercase", "abcdefg1!"],
    ["digit", "Abcdefgh!"],
    ["symbol", "Abcdefg12"],
  ])("rejects a password missing the %s requirement", (_requirement, value) => {
    expect(getPasswordValidationError(value)).not.toBeNull();
  });
});
