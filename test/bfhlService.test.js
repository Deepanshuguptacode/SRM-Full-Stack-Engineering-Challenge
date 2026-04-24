const test = require("node:test");
const assert = require("node:assert/strict");

const { buildBfhlResponse } = require("../src/bfhlService");

const identity = {
  user_id: "johndoe_17091999",
  email_id: "john.doe@college.edu",
  college_roll_number: "21CS1001"
};

test("processes mixed input with trees, cycle, invalid entries and duplicates", () => {
  const payload = [
    "A->B", "A->C", "B->D", "C->E", "E->F",
    "X->Y", "Y->Z", "Z->X",
    "P->Q", "Q->R",
    "G->H", "G->H", "G->I",
    "hello", "1->2", "A->"
  ];

  const result = buildBfhlResponse(payload, identity);

  assert.equal(result.user_id, identity.user_id);
  assert.equal(result.email_id, identity.email_id);
  assert.equal(result.college_roll_number, identity.college_roll_number);

  assert.deepEqual(result.invalid_entries, ["hello", "1->2", "A->"]);
  assert.deepEqual(result.duplicate_edges, ["G->H"]);

  assert.equal(result.summary.total_trees, 3);
  assert.equal(result.summary.total_cycles, 1);
  assert.equal(result.summary.largest_tree_root, "A");

  const hierarchyA = result.hierarchies.find((item) => item.root === "A");
  assert.ok(hierarchyA);
  assert.equal(hierarchyA.depth, 4);
  assert.deepEqual(hierarchyA.tree, {
    A: {
      B: { D: {} },
      C: { E: { F: {} } }
    }
  });

  const hierarchyX = result.hierarchies.find((item) => item.root === "X");
  assert.ok(hierarchyX);
  assert.equal(hierarchyX.has_cycle, true);
  assert.deepEqual(hierarchyX.tree, {});
});

test("keeps only first parent for a child and tracks duplicate edges once", () => {
  const payload = ["A->D", "B->D", "A->B", "A->D", " A->C ", "A->A"];
  const result = buildBfhlResponse(payload, identity);

  assert.deepEqual(result.invalid_entries, ["A->A"]);
  assert.deepEqual(result.duplicate_edges, ["A->D"]);

  assert.equal(result.summary.total_trees, 1);
  assert.equal(result.summary.total_cycles, 0);
  assert.equal(result.summary.largest_tree_root, "A");

  assert.deepEqual(result.hierarchies, [
    {
      root: "A",
      tree: {
        A: {
          D: {},
          B: {},
          C: {}
        }
      },
      depth: 2
    }
  ]);
});

test("uses lexicographically smallest node as root for pure cycle", () => {
  const payload = ["Y->Z", "Z->X", "X->Y"];
  const result = buildBfhlResponse(payload, identity);

  assert.equal(result.summary.total_trees, 0);
  assert.equal(result.summary.total_cycles, 1);
  assert.equal(result.summary.largest_tree_root, "");

  assert.deepEqual(result.hierarchies, [
    {
      root: "X",
      tree: {},
      has_cycle: true
    }
  ]);
});
