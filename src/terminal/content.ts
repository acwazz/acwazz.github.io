import generated from "./content.generated.json";
import type { Content } from "./types";

export const content = generated as unknown as Content;
export const root = content.root;
