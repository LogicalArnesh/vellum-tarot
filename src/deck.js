/**
 * Rider–Waite–Smith style 78-card deck.
 * Meanings are original short reflections inspired by traditional public associations.
 * Card names and structure of the 1909 RWS deck are used; this is not a copy of any modern guide.
 */

const MAJORS = [
  ["The Fool", 0, "A beginning that asks for a step before you have the whole map.", "Leaping without looking, or refusing the step out of fear."],
  ["The Magician", 1, "Skill, focus, and the tools already in your hands.", "Scattered effort, or using charm to avoid the real work."],
  ["The High Priestess", 2, "Quiet knowledge. Wait until the feeling has words.", "Ignoring a hunch, or hiding behind mystery."],
  ["The Empress", 3, "Care, growth, and the pleasure of making something live.", "Over-giving, or neglecting what actually needs feeding."],
  ["The Emperor", 4, "Order, boundaries, and a plan you can stand on.", "Control for its own sake, or a structure that has gone stiff."],
  ["The Hierophant", 5, "A tradition, teacher, or shared practice that still serves.", "Following a rule that no longer fits, or rejecting all guidance."],
  ["The Lovers", 6, "A choice made from values, not only from attraction.", "A split between what you want and what you stand for."],
  ["The Chariot", 7, "Will aimed in one direction. Momentum you are steering.", "Pushing hard with no destination, or a will at war with itself."],
  ["Strength", 8, "Steady courage. The softer hold is the stronger one.", "Self-doubt, or forcing what should be gentled."],
  ["The Hermit", 9, "A chosen pause so you can hear your own counsel.", "Isolation that has stopped being useful, or refusing a needed retreat."],
  ["Wheel of Fortune", 10, "A turn in circumstance. You choose how you ride it.", "Clinging to a phase that is already turning."],
  ["Justice", 11, "A clear accounting: cause, consequence, and a fair scale.", "Bias, a postponed decision, or a truth you will not weigh."],
  ["The Hanged Man", 12, "A willing suspension. The view changes when you stop struggling.", "Stalling dressed up as patience."],
  ["Death", 13, "An ending that makes room. What is finished can be named.", "Refusing to release what has already ended."],
  ["Temperance", 14, "Blend, pace, and the middle way between extremes.", "Impatience, excess, or mixing things that do not belong together."],
  ["The Devil", 15, "A bond, habit, or appetite you can see — and therefore loosen.", "Denial. The chain feels shorter when you will not look at it."],
  ["The Tower", 16, "A false structure giving way. Shock clears what was already cracked.", "Fear of a break that is already happening."],
  ["The Star", 17, "Hope after strain. A quiet repair, not a spotlight.", "Faith gone dim, or hope used to avoid a practical step."],
  ["The Moon", 18, "Uncertainty, dreams, and projections. Not everything in the dark is a threat.", "Confusion thickening, or the fog thinning if you name what you fear."],
  ["The Sun", 19, "Plain vitality and a truth simple enough to say out loud.", "Joy delayed, or brightness that burns because you will not rest."],
  ["Judgement", 20, "A call to answer. Something in you is ready to be reckoned with.", "Harsh self-judgement, or refusing the call you already heard."],
  ["The World", 21, "A cycle completed. Integration, then a new square of the map.", "An unfinished loop. One piece is still outside the circle."],
];

const PIPS = {
  wands: [
    ["A fresh spark: energy or a project that wants to start.", "The spark is blocked, delayed, or spent before it begins."],
    ["Two directions of action. Pick one and leave the other.", "Fear of committing, so both paths stall."],
    ["Early growth. The work is visible and other people can join.", "Plans that sprawl. Enthusiasm without a next step."],
    ["A stable base for a venture: home, team, or rhythm.", "Restlessness inside a setup that is actually sound."],
    ["Competition and heat. Friction is information.", "Avoiding a conflict that will not leave on its own."],
    ["Public progress. Recognition, or news that moves you forward.", "A win that does not feel like yours."],
    ["Hold your ground. Defense of a position you believe in.", "Doubt under pressure, or defending something you have outgrown."],
    ["Speed. Messages, travel, or work moving faster than comfort.", "Delays and crossed signals. Slow down before you correct course."],
    ["Near the end, and tired. Persistence is the remaining skill.", "Burnout. Stopping is more honest than another push."],
    ["A heavy bundle of duties. Success that is also a load.", "Dropping what you cannot carry. Ask what is actually yours."],
    ["A student of a craft: curious, unpolished, willing.", "Distraction. Starting many fires, tending none."],
    ["A charge toward a goal. Passion with motion.", "Recklessness. The horse is faster than the plan."],
    ["Warm authority in your work. You can encourage without owning people.", "Jealousy, or confidence that needs an audience."],
    ["Vision you can organize. Leadership that points, then trusts.", "Control. The vision has become a grip."],
  ],
  cups: [
    ["An opening of feeling: affection, art, or a new emotional yes.", "The feeling is blocked. A letdown, or a heart kept shut."],
    ["A mutual bond. Two people meeting in good faith.", "An uneven bond. One cup is fuller than the other."],
    ["Friendship, celebration, a third presence that is welcome.", "Overindulgence, or a triangle that is not being named."],
    ["A pause to feel rather than fix. Contemplation.", "Apathy, or refusing a rest you have already earned."],
    ["Disappointment. Something spilled, and grief is appropriate.", "The regret is easing. You do not have to live in the spill."],
    ["Kindness arriving from memory, childhood, or an old friend.", "Living in the past. Nostalgia instead of a present choice."],
    ["Many emotional options. Fantasy is loud; one is real.", "A feeling finally clarifying, or illusion you are done entertaining."],
    ["Leaving a situation that no longer holds you.", "Fear of walking away, so you stay in a story that is over."],
    ["A wish close to the surface. Contentment is near if it is honest.", "The wish needs revision. Wanting is not the same as it being good for you."],
    ["Emotional completion: family, home, a circle that holds.", "A fragile peace. Harmony that depends on nobody speaking."],
    ["A tender messenger. Imagination, a crush, a first poem.", "Emotional immaturity. Feeling everything, owning little."],
    ["An idealistic pursuit. Romance or a quest for meaning.", "Mood swings. The quest is real; the drama is optional."],
    ["Care that understands. Emotional intelligence without performance.", "Care that smothers, or feelings used to manage other people."],
    ["Steady emotional leadership. Diplomacy, calm water.", "Manipulation through mood, or a calm that is actually withdrawal."],
  ],
  swords: [
    ["A clear idea, or a truth that cuts cleanly.", "A confused thought, or a truth used as a weapon."],
    ["A stalemate. The decision is the missing piece.", "Information still hidden. Do not pretend the blindfold is insight."],
    ["Painful clarity. Separation, a hard sentence, a heart under weather.", "The worst of the hurt is passing. Recovery is uneven and real."],
    ["Rest after mental strain. Put the sword down.", "Unrest that refuses rest. The mind keeps the vigil."],
    ["A conflict with a cost. Winning and losing both leave a mark.", "A hollow victory, or walking away from a fight that is not yours."],
    ["Passage. You are moving on, often away from a shore you knew.", "Stuck in the departure. The boat left; you are still arguing with the dock."],
    ["Strategy. You see the board; not every plan needs to be said aloud.", "Deception, including the kind you tell yourself."],
    ["A tight spot made of thoughts, rules, or other people's expectations.", "A way out you can already see, if you stop arguing with the walls."],
    ["Worry, often at night. The mind rehearsing harm that has not arrived.", "The worry is loosening. Name it, then set it down."],
    ["An ending of a belief, a job of the mind, or a painful cycle.", "Resisting an ending you already understand."],
    ["A watchful learner. Curiosity with an edge.", "Gossip, spying, or studying people instead of the work."],
    ["A fast advance. Intellect in a hurry.", "Impulsiveness. Speed is not the same as aim."],
    ["Honest speech and a clean boundary.", "Coldness. The truth does not require cruelty."],
    ["Clear judgement and intellectual authority.", "Rigid rulings. Being right has become the point."],
  ],
  pentacles: [
    ["A tangible offer: money, a role, a seed you can plant.", "A missed or unstable offer. Check the ground before you spend."],
    ["Juggling resources. Flexibility is the skill.", "A ball already dropping. Simplify before you add another."],
    ["Skilled collaboration. Craft shared in public.", "Working at cross purposes. The team needs one plan."],
    ["Saving, holding, security. A conservative good.", "Hoarding. Security has tipped into stinginess or fear."],
    ["Material hardship or being left out in the cold.", "The hardship is easing. Help is more available than pride allows."],
    ["Fair exchange. Give and take in balance.", "A one-sided deal. Look at who is paying."],
    ["Patient work over a long season. The harvest is not today.", "Impatience with slow growth. Quitting just before the roots take."],
    ["Diligent craft. Repetition that becomes mastery.", "Perfectionism. The work is good enough to leave your hands."],
    ["Self-reliance and a comfortable solitude.", "Loneliness inside comfort, or dependence you have not admitted."],
    ["Lasting work: a household, a legacy, wealth that outlives a mood.", "A fragile inheritance, or success measured only in the short term."],
    ["Study of a practical skill. Apprenticeship.", "Unfocused study. Collecting lessons, finishing none."],
    ["Slow, reliable progress. The plod is the method.", "Stagnation. Routine without a destination."],
    ["Practical care of home, body, and work.", "Worry about money or safety that crowds out living."],
    ["Mastery of resources. Business sense with a long view.", "Greed, or a grip on status that has replaced the craft."],
  ],
};

const RANKS = [
  "Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Page", "Knight", "Queen", "King",
];

const SUIT_LABELS = { wands: "Wands", cups: "Cups", swords: "Swords", pentacles: "Pentacles" };

function slug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export const DECK = [
  ...MAJORS.map(([name, number, upright, reversed]) => ({
    id: slug(name),
    name,
    arcana: "major",
    suit: "major",
    number,
    upright,
    reversed,
  })),
  ...Object.entries(PIPS).flatMap(([suit, pairs]) =>
    pairs.map(([upright, reversed], i) => {
      const name = `${RANKS[i]} of ${SUIT_LABELS[suit]}`;
      return {
        id: slug(name),
        name,
        arcana: "minor",
        suit,
        number: i + 1,
        upright,
        reversed,
      };
    }),
  ),
];

export function cardById(id) {
  return DECK.find((c) => c.id === id);
}
