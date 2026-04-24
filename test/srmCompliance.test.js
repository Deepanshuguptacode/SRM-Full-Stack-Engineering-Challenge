const test = require("node:test");
const assert = require("node:assert/strict");

const { buildBfhlResponse } = require("../src/bfhlService");

const identity = {
  user_id: "johndoe_17091999",
  email_id: "john.doe@college.edu",
  college_roll_number: "21CS1001"
};

test("accepts valid format after trimming and rejects every invalid format in the paper", () => {
  const input = [
    "hello",
    "1->2",
    "AB->C",
    "A-B",
    "A->",
    "A->A",
    "",
    " A->B ",
    "B->C"
  ];

  const response = buildBfhlResponse(input, identity);

  assert.deepEqual(response.invalid_entries, [
    "hello",
    "1->2",
    "AB->C",
    "A-B",
    "A->",
    "A->A",
    ""
  ]);

  assert.equal(response.summary.total_trees, 1);
  assert.equal(response.summary.total_cycles, 0);
  assert.equal(response.hierarchies[0].root, "A");
  assert.deepEqual(response.hierarchies[0].tree, {
    A: {
      B: {
        C: {}
      }
    }
  });
});

test("stores duplicate edges once even when they repeat many times", () => {
  const input = ["A->B", "A->B", "A->B", "A->B", "B->C"];
  const response = buildBfhlResponse(input, identity);

  assert.deepEqual(response.duplicate_edges, ["A->B"]);
  assert.equal(response.summary.total_trees, 1);
});

test("builds multiple independent trees", () => {
  const input = ["A->B", "X->Y", "P->Q"];
  const response = buildBfhlResponse(input, identity);

  assert.equal(response.summary.total_trees, 3);
  assert.equal(response.summary.total_cycles, 0);
  assert.deepEqual(
    response.hierarchies.map((item) => item.root),
    ["A", "X", "P"]
  );
});

test("first parent wins in diamond case and later parent edges are discarded", () => {
  const input = ["A->D", "B->D", "B->E"];
  const response = buildBfhlResponse(input, identity);

  assert.equal(response.summary.total_trees, 2);

  const treeA = response.hierarchies.find((item) => item.root === "A");
  const treeB = response.hierarchies.find((item) => item.root === "B");

  assert.deepEqual(treeA.tree, { A: { D: {} } });
  assert.deepEqual(treeB.tree, { B: { E: {} } });
});

test("returns has_cycle and empty tree for cyclic groups only", () => {
  const input = ["X->Y", "Y->Z", "Z->X", "A->B"];
  const response = buildBfhlResponse(input, identity);

  const cycleGroup = response.hierarchies.find((item) => item.root === "X");
  const treeGroup = response.hierarchies.find((item) => item.root === "A");

  assert.equal(cycleGroup.has_cycle, true);
  assert.deepEqual(cycleGroup.tree, {});
  assert.equal(Object.prototype.hasOwnProperty.call(cycleGroup, "depth"), false);

  assert.equal(Object.prototype.hasOwnProperty.call(treeGroup, "has_cycle"), false);
  assert.equal(treeGroup.depth, 2);
});

test("falls back to lexicographically smallest root when component is a pure cycle", () => {
  const input = ["Y->Z", "Z->X", "X->Y"];
  const response = buildBfhlResponse(input, identity);

  assert.deepEqual(response.hierarchies, [
    {
      root: "X",
      tree: {},
      has_cycle: true
    }
  ]);
});

test("depth is longest root-to-leaf path by node count", () => {
  const input = ["A->B", "B->C", "C->D", "A->E"];
  const response = buildBfhlResponse(input, identity);

  assert.equal(response.hierarchies[0].root, "A");
  assert.equal(response.hierarchies[0].depth, 4);
});

test("summary picks lexicographically smaller root when largest depth ties", () => {
  const input = ["A->B", "C->D"];
  const response = buildBfhlResponse(input, identity);

  assert.equal(response.summary.total_trees, 2);
  assert.equal(response.summary.total_cycles, 0);
  assert.equal(response.summary.largest_tree_root, "A");
});

test("summary total_trees counts only non-cyclic components", () => {
  const input = ["A->B", "X->Y", "Y->X"];
  const response = buildBfhlResponse(input, identity);

  assert.equal(response.summary.total_trees, 1);
  assert.equal(response.summary.total_cycles, 1);
  assert.equal(response.summary.largest_tree_root, "A");
});

test("keeps processing under 3 seconds for around 50 nodes", () => {
  const chain = [];
  for (let i = 0; i < 25; i += 1) {
    const parent = String.fromCharCode(65 + i);
    const child = String.fromCharCode(66 + i);
    chain.push(`${parent}->${child}`);
  }

  const extra = [];
  for (let i = 0; i < 25; i += 1) {
    extra.push(chain[i]);
  }

  const input = chain.concat(extra);

  const start = process.hrtime.bigint();
  const response = buildBfhlResponse(input, identity);
  const end = process.hrtime.bigint();

  const elapsedMs = Number(end - start) / 1e6;

  assert.ok(elapsedMs < 3000);
  assert.ok(response.summary.total_trees >= 1);
});
