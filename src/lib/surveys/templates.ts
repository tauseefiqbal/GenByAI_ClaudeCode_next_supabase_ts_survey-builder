import { createQuestion, newOption } from "./questions";
import type { Question } from "./schema";

const choices = (...labels: string[]) => ({ options: labels.map(newOption) });

export const TEMPLATES = [
  { id: "blank", name: "Blank survey", hint: "Start from nothing", title: "", description: "", build: (): Question[] => [] },
  {
    id: "customer", name: "Customer feedback", hint: "5 questions", title: "Customer feedback",
    description: "Tell us about your experience. It takes about two minutes.",
    build: () => [
      createQuestion("rating", { title: "How satisfied are you overall?", required: true }),
      createQuestion("linear_scale", { title: "How likely are you to recommend us to a friend?" }),
      createQuestion("multiple_choice", { title: "What did you like?", config: choices("Quality", "Service", "Price", "Speed", "Ease of use") }),
      createQuestion("long_text", { title: "What could we do better?" }),
      createQuestion("email", { title: "Your email, if you'd like a reply" }),
    ],
  },
  {
    id: "event", name: "Event feedback", hint: "5 questions", title: "Event feedback",
    description: "Thanks for coming. Help us plan the next one.",
    build: () => [
      createQuestion("rating", { title: "How would you rate the event?", required: true }),
      createQuestion("single_choice", { title: "How did you hear about it?", config: choices("A friend", "Social media", "Email", "Poster or flyer") }),
      createQuestion("yes_no", { title: "Would you come again?", required: true }),
      createQuestion("short_text", { title: "What was the best part?" }),
      createQuestion("long_text", { title: "What should we change next time?" }),
    ],
  },
  {
    id: "team", name: "Team check-in", hint: "4 questions", title: "Team check-in",
    description: "A quick pulse on how work is going.",
    build: () => [
      createQuestion("linear_scale", { title: "How was your week?", required: true, config: { min: 1, max: 5, minLabel: "Rough", maxLabel: "Great" } }),
      createQuestion("single_choice", { title: "How is your workload?", required: true, config: choices("Too light", "About right", "Too heavy") }),
      createQuestion("long_text", { title: "Is anything blocking you?" }),
      createQuestion("long_text", { title: "Who deserves a thank-you this week?" }),
    ],
  },
];
