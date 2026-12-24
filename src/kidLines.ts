import type { KidProfile, NeedType, Personality } from "./game";

/**
 * Character-driven lines for every kid.
 * Each personality has its own voice across arrival ("home"), every need, idle, asleep, and thank-you.
 */
export const KID_LINES: Record<Personality, Record<NeedType | "none" | "asleep" | "thanks", string>> = {
  happy: {
    home: "Hi, Aelia! I'm so excited to be here! I'm looking for a warm, happy home!",
    hungry: "Mmm, my tummy just rumbled! Could we head to the kitchen for a yummy snack?",
    play: "Yay, playtime! Can we go to the playroom and build something awesome together?",
    bathroom: "Excuse me, Aelia! Could you take me to the bathroom real quick?",
    story: "Ooh, I'd love a story right now! Could we read a book in the library?",
    sleep: "What a wonderful day! I'm getting sleepy... will you tuck me into bed?",
    none: "Thank you so much, Aelia! I feel so happy here with you!",
    asleep: "Zzz... sweet dreams!",
    thanks: "Yay! Thank you so much, Aelia!",
  },
  shy: {
    home: "Um... hello, Aelia. Do you think there's a quiet little spot for me here?",
    hungry: "Um... I'm a little bit hungry. Could we maybe go to the kitchen?",
    play: "If you're not too busy... could we play quietly in the playroom?",
    bathroom: "Excuse me... I need the bathroom, please.",
    story: "A gentle story in the library sounds really nice right now...",
    sleep: "I'm feeling tired... could you tuck me in, please?",
    none: "Thank you for being so nice to me. I like it here.",
    asleep: "Zzz...",
    thanks: "Thank you, Aelia...",
  },
  curious: {
    home: "Whoa, look at this place! Can I stay here and explore every room?",
    hungry: "I wonder what's cooking in the kitchen? My stomach says it's snack time!",
    play: "I bet the playroom has cool toys to figure out! Let's go check!",
    bathroom: "Quick pit stop! I need the bathroom before I explore any more.",
    story: "Ooh, do you have a book with mysteries or animals in the library?",
    sleep: "Even explorers need sleep... will you tuck me in so I can dream of adventures?",
    none: "This place is full of interesting things! Thanks for showing me around, Aelia.",
    asleep: "Zzz... dreaming of treasure maps...",
    thanks: "Cool! Thanks, Aelia!",
  },
  playful: {
    home: "Hiya, Aelia! Bet I can make this orphanage the funnest home ever!",
    hungry: "Race you to the kitchen! My tummy is growling like a bear!",
    play: "Playroom time! Let's stack the blocks as tall as the ceiling!",
    bathroom: "Whoa, gotta dash to the bathroom! Be right back!",
    story: "Tell me a silly story in the library! Do the funny voices too!",
    sleep: "Okay, okay, I'm yawning... tuck me in before I bounce off the bed!",
    none: "Whee! I'm having so much fun here. Thanks, Aelia!",
    asleep: "Zzz... giggling in my sleep...",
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
  excited: {
    home: "WHOA!! Hi, Aelia! This place is SO cool! Can I move in right now?! Vroom vroom!",
    hungry: "Fuel stop! My tummy is zooming on empty — let's race to the kitchen for a snack!",
    play: "YES!! Playroom time!! Let's build the fastest race track ever!",
    bathroom: "Pit stop!! Gotta zoom to the bathroom super fast, Aelia!",
    story: "Ooh, ooh! Let's go to the library! Do you have a super awesome book about race cars?!",
    sleep: "Okay, engines powering down... *yawn*... tuck me in so I can recharge for tomorrow!",
    none: "This is the BEST orphanage ever! Thanks, Aelia!!",
    asleep: "Zzz... vroom... vroom...",
    thanks: "AWESOME!! You're the best, Aelia!!",
  },
  mad: {
    home: "Hmph. I'm here, I guess. Don't expect me to smile about it... can I come in or what?",
    hungry: "Ugh, my stomach won't stop growling! Take me to the kitchen already!",
    play: "Fine, I guess I'll go to the playroom. Not because it's fun or anything!",
    bathroom: "Hey! I need the bathroom! Let's go before I get even grumpier!",
    story: "Hmph. Fine, read me a story in the library. Just... don't pick a mushy one!",
    sleep: "I'm NOT tired... okay, maybe a little. Just tuck me in and turn out the light!",
    none: "Hmph. I'm still grumpy. ...Okay, maybe slightly less grumpy.",
    asleep: "Zzz... hmph... zzz...",
    thanks: "Hmph! ...Fine. Thanks, Aelia. Don't tell anyone I said that.",
  },
  sad: {
    home: "Hi, Aelia... I hope it's okay that I came here. I could really use a warm home and a hug...",
    hungry: "My tummy feels a bit empty... could we maybe get a little snack in the kitchen?",
    play: "Maybe playing together in the playroom would cheer me up a little...",
    bathroom: "Um, Aelia... could you walk with me to the bathroom, please?",
    story: "A cozy story in the library might make me feel a bit better... could we go?",
    sleep: "I'm feeling really sleepy and small tonight... will you tuck me in tight, Aelia?",
    none: "Being here with you makes me feel a little less sad, Aelia.",
    asleep: "Zzz... cozy and safe...",
    thanks: "Thank you, Aelia... that really helped my heart feel warmer.",
  },
  bored: {
    home: "Ugh... hi, Aelia. Whatever, I guess this orphanage looks alright. Can I stay?",
    hungry: "Ughhh, I'm starving and there's nothing to do. Kitchen, please?",
    play: "I'm sooo bored... I guess we could go to the playroom, or whatever.",
    bathroom: "Sigh... gotta go to the bathroom. So much effort.",
    story: "Boooored... maybe a book in the library won't totally put me to sleep.",
    sleep: "Ugh, bedtime already? Fine... tuck me in, I guess.",
    none: "Still kinda bored... but hanging out here isn't the worst.",
    asleep: "Zzz... meh... zzz...",
    thanks: "Huh, that was actually pretty okay. Thanks, Aelia.",
  },
  funny: {
    home: "Knock knock! Who's there? Me! Let me in, Aelia — this place needs a chief prankster!",
    hungry: "Quick, to the kitchen! My tummy is telling cheesy jokes — it wants a snack!",
    play: "Playroom time! Watch out, I'm about to build the wobbliest tower in history!",
    bathroom: "Gotta make a royal visit to the throne room! Take me to the bathroom, Aelia!",
    story: "Library time! Let's find a book so funny we'll laugh our socks off!",
    sleep: "Why did the pillow go to bed? Because it was stuffed! Haha... *yawn*... tuck me in, Aelia!",
    none: "Hehe, don't look behind the sofa — just kidding! You're awesome, Aelia!",
    asleep: "Zzz... hehe... banana peel... zzz...",
    thanks: "Haha, ten out of ten service! Thanks, Aelia!",
  },
  stressed: {
    home: "Oh! Hi, Aelia! Did I forget anything? Is my form okay? Please tell me there's a spot for me!",
    hungry: "Oh boy, my tummy is rumbling — what if we miss snack time?! Can we go to the kitchen?",
    play: "I think I need a break in the playroom before my brain gets all tangled up!",
    bathroom: "Oh no, I really need the bathroom! Can we hurry, please, Aelia?",
    story: "A quiet story in the library would really help me calm down right now...",
    sleep: "Whew, today was a lot! Can you tuck me in so I don't miss a single minute of sleep?",
    none: "Deep breath in, deep breath out... okay, everything is under control!",
    asleep: "Zzz... finally relaxing... zzz...",
    thanks: "Phew!! What a relief! Thank you so much, Aelia!",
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
    "Taking a slow breath always makes the day feel cozy.",
  ],
  excited: [
    "ZOOM!! Did you see my cool car shirt, Aelia?! It goes super fast!",
    "This room is AWESOME! What are we gonna do next?!",
    "I have SO much energy today! Everything here is totally turbo!",
  ],
  mad: [
    "Hmph. Don't look at me like that. I'm just standing here.",
    "I definitely do NOT like fun. Not even a tiny bit. ...Stop smiling!",
    "This place isn't terrible, I guess. Just don't make a big deal out of it!",
  ],
  sad: [
    "Thanks for checking on me, Aelia... you're really kind.",
    "I still feel a little gloomy sometimes, but hugs always help.",
    "It's nice not feeling lonely anymore... thank you.",
  ],
  bored: [
    "Ughhh... is anything interesting gonna happen today, or nah?",
    "Bruh, I literally just stared at that wall for like five whole minutes.",
    "Moaning about being bored is honestly my favorite hobby.",
  ],
  funny: [
    "Why did the teddy bear say no to dessert? Because she was already stuffed! LOL!",
    "Psst, Aelia — your shoelace is untied! Haha, made you look!",
    "Warning: giggling around me is totally contagious!",
  ],
  stressed: [
    "Okay, deep breaths... everything is fine, nobody panic, I'm totally calm!",
    "Wait, is it almost bedtime? I just really, really love getting a good nap in!",
    "Please tell me there's no salad hiding in the kitchen... whew, okay, good!",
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
  excited: "*Yawn*... Aw man, my engines ran all the way out of fuel waiting for bedtime! No tuck-in tonight...",
  mad: "Hmph! *Yawn*... You forgot to tuck me in! Now I'm grumpy AND super tired!",
  sad: "*Sniff*... *yawn*... I waited and waited, Aelia, and nobody tucked me in tonight...",
  bored: "Ugh... *yawn*... Waiting for bedtime was the most boring thing ever, and we still missed it...",
  funny: "*Yawn*... Even I'm too sleepy for a joke now, Aelia — bedtime snuck right past us!",
  stressed: "Oh no, oh no... *yawn*... We missed bedtime! Now my whole sleep schedule is ruined!",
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
