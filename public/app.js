const submitButton = document.getElementById("submitButton");
const edgesInput = document.getElementById("edgesInput");
const requestState = document.getElementById("requestState");
const responseRoot = document.getElementById("responseRoot");
const errorBanner = document.getElementById("errorBanner");

submitButton.addEventListener("click", handleSubmit);

function parseInput(value) {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return [];
  }

  if (trimmed.startsWith("[")) {
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error("JSON array input is not valid JSON.");
    }

    if (!Array.isArray(parsed)) {
      throw new Error("JSON input must be an array.");
    }

    return parsed.map((item) => (typeof item === "string" ? item : String(item)));
  }

  return trimmed
    .split(/\r?\n|,/) 
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function setRequestState(message) {
  requestState.textContent = message;
}

function showError(message) {
  errorBanner.textContent = message;
  errorBanner.classList.remove("hidden");
}

function clearError() {
  errorBanner.textContent = "";
  errorBanner.classList.add("hidden");
}

function createCard(title) {
  const card = document.createElement("article");
  card.className = "card";

  const heading = document.createElement("h3");
  heading.textContent = title;
  card.appendChild(heading);

  return card;
}

function createTreeList(treeObject) {
  const entries = Object.entries(treeObject || {});
  if (entries.length === 0) {
    return null;
  }

  const list = document.createElement("ul");
  list.className = "tree";

  for (const [node, children] of entries) {
    const item = document.createElement("li");
    item.textContent = node;

    const childTree = createTreeList(children);
    if (childTree) {
      item.appendChild(childTree);
    }

    list.appendChild(item);
  }

  return list;
}

function createKeyValueRows(pairs) {
  const dl = document.createElement("dl");
  dl.className = "kv";

  for (const [label, value] of pairs) {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    dl.appendChild(dt);
    dl.appendChild(dd);
  }

  return dl;
}

function createStringList(values) {
  if (!values || values.length === 0) {
    const empty = document.createElement("p");
    empty.className = "tree-root";
    empty.textContent = "None";
    return empty;
  }

  const list = document.createElement("ul");
  list.className = "list";

  for (const item of values) {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  }

  return list;
}

function renderResponse(data) {
  responseRoot.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "response-grid";

  const identityCard = createCard("Identity");
  identityCard.appendChild(
    createKeyValueRows([
      ["user_id", data.user_id || ""],
      ["email_id", data.email_id || ""],
      ["college_roll_number", data.college_roll_number || ""]
    ])
  );
  grid.appendChild(identityCard);

  const summaryCard = createCard("Summary");
  summaryCard.appendChild(
    createKeyValueRows([
      ["total_trees", String(data.summary?.total_trees ?? 0)],
      ["total_cycles", String(data.summary?.total_cycles ?? 0)],
      ["largest_tree_root", data.summary?.largest_tree_root ?? ""]
    ])
  );
  grid.appendChild(summaryCard);

  const invalidCard = createCard("Invalid Entries");
  invalidCard.appendChild(createStringList(data.invalid_entries));
  grid.appendChild(invalidCard);

  const duplicateCard = createCard("Duplicate Edges");
  duplicateCard.appendChild(createStringList(data.duplicate_edges));
  grid.appendChild(duplicateCard);

  const hierarchies = Array.isArray(data.hierarchies) ? data.hierarchies : [];
  hierarchies.forEach((hierarchy, index) => {
    const card = createCard(`Hierarchy ${index + 1}`);

    const badge = document.createElement("span");
    badge.className = `badge ${hierarchy.has_cycle ? "badge-cycle" : "badge-tree"}`;
    badge.textContent = hierarchy.has_cycle ? "Cycle" : "Tree";
    card.appendChild(badge);

    const rootLabel = document.createElement("p");
    rootLabel.className = "tree-root";
    rootLabel.textContent = `root: ${hierarchy.root}`;
    card.appendChild(rootLabel);

    if (!hierarchy.has_cycle) {
      const depthLabel = document.createElement("p");
      depthLabel.className = "tree-root";
      depthLabel.textContent = `depth: ${hierarchy.depth}`;
      card.appendChild(depthLabel);
    }

    if (hierarchy.has_cycle) {
      const cycleMessage = document.createElement("p");
      cycleMessage.className = "tree-root";
      cycleMessage.textContent = "Cycle detected in this component. Tree output is empty.";
      card.appendChild(cycleMessage);
    } else {
      const treeElement = createTreeList(hierarchy.tree);
      if (treeElement) {
        card.appendChild(treeElement);
      }
    }

    grid.appendChild(card);
  });

  const rawCard = createCard("Raw JSON");
  const rawPre = document.createElement("pre");
  rawPre.className = "raw-json";
  rawPre.textContent = JSON.stringify(data, null, 2);
  rawCard.appendChild(rawPre);
  grid.appendChild(rawCard);

  responseRoot.appendChild(grid);
}

async function handleSubmit() {
  clearError();

  let data;
  try {
    data = parseInput(edgesInput.value);
  } catch (error) {
    showError(error.message);
    return;
  }

  submitButton.disabled = true;
  setRequestState("Sending request...");

  try {
    const response = await fetch("/bfhl", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ data })
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(payload.error || "Request failed.");
    }

    renderResponse(payload);
    setRequestState("Success");
  } catch (error) {
    showError(error.message || "Unable to reach /bfhl endpoint.");
    setRequestState("Failed");
  } finally {
    submitButton.disabled = false;
  }
}
