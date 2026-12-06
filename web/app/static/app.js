const CHANNEL_LABEL = {
  tv: "TV",
  radio: "Radio",
  vod: "VOD",
  social: "Social",
  theatrical: "Theatrical",
};

const TYPE_LABEL = {
  music: "Music",
  video: "Video",
  still: "Still",
};

const PRESETS = {
  covered: { title: "Midnight Harbour", country: "PL", channel: "radio", broadcast_date: "2026-07-01" },
  territory: { title: "Midnight Harbour", country: "US", channel: "radio", broadcast_date: "2026-07-01" },
  expired: { title: "Archive Portrait 1974", country: "FR", channel: "theatrical", broadcast_date: "2026-03-01" },
};

const state = { meta: null, catalog: [] };
const assetForm = document.getElementById("asset-form");
const assetSubmit = document.getElementById("asset-submit");
const assetCancel = document.getElementById("asset-cancel");
let editingAssetId = null;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatError(body) {
  if (!body) return "Request failed.";
  if (typeof body.detail === "string") return body.detail;
  if (Array.isArray(body.detail)) {
    return body.detail.map((item) => item.msg || "Invalid value.").join(" ");
  }
  return "Request failed.";
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(formatError(body));
  return body;
}

function showFormError(form, message) {
  const node = form.querySelector("[data-error]");
  node.hidden = !message;
  node.textContent = message || "";
}

function checkedValues(container) {
  return [...container.querySelectorAll("input:checked")].map((input) => input.value);
}

function fillSelect(select, options, selected) {
  select.innerHTML = options
    .map((option) => {
      const value = option.value;
      const label = option.label;
      const isSelected = value === selected ? " selected" : "";
      return `<option value="${escapeHtml(value)}"${isSelected}>${escapeHtml(label)}</option>`;
    })
    .join("");
}

function assetOptions(selected) {
  return state.catalog.map((asset) => ({
    value: String(asset.id),
    label: asset.title,
    selected: String(asset.id) === String(selected),
  }));
}

function renderChoices() {
  const territories = document.getElementById("territory-choices");
  const channels = document.getElementById("channel-choices");
  territories.innerHTML = state.meta.territories
    .map(
      (code) =>
        `<label><input type="checkbox" value="${escapeHtml(code)}"${code === "PL" ? " checked" : ""}> ${escapeHtml(code)}</label>`,
    )
    .join("");
  channels.innerHTML = state.meta.channels
    .map(
      (channel) =>
        `<label><input type="checkbox" value="${escapeHtml(channel)}"${channel === "radio" ? " checked" : ""}> ${escapeHtml(CHANNEL_LABEL[channel] || channel)}</label>`,
    )
    .join("");
  fillSelect(
    document.getElementById("asset-type"),
    state.meta.asset_types.map((type) => ({ value: type, label: TYPE_LABEL[type] || type })),
  );
  fillSelect(
    document.getElementById("check-country"),
    state.meta.territories
      .filter((code) => code !== "WORLD")
      .map((code) => ({ value: code, label: code })),
    "PL",
  );
  fillSelect(
    document.getElementById("check-channel"),
    state.meta.channels.map((channel) => ({
      value: channel,
      label: CHANNEL_LABEL[channel] || channel,
    })),
    "radio",
  );
}

function renderCatalog() {
  const root = document.getElementById("catalog");
  const grantAsset = document.getElementById("grant-asset");
  const checkAsset = document.getElementById("check-asset");
  const previousGrant = grantAsset.value;
  const previousCheck = checkAsset.value;

  if (!state.catalog.length) {
    root.innerHTML = '<p class="empty">The catalog is empty. Add an asset to start a check.</p>';
  } else {
    root.innerHTML = state.catalog
      .map((asset) => {
        const grants = asset.grants.length
          ? `<div class="grants">${asset.grants.map(renderGrant).join("")}</div>`
          : '<p class="empty">No grant on file.</p>';
        return `<article class="asset">
          <div class="asset-head">
            <div>
              <h3>${escapeHtml(asset.title)}</h3>
              <p class="grant-meta">${escapeHtml(asset.rights_holder)}</p>
            </div>
            <div>
              <span class="kind">${escapeHtml(TYPE_LABEL[asset.asset_type] || asset.asset_type)}</span>
              <button class="text-button" type="button" data-edit-asset="${asset.id}">Edit</button>
              <button class="text-button" type="button" data-delete-asset="${asset.id}">Remove</button>
            </div>
          </div>
          ${grants}
        </article>`;
      })
      .join("");
  }

  const options = assetOptions();
  fillSelect(grantAsset, options, previousGrant || options[0]?.value);
  fillSelect(checkAsset, options, previousCheck || options[0]?.value);
  for (const button of document.querySelectorAll("[data-preset]")) {
    button.hidden = !state.catalog.some((asset) => asset.title === PRESETS[button.dataset.preset].title);
  }
}

function renderGrant(grant) {
  const places = grant.territories.join(", ");
  const channels = grant.channels.map((channel) => CHANNEL_LABEL[channel] || channel).join(", ");
  return `<article class="grant">
    <div class="grant-head">
      <h4>${escapeHtml(grant.licensee)}</h4>
      <button class="text-button" type="button" data-delete-grant="${grant.id}">Remove</button>
    </div>
    <p class="grant-meta">${escapeHtml(places)} · ${escapeHtml(channels)}</p>
    <p class="grant-meta">${escapeHtml(grant.starts_on)} – ${escapeHtml(grant.ends_on)}</p>
  </article>`;
}

