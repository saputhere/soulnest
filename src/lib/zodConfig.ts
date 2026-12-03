import { z } from "zod";

// Turns off Zod's runtime code generation, so the strict Content Security Policy
// never sees an eval-style call. Validation behaves the same, just without the JIT speed-up.
z.config({ jitless: true });