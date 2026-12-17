import {createRenderer} from "./renderer.js";

let draw;
self.onmessage = ({data}) => {
  try {
    if (data.surface) {
      data.surface.addEventListener("webglcontextlost", () => self.postMessage("failed"));
      draw = createRenderer(data.surface);
      return;
    }
    draw(data);
    self.postMessage("drawn");
  } catch {
    self.postMessage("failed");
  }
};
