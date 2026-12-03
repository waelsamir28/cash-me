/**
 * SIP bridge: the renderer (Next.js page) can ask the shell to replay the
 * welcome tour. Nothing else is exposed — keep this surface minimal.
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("cashmeDesktop", {
  isDesktop: true,
  replayTour: (images) => ipcRenderer.invoke("cashme:replay-tour", images),
});
