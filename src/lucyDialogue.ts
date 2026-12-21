export const LUCY_DIALOGUE = {
  arrival: "Hi! I'm Lucy! Do you like my yellow shoes? This house smells like cookies!",
  hungry: "My tummy did a tiny squeak! Could we have a snack in the kitchen?",
  play: "Can we build the tallest block tower in the playroom together?",
  bathroom: "I need to wash my hands and use the bathroom, please!",
  story: "Ooh, can we read a book with animals in the library?",
  sleepy: "*Yawn*... I'm ready for my cozy bed. Will you tuck me in?",
  happy_thank_you: "Thank you so much, Aelia! You're the nicest!",
} as const;

export type DialogueKey = keyof typeof LUCY_DIALOGUE;
