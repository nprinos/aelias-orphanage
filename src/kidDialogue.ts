import type { KidProfile, NeedType, Personality } from "./game";

type LineSet = Record<NeedType | "none" | "asleep" | "thanks", string>;

/**
 * Need x personality dialogue lines, written in a warm Baby-Sitters Club voice.
 * "none" is the friendly fallback when a kid has no active need.
 */
export const KID_LINES: Record<Personality, LineSet> = {
  happy: {
    home: "Hi! I'm so excited to be here! Do you have a cozy little spot I can call home?",
    hungry: "My tummy just did a tiny squeak! A yummy snack in the kitchen would make me so happy!",
    play: "Yay! Can we build the tallest block tower in the playroom together?",
    bathroom: "I need to wash my hands and use the bathroom, please! I'll be super quick!",
    story: "Ooh, I love stories! Can we read a book with animals in the library?",
    sleep: "*Yawn*... I'm ready for my cozy bed. Will you tuck me in?",
    none: "Thank you so much, Aelia! I feel so happy here with you!",
    asleep: "Zzz... sweet dreams and happy wishes.",
    thanks: "Yay, thank you so much, Aelia! You're the nicest!",
  },
  shy: {
    home: "Um... hi. I hope it's okay... could I maybe have a little home here with you?",
    hungry: "Excuse me... my tummy is rumbling a little. Could I have a snack, please?",
    play: "Would it be okay if... maybe we played with the blocks together?",
    bathroom: "Um... could you show me where the bathroom is, please?",
    story: "I... I'd really like to hear a quiet story in the library, if that's okay.",
    sleep: "I'm getting sleepy... could you tuck me in, please?",
    none: "Thank you for being so nice to me. I like it here.",
    asleep: "Zzz...",
    thanks: "Thank you... that was really kind of you.",
  },
  curious: {
    home: "Hi there! Is this where kids like me get to live? I'd love a cozy home to explore!",
    hungry: "Ooh, what's cooking? Is there a tasty snack waiting in the kitchen?",
    play: "I wonder how high a block tower can go! Want to find out in the playroom?",
    bathroom: "Where's the bathroom in this big house? I'd like to wash up!",
    story: "What books do you have in the library? Can we read one and find out what happens?",
    sleep: "Do the stars come out at bedtime? I'm sleepy... will you tuck me in?",
    none: "This place is full of interesting things! Thanks for showing me around, Aelia.",
    asleep: "Zzz... dreaming of new discoveries.",
    thanks: "Wow, thank you! That was great!",
  },
  playful: {
    home: "Hey! Race you inside! I can't wait to find a fun, cozy home here!",
    hungry: "Snack attack! My tummy is growling like a little lion. To the kitchen?",
    play: "Tag, you're it! Let's go play in the playroom, quick, quick!",
    bathroom: "Oops, I need the bathroom! Last one there is a rotten egg!",
    story: "Story time, story time! Can we read the silliest book in the library?",
    sleep: "*Yawn*... even wiggly kids get sleepy. Tuck me in?",
    none: "Whee! I'm having so much fun here. Thanks, Aelia!",
    asleep: "Zzz... still smiling in my sleep.",
    thanks: "Woohoo! Thanks a bunch, Aelia!",
  },
  calm: {
    home: "Hello. It's nice and peaceful here. I'd love a cozy little home to rest in.",
    hungry: "I think I'm getting a little hungry. A snack in the kitchen would be lovely.",
    play: "I'd enjoy building something quietly in the playroom, if you'd like to join me.",
    bathroom: "I'd like to wash my hands and visit the bathroom, please.",
    story: "A calm story in the library would be lovely right now.",
    sleep: "The day is winding down. I'm ready for bed. Will you tuck me in?",
    none: "Everything feels just right. Thank you for taking care of me, Aelia.",
    asleep: "Zzz... peaceful dreams.",
    thanks: "Thank you, Aelia. That was just what I needed.",
  },
};


/**
 * Three preset friendly lines per personality for when a kid has NO active need.
 * One is picked at random on each tap (never the same line twice in a row).
 */
export const KID_IDLE_LINES: Record<Personality, [string, string, string]> = {
  happy: [
    "Thank you so much, Aelia! I feel so happy here with you!",
    "Today is such a lovely day! I can't stop smiling!",
    "I love my new home! Want to see my favorite doll later?",
  ],
  shy: [
    "Thank you for being so nice to me. I like it here.",
    "Um... hi, Aelia. I'm glad you're here.",
    "Maybe... we could sit together for a little while?",
  ],
  curious: [
    "This place is full of interesting things! Thanks for showing me around, Aelia.",
    "I wonder what's behind that door? There's so much to discover!",
    "Did you know butterflies taste with their feet? I just learned that!",
  ],
  playful: [
    "Whee! I'm having so much fun here. Thanks, Aelia!",
    "Guess what? I can hop on one foot all the way across the room!",
    "Knock, knock! Who's there? Just me, being silly!",
  ],
  calm: [
    "Everything feels just right. Thank you for taking care of me, Aelia.",
    "It's so peaceful here. I like listening to the quiet.",
    "I'm happy just being here with you, Aelia.",
  ],
};

/**
 * 11:30 PM+ missed-bedtime lines: shown when the kid (not the sad-face bubble) is tapped after 11:30 PM
 * while still not tucked in. One per personality, in that kid's own voice. Text only (zero voiceovers).
 */
export const KID_MISSED_BEDTIME_LINES: Record<Personality, string> = {
  happy: "*Yawn*... I waited up for you, Aelia, but it got so late. I didn't get tucked in tonight...",
  shy: "Um... I waited for you to tuck me in, but... it took too long. It's okay... *yawn*...",
  curious: "*Yawn*... I kept wondering when you'd come tuck me in. I guess it got too late tonight...",
  playful: "Aww, Aelia! I stayed up and stayed up, but bedtime zoomed right past. No tuck-in for me... *yawn*",
  calm: "*Yawn*... I waited quietly, but bedtime passed before you tucked me in. Maybe tomorrow night.",
};

export function kidMissedBedtimeLine(kid: Pick<KidProfile, "personality">): string {
  const personality: Personality = kid.personality in KID_MISSED_BEDTIME_LINES ? kid.personality : "happy";
  return KID_MISSED_BEDTIME_LINES[personality];
}

const lastIdleIndex = new Map<string, number>();

export function kidIdleLine(kid: Pick<KidProfile, "personality"> & { id?: string }): string {
  const personality: Personality = kid.personality in KID_IDLE_LINES ? kid.personality : "happy";
  const lines = KID_IDLE_LINES[personality];
  const key = kid.id ?? personality;
  const prev = lastIdleIndex.get(key);
  const choices = [0, 1, 2].filter((i) => i !== prev);
  const pick = choices[Math.floor(Math.random() * choices.length)];
  lastIdleIndex.set(key, pick);
  return lines[pick];
}

export type KidLineKind = NeedType | "none" | "asleep" | "thanks";

export function kidLine(
  kid: Pick<KidProfile, "personality">,
  need: NeedType | null,
  kind?: "asleep" | "thanks",
): string {
  const personality: Personality = kid.personality in KID_LINES ? kid.personality : "happy";
  const key: KidLineKind = kind ?? need ?? "none";
  return KID_LINES[personality][key];
}
