const EDGE_PATTERN = /^([A-Z])->([A-Z])$/;

const DEFAULT_IDENTITY = {
  user_id: "DeepanshuGupta_13102004",
  email_id: "dg3845@srmist.edu.in",
  college_roll_number: "RA2311026030013"
};

function normalizeEntry(entry) {
  return (typeof entry === "string" ? entry : String(entry)).trim();
}

function ensureList(map, key) {
  if (!map.has(key)) {
    map.set(key, []);
  }

  return map.get(key);
}

function sortNodesByFirstSeen(nodes, nodeFirstSeen) {
  return [...nodes].sort((left, right) => {
    const leftIndex = nodeFirstSeen.get(left) ?? Number.MAX_SAFE_INTEGER;
    const rightIndex = nodeFirstSeen.get(right) ?? Number.MAX_SAFE_INTEGER;
    return leftIndex - rightIndex || left.localeCompare(right);
  });
}

function parseEntriesForGraph(entries) {
  const invalidEntries = [];
  const duplicateEdges = [];

  const acceptedEdges = [];
  const nodeFirstSeen = new Map();

  const seenEdges = new Set();
  const loggedDuplicateEdges = new Set();
  const firstParentByChild = new Map();

  entries.forEach((entry, index) => {
    const normalized = normalizeEntry(entry);
    const match = normalized.match(EDGE_PATTERN);

    if (!match) {
      invalidEntries.push(normalized);
      return;
    }

    const parent = match[1];
    const child = match[2];

    if (parent === child) {
      invalidEntries.push(normalized);
      return;
    }

    const edge = `${parent}->${child}`;
    if (seenEdges.has(edge)) {
      if (!loggedDuplicateEdges.has(edge)) {
        duplicateEdges.push(edge);
        loggedDuplicateEdges.add(edge);
      }
      return;
    }

    seenEdges.add(edge);

    // The first observed parent for a child wins and stays fixed.
    if (firstParentByChild.has(child)) {
      return;
    }

    firstParentByChild.set(child, parent);
    acceptedEdges.push({ parent, child });

    if (!nodeFirstSeen.has(parent)) {
      nodeFirstSeen.set(parent, index);
    }

    if (!nodeFirstSeen.has(child)) {
      nodeFirstSeen.set(child, index);
    }
  });

  return {
    invalidEntries,
    duplicateEdges,
    acceptedEdges,
    nodeFirstSeen
  };
}

function createGraphMaps(acceptedEdges) {
  const nodes = new Set();
  const adjacency = new Map();
  const undirected = new Map();
  const indegree = new Map();

  for (const { parent, child } of acceptedEdges) {
    ensureList(adjacency, parent).push(child);
    ensureList(adjacency, child);

    ensureList(undirected, parent).push(child);
    ensureList(undirected, child).push(parent);

    indegree.set(child, (indegree.get(child) || 0) + 1);
    if (!indegree.has(parent)) {
      indegree.set(parent, 0);
    }

    nodes.add(parent);
    nodes.add(child);
  }

  return {
    nodes,
    adjacency,
    undirected,
    indegree
  };
}

function collectConnectedComponents(nodes, undirected, nodeFirstSeen) {
  const orderedNodes = sortNodesByFirstSeen(nodes, nodeFirstSeen);
  const visited = new Set();
  const components = [];

  for (const startNode of orderedNodes) {
    if (visited.has(startNode)) {
      continue;
    }

    const stack = [startNode];
    const componentNodes = [];
    visited.add(startNode);

    while (stack.length > 0) {
      const node = stack.pop();
      componentNodes.push(node);

      for (const neighbor of undirected.get(node) || []) {
        if (visited.has(neighbor)) {
          continue;
        }

        visited.add(neighbor);
        stack.push(neighbor);
      }
    }

    let firstIndex = Number.MAX_SAFE_INTEGER;
    for (const node of componentNodes) {
      firstIndex = Math.min(firstIndex, nodeFirstSeen.get(node) ?? Number.MAX_SAFE_INTEGER);
    }

    components.push({
      nodes: componentNodes,
      firstIndex
    });
  }

  components.sort((left, right) => left.firstIndex - right.firstIndex);
  return components;
}

function componentHasCycle(componentNodes, adjacency, nodeFirstSeen) {
  const componentSet = new Set(componentNodes);
  const state = new Map();
  const orderedNodes = sortNodesByFirstSeen(componentNodes, nodeFirstSeen);

  function visit(node) {
    state.set(node, 1);

    for (const child of adjacency.get(node) || []) {
      if (!componentSet.has(child)) {
        continue;
      }

      const childState = state.get(child) || 0;
      if (childState === 1) {
        return true;
      }

      if (childState === 0 && visit(child)) {
        return true;
      }
    }

    state.set(node, 2);
    return false;
  }

  for (const node of orderedNodes) {
    if ((state.get(node) || 0) === 0 && visit(node)) {
      return true;
    }
  }

  return false;
}

function buildTree(node, adjacency) {
  const branch = {};
  for (const child of adjacency.get(node) || []) {
    branch[child] = buildTree(child, adjacency);
  }

  return branch;
}

function computeDepth(node, adjacency) {
  const children = adjacency.get(node) || [];
  if (children.length === 0) {
    return 1;
  }

  let deepestChild = 0;
  for (const child of children) {
    deepestChild = Math.max(deepestChild, computeDepth(child, adjacency));
  }

  return deepestChild + 1;
}

function processHierarchyData(entries) {
  if (!Array.isArray(entries)) {
    return {
      hierarchies: [],
      invalid_entries: [],
      duplicate_edges: [],
      summary: {
        total_trees: 0,
        total_cycles: 0,
        largest_tree_root: ""
      }
    };
  }

  const parsed = parseEntriesForGraph(entries);
  const graph = createGraphMaps(parsed.acceptedEdges);
  const components = collectConnectedComponents(graph.nodes, graph.undirected, parsed.nodeFirstSeen);

  const hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let largestDepth = 0;
  let largestTreeRoot = "";

  for (const component of components) {
    const componentNodes = component.nodes;
    const rootCandidates = componentNodes
      .filter((node) => (graph.indegree.get(node) || 0) === 0)
      .sort();

    const root = rootCandidates.length > 0 ? rootCandidates[0] : [...componentNodes].sort()[0];
    const hasCycle = componentHasCycle(componentNodes, graph.adjacency, parsed.nodeFirstSeen);

    if (hasCycle) {
      totalCycles += 1;
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });
      continue;
    }

    const tree = {
      [root]: buildTree(root, graph.adjacency)
    };
    const depth = computeDepth(root, graph.adjacency);

    totalTrees += 1;
    if (
      depth > largestDepth ||
      (depth === largestDepth && (largestTreeRoot === "" || root.localeCompare(largestTreeRoot) < 0))
    ) {
      largestDepth = depth;
      largestTreeRoot = root;
    }

    hierarchies.push({
      root,
      tree,
      depth
    });
  }

  return {
    hierarchies,
    invalid_entries: parsed.invalidEntries,
    duplicate_edges: parsed.duplicateEdges,
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot
    }
  };
}

function buildBfhlResponse(data, identity = {}) {
  const mergedIdentity = {
    ...DEFAULT_IDENTITY,
    ...identity
  };

  return {
    user_id: mergedIdentity.user_id,
    email_id: mergedIdentity.email_id,
    college_roll_number: mergedIdentity.college_roll_number,
    ...processHierarchyData(data)
  };
}

module.exports = {
  buildBfhlResponse,
  processHierarchyData
};
