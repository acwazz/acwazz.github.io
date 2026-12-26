import { render } from "solid-js/web";
import { App } from "./App";

const favicon = document.createElement("link");
favicon.rel = "icon";
favicon.type = "image/png";
favicon.href = "/imgs/favicon.png";
document.head.appendChild(favicon);

render(() => <App />, document.getElementById("root")!);
