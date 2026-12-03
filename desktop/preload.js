/**
 * SIP bridge: the renderer (Next.js page) can ask the shell to replay the
 * welcome tour. Nothing else is exposed — keep this surface minimal.
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("cashmeDesktop", {
  isDesktop: true,
  replayTour: (images) => ipcRenderer.invoke("cashme:replay-tour", images),
  // فتح كاميرا الموبايل في نافذة مستقلة (الموبايل يرسل المسح عبر BroadcastChannel).
  openPhoneScan: () => ipcRenderer.invoke("cashme:phone-scan"),
  // عنوان الخادم على شبكة المحلية (أو "" إن لم يتوفر) — لرمز QR كاميرا الموبايل.
  serverUrl: () => ipcRenderer.invoke("cashme:server-url"),
  // جسر التحديث التلقائي: إشعار بالإصدارات الجديدة + تنزيل وتثبيت التحديث.
  updateApi: {
    onAvailable: (callback) => {
      const listener = (_event, info) => callback(info);
      ipcRenderer.on("update:available", listener);
      return () => ipcRenderer.removeListener("update:available", listener);
    },
    install: () => ipcRenderer.send("update:install"),
    check: () => ipcRenderer.send("update:check"),
  },
});
