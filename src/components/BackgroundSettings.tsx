"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { usePos } from "./store";

const tourLabels = ["شاشة البيع", "الفواتير", "التقارير", "النسخ الاحتياطي", "شاشة البداية"];

export function BackgroundSettings() {
  const { settings, updateSettings, notify } = usePos();
  const images = settings.appearance.tourImages ?? [];

  function setImage(target: "homeBackground" | "loginBackground" | number, value: string) {
    updateSettings((current) => {
      const appearance = { ...current.appearance };
      if (typeof target === "number") {
        const updated = Array.from({ length: 5 }, (_, index) => appearance.tourImages?.[index] ?? "");
        updated[target] = value;
        appearance.tourImages = updated;
      } else {
        appearance[target] = value;
      }
      return { ...current, appearance };
    });
  }

  function upload(target: "homeBackground" | "loginBackground" | number, file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 800_000) {
      notify("اختر صورة PNG أو JPG أو WebP بحجم لا يزيد عن 800 كيلوبايت", "error");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => notify("تعذر قراءة الصورة", "error");
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImage(target, reader.result);
        notify("تم تحديث الصورة — جارٍ حفظ الإعدادات");
      }
    };
    reader.readAsDataURL(file);
  }

  const imageControl = (label: string, target: "homeBackground" | "loginBackground" | number, value: string) => (
    <div className="background-choice" key={label}>
      <div className="background-choice-preview" style={value ? { backgroundImage: `url("${value}")` } : undefined}>
        {!value && <span>الصورة الأصلية</span>}
      </div>
      <strong>{label}</strong>
      <div className="background-choice-actions">
        <label className="secondary-button small background-upload"><ImagePlus size={15} />اختيار صورة<input aria-label={`اختيار صورة ${label}`} type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { upload(target, event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
        {value && <button type="button" className="secondary-button small" onClick={() => setImage(target, "")}><Trash2 size={15} />استعادة الأصل</button>}
      </div>
    </div>
  );

  return <div className="settings-card background-settings">
    <h3>صور الخلفيات والجولة التعريفية</h3>
    <p className="settings-note">اختر صورك لكل شاشة على حدة، أو استعد الصورة الأصلية. PNG أو JPG أو WebP، حتى 800 كيلوبايت للصورة. صور الجولة تظهر عند إعادة تشغيلها داخل نسخة ويندوز.</p>
    <div className="background-choice-grid">
      {imageControl("خلفية الرئيسية", "homeBackground", settings.appearance.homeBackground)}
      {imageControl("خلفية شاشة الدخول", "loginBackground", settings.appearance.loginBackground)}
      {tourLabels.map((label, index) => imageControl(`الجولة: ${label}`, index, images[index] ?? ""))}
    </div>
  </div>;
}
