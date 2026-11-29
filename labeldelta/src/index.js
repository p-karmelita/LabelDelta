import Resolver from "@forge/resolver";

const resolver = new Resolver();

resolver.define("getStatus", () => {
  return {
    ok: true,
    stage: 0,
    message: "Resolver is running.",
  };
});

export const handler = resolver.getDefinitions();
