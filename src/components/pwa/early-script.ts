/** Inline head script: runs before hydration so the browser's early install offer isn't lost. */
export const INSTALL_EARLY_SCRIPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__bip=e});addEventListener("appinstalled",function(){window.__bip=null})`;
