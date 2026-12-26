/**
 * Back navigation for screens and panels.
 *
 * Each open layer (a room, the entry editor, a calendar) owns one entry in the
 * WebView's history. The back button pops that entry and the top layer
 * closes: on Android, MainActivity steps the WebView back through its history,
 * and in a browser it is the browser's own back button. With nothing open
 * there is no entry left to pop, so Android does its default and leaves the
 * app.
 *
 * A layer closed from the UI (a Save or Cancel tap) removes its own entry, so
 * back never needs an extra press.
 */

interface Layer {
  close: () => void;
  open: boolean;
}

/** Open layers, bottom first. `layers.length` matches the history depth we pushed. */
const layers: Layer[] = [];
let queuedPops = 0;

function depthOf(state: unknown): number {
  const depth = (state as { ledgerDepth?: unknown } | null)?.ledgerDepth;
  return typeof depth === "number" ? depth : 0;
}

/**
 * Step history back `count` entries after the current tap or key press has
 * been handled, as one step: several layers can close in the same render, and
 * a layer that opens in the same tap (one editor replacing another) takes over
 * an entry instead (see openLayer). Not sooner: Chrome aims a step back at
 * where history stood when it was asked, so a step issued before that
 * layer's entry is added would land one entry too far back and close it.
 */
function queuePop(count: number): void {
  if (queuedPops === 0) {
    window.setTimeout(() => {
      const n = queuedPops;
      queuedPops = 0;
      if (n > 0) window.history.go(-n); // go(0) would reload the page
    }, 0);
  }
  queuedPops += count;
}

/** Remove the entries of layers that have closed and are now on top. */
function dropClosedTop(): void {
  let count = 0;
  while (layers.length > 0 && !layers[layers.length - 1].open) {
    layers.pop();
    count++;
  }
  if (count > 0) queuePop(count);
}

// A reload starts on the home screen, but history can still hold the entries
// of the screens that were open. Step back to the first one so back leaves
// the app from home, as it should.
const staleDepth = depthOf(window.history.state);
if (staleDepth > 0) window.history.go(-staleDepth);

window.addEventListener("popstate", (event) => {
  // Close the layers above the entry we landed on: the top one after a back
  // press, none after one of our own steps back.
  const depth = depthOf(event.state);
  while (layers.length > depth) {
    const layer = layers.pop()!;
    if (layer.open) {
      layer.open = false;
      layer.close();
    }
  }
  dropClosedTop();
});

/**
 * Register an open layer. `close` runs when back is pressed while this layer
 * is on top. Call the returned function when the layer closes from the UI.
 */
export function openLayer(close: () => void): () => void {
  const layer: Layer = { close, open: true };
  layers.push(layer);
  if (queuedPops > 0) {
    // A layer closed in this same tap: take over its entry rather than stepping back and adding one.
    queuedPops--;
    window.history.replaceState({ ledgerDepth: layers.length }, "");
  } else {
    window.history.pushState({ ledgerDepth: layers.length }, "");
  }
  return () => {
    if (!layer.open) return; // already closed by back
    layer.open = false;
    dropClosedTop();
  };
}
