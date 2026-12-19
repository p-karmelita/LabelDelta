import { invoke } from "@forge/bridge";

/**
 * Calls a resolver. Resolvers answer { ok, data } or { ok: false, error },
 * where `error` is a message written for the person using the app.
 */
export async function call(name, payload) {
  let result;
  try {
    result = await invoke(name, payload);
  } catch (error) {
    console.error(`${name} failed`, error);
    throw new Error("LabelDelta could not complete the request. Try again.");
  }
  if (!result?.ok) {
    throw new Error(result?.error || "LabelDelta could not complete the request. Try again.");
  }
  return result.data;
}

export const channelOptions = (meta) =>
  meta.channels.map((channel) => ({ label: channel, value: channel }));

/** Country options, plus any code already in use that the list does not have. */
export function countryOptions(meta, inUse = []) {
  const options = meta.countries.map(({ code, name }) => ({
    label: `${name} (${code})`,
    value: code,
  }));
  for (const code of inUse) {
    if (code && code !== meta.world && !options.some((option) => option.value === code)) {
      options.push({ label: code, value: code });
    }
  }
  return options;
}

export const territoryOptions = (meta) => [
  { label: "Worldwide", value: meta.world },
  ...countryOptions(meta),
];

export const pick = (options, value) =>
  options.find((option) => option.value === value) || null;