function renderVerdict(result) {
  const box = document.getElementById("verdict");
  const title = result.verdict === "covered" ? "Covered" : "Not covered";
  const gaps = result.gaps
    .map((gap) => {
      const reasons = gap.reasons
        .map((reason) => state.meta.reason_text[reason] || reason)
        .join(" ");
      return `<li>${escapeHtml(gap.licensee)}: ${escapeHtml(reasons)}</li>`;
    })
    .join("");
  const gapList = gaps ? `<ul>${gaps}</ul>` : "";
  box.className = `verdict ${result.verdict}`;
  box.innerHTML = `<strong>${title}</strong><p>${escapeHtml(result.summary)}</p>${gapList}`;
}

async function loadCatalog() {
  state.catalog = await api("/api/catalog");
  renderCatalog();
  showCatalogError("");
}

function showCatalogError(message) {
  const catalogError = document.getElementById("catalog-error");
  catalogError.hidden = !message;
  catalogError.textContent = message;
}

async function boot() {
  try {
    state.meta = await api("/api/meta");
    renderChoices();
    await loadCatalog();
  } catch (error) {
    showCatalogError(error.message || "The API did not respond.");
  }
}

function setAssetForm(asset) {
  editingAssetId = asset?.id ?? null;
  assetForm.reset();
  showFormError(assetForm, "");
  document.getElementById("asset-form-title").textContent = asset ? "Edit asset" : "Add an asset";
  assetSubmit.textContent = asset ? "Save changes" : "Add asset";
  assetCancel.hidden = !asset;
  if (asset) {
    assetForm.elements.title.value = asset.title;
    assetForm.elements.asset_type.value = asset.asset_type;
    assetForm.elements.rights_holder.value = asset.rights_holder;
    assetForm.elements.title.focus();
  }
}

assetCancel.addEventListener("click", () => {
  const assetId = editingAssetId;
  setAssetForm(null);
  document.querySelector(`[data-edit-asset="${assetId}"]`)?.focus();
});

assetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (assetSubmit.disabled) return;
  showFormError(assetForm, "");
  const data = new FormData(assetForm);
  const assetId = editingAssetId;
  assetSubmit.disabled = true;
  assetCancel.disabled = true;
  let saved = false;
  try {
    await api(assetId === null ? "/api/assets" : `/api/assets/${assetId}`, {
      method: assetId === null ? "POST" : "PUT",
      body: JSON.stringify({
        title: data.get("title"),
        asset_type: data.get("asset_type"),
        rights_holder: data.get("rights_holder"),
      }),
    });
    saved = true;
    setAssetForm(null);
    await loadCatalog();
    if (assetId !== null) document.querySelector(`[data-edit-asset="${assetId}"]`)?.focus();
  } catch (error) {
    if (saved) {
      showCatalogError(`Asset saved. Could not refresh the catalog. ${error.message}`);
    } else {
      showFormError(assetForm, error.message);
    }
  } finally {
    assetSubmit.disabled = false;
    assetCancel.disabled = false;
  }
});

document.getElementById("grant-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  showFormError(form, "");
  const data = new FormData(form);
  const territories = checkedValues(document.getElementById("territory-choices"));
  const channels = checkedValues(document.getElementById("channel-choices"));
  if (!territories.length || !channels.length) {
    showFormError(form, "Pick at least one territory and one channel.");
    return;
  }
  try {
    await api("/api/grants", {
      method: "POST",
      body: JSON.stringify({
        asset_id: Number(data.get("asset_id")),
        licensee: data.get("licensee"),
        territories,
        channels,
        starts_on: data.get("starts_on"),
        ends_on: data.get("ends_on"),
      }),
    });
    form.querySelector("[name=licensee]").value = "";
    await loadCatalog();
  } catch (error) {
    showFormError(form, error.message);
  }
});

document.getElementById("check-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  showFormError(form, "");
  const data = new FormData(form);
  try {
    const result = await api("/api/checks", {
      method: "POST",
      body: JSON.stringify({
        asset_id: Number(data.get("asset_id")),
        country: data.get("country"),
        channel: data.get("channel"),
        broadcast_date: data.get("broadcast_date"),
      }),
    });
    renderVerdict(result);
  } catch (error) {
    showFormError(form, error.message);
  }
});

document.getElementById("catalog").addEventListener("click", async (event) => {
  const editButton = event.target.closest("[data-edit-asset]");
  if (editButton) {
    if (assetSubmit.disabled) return;
    const asset = state.catalog.find((item) => item.id === Number(editButton.dataset.editAsset));
    if (asset) setAssetForm(asset);
    return;
  }

  const assetButton = event.target.closest("[data-delete-asset]");
  const grantButton = event.target.closest("[data-delete-grant]");
  try {
    if (assetButton) {
      const assetId = Number(assetButton.dataset.deleteAsset);
      if (assetId === editingAssetId && assetSubmit.disabled) return;
      await api(`/api/assets/${assetId}`, { method: "DELETE" });
      if (assetId === editingAssetId) setAssetForm(null);
      await loadCatalog();
    } else if (grantButton) {
      await api(`/api/grants/${grantButton.dataset.deleteGrant}`, { method: "DELETE" });
      await loadCatalog();
    }
  } catch (error) {
    showCatalogError(error.message);
  }
});

document.querySelector(".presets").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-preset]");
  if (!button) return;
  const preset = PRESETS[button.dataset.preset];
  const asset = state.catalog.find((item) => item.title === preset.title);
  if (!asset) return;
  const form = document.getElementById("check-form");
  form.elements.asset_id.value = String(asset.id);
  form.elements.country.value = preset.country;
  form.elements.channel.value = preset.channel;
  form.elements.broadcast_date.value = preset.broadcast_date;
  form.requestSubmit();
});

boot();
