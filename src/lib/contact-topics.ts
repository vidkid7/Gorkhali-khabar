export const contactTopics = {
  general: { ne: "सामान्य जिज्ञासा", en: "General enquiry" },
  tip: { ne: "समाचार सुझाव", en: "News tip" },
  correction: { ne: "समाचार सच्याउन", en: "Correction" },
  advertising: { ne: "विज्ञापन र सहकार्य", en: "Advertising and partnerships" },
  permissions: { ne: "सामग्री प्रयोगको अनुमति", en: "Content permissions" },
} as const;

export type ContactTopic = keyof typeof contactTopics;

export function isContactTopic(value: unknown): value is ContactTopic {
  return typeof value === "string" && Object.hasOwn(contactTopics, value);
}
