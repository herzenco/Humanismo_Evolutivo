import { z } from "zod";

const required = (length: number) => z.string().trim().min(1).max(length);
const optional = (length: number) => z.string().trim().max(length).optional();

function httpsUrl(value: string) {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
}

const cover = required(2048).refine(value =>
  /^\/(?!\/)[A-Za-z0-9/_%.?=&-]+$/.test(value) || httpsUrl(value),
);

export const eventPayload = z.object({
  title: required(200),
  titleEn: optional(200),
  description: required(8000),
  descriptionEn: optional(8000),
  category: required(100),
  date: z.iso.date(),
  endDate: z.iso.date().optional(),
  location: required(200),
  imageUrl: cover,
  imageAlt: optional(200),
  registrationUrl: required(2048).refine(httpsUrl).optional(),
}).strict().refine(event => !event.endDate || event.endDate >= event.date, {
  path: ["endDate"],
  message: "La fecha de fin debe ser igual o posterior a la de inicio.",
});

export type EventPayload = z.infer<typeof eventPayload>;
