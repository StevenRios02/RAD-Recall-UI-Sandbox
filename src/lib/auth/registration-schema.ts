import { z } from "zod";

// Matches the currently reported provider minimum, not final security acceptance.
export const registrationSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(6).max(4096),
}).strict();
