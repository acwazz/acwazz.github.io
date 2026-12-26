import { transformAsync } from "@babel/core";
import ts from "@babel/preset-typescript";
import solid from "babel-preset-solid";

export function solidPlugin() {
  return {
    name: "solid",
    setup(build: any) {
      build.onLoad({ filter: /\.(js|ts)x$/ }, async (args: { path: string }) => {
        const { readFile } = await import("node:fs/promises");
        const code = await readFile(args.path, "utf8");
        const result = await transformAsync(code, {
          filename: args.path,
          presets: [[solid, {}], [ts, {}]],
        });
        if (!result?.code) throw new Error(`Solid transform failed for ${args.path}`);
        return { contents: result.code, loader: "js" };
      });
    },
  };
}
