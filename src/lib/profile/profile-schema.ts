import { z } from "zod";

function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;

  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= days[month - 1];
}

export const expectedExamDateSchema = z.string()
  .length(10)
  .refine(isCalendarDate, "Enter a valid calendar date.");

export const profileCreationSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  expectedExamDate: expectedExamDateSchema.nullable().optional(),
}).strict();

// Editing submits the complete editable profile.
// Clearing a date requires explicit null, never an omitted field.
export const profileUpdateSchema = profileCreationSchema.extend({
  expectedExamDate: expectedExamDateSchema.nullable(),
});

export type ProfileCreationInput = z.infer<typeof profileCreationSchema>;
