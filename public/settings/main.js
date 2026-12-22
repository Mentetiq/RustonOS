// Загружает WASM-интерфейс Ruston Settings (crates/settings-app) и монтирует его.
import init, { mount_settings } from "./pkg/settings_app.js";

init().then(() => {
  const root = document.getElementById("root");
  if (root) mount_settings(root);
});
