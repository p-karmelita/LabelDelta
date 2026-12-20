// In-memory stand-ins for Forge KVS and the Jira REST API, for tests.

export const beginsWith = (value) => ({ condition: "BEGINS_WITH", values: [value] });

/** Behaves like @forge/kvs for get, set, delete, and prefix queries with paging. */
export function fakeKvs() {
  const data = new Map();
  const clone = (value) => (value === undefined ? undefined : structuredClone(value));
  return {
    data,
    get: async (key) => clone(data.get(key)),
    set: async (key, value) => void data.set(key, clone(value)),
    delete: async (key) => void data.delete(key),
    query() {
      const options = { prefix: "", limit: 10, cursor: 0 };
      const builder = {
        where(_property, condition) {
          options.prefix = condition.values[0];
          return builder;
        },
        limit(limit) {
          options.limit = limit;
          return builder;
        },
        cursor(cursor) {
          options.cursor = Number(cursor);
          return builder;
        },
        async getMany() {
          const keys = [...data.keys()].filter((key) => key.startsWith(options.prefix)).sort();
          const page = keys.slice(options.cursor, options.cursor + options.limit);
          const next = options.cursor + options.limit;
          return {
            results: page.map((key) => ({ key, value: clone(data.get(key)) })),
            nextCursor: next < keys.length ? String(next) : undefined,
          };
        },
      };
      return builder;
    },
  };
}

const PROPERTY = "labeldelta.placement";
const answer = (status, body) => ({
  status,
  ok: status >= 200 && status < 300,
  json: async () => body,
});

/**
 * A Jira site with projects and work items, reachable through `client.requestJira`.
 * `issues` maps a key to { summary, projectId, placement }.
 */
export function fakeJira({ projects = {}, issues = {} } = {}) {
  const calls = [];
  const projectOf = (issue) => ({ id: issue.projectId, key: projects[issue.projectId] });

  async function requestJira(route, options = {}) {
    const url = new URL(route.value, "https://jira.test");
    const method = options.method || "GET";
    calls.push(`${method} ${url.pathname}`);
    const parts = url.pathname.split("/").filter(Boolean).slice(3).map(decodeURIComponent);

    if (parts[0] === "issue" && parts.length === 2 && method === "GET") {
      const key = Object.keys(issues).find((key) =>
        key === parts[1] || issues[key].id === parts[1]);
      const issue = issues[key];
      if (!issue) return answer(404, {});
      return answer(200, {
        key,
        id: issue.id,
        fields: { summary: issue.summary, project: projectOf(issue) },
        properties: issue.placement === undefined ? {} : { [PROPERTY]: issue.placement },
      });
    }
    if (parts[0] === "issue" && parts[2] === "properties" && parts[3] === PROPERTY) {
      const issue = issues[parts[1]];
      if (!issue) return answer(404, {});
      if (method === "PUT") {
        issue.placement = JSON.parse(options.body);
        return answer(200, {});
      }
      if (method === "DELETE") {
        if (issue.placement === undefined) return answer(404, {});
        delete issue.placement;
        return answer(204, {});
      }
    }
    if (parts[0] === "project" && method === "GET") {
      const id = projects[parts[1]]
        ? parts[1]
        : Object.keys(projects).find((candidate) => projects[candidate] === parts[1]);
      if (!id) return answer(404, {});
      return answer(200, { id, key: projects[id], name: projects[id] });
    }
    if (parts[0] === "search" && parts[1] === "jql" && method === "POST") {
      const projectId = /project = (\d+)/.exec(JSON.parse(options.body).jql)[1];
      const found = Object.entries(issues)
        .filter(([, issue]) => issue.projectId === projectId && issue.placement !== undefined)
        .map(([key, issue]) => ({
          key,
          fields: { summary: issue.summary, status: { name: "To Do" } },
          properties: { [PROPERTY]: issue.placement },
        }));
      return answer(200, { issues: found });
    }
    throw new Error(`fakeJira has no route for ${method} ${url.pathname}`);
  }

  return { calls, issues, requestJira };
}
