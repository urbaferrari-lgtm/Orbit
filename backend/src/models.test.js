import test from "node:test";
import assert from "node:assert/strict";
import { Candidate } from "./models.js";

test("candidate indexes do not index the skills array as a scalar text-index field", () => {
  const indexes = Candidate.schema.indexes().map(([fields]) => fields);
  assert.deepEqual(indexes, [{ owner: 1, createdAt: -1 }]);
});
