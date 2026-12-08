import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEmail } from "./utils.js";

test("normalizeEmail trims spaces and lowercases email addresses", () => {
  assert.equal(normalizeEmail("  Recruiter@Example.COM "), "recruiter@example.com");
});
