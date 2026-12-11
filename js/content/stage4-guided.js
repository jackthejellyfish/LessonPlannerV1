/* =========================================================
   LESSON CONTENT — Stage 4 (Guided / Semi-controlled Practice)
   One word per chip (feedback 2026-12-02: no grouped phrases like
   "I've got" or "marker pen"). `alts` lists other orders that are
   also right ("She wants juice and soup"), which the checker accepts.
   Any sentence with "and" / "or", or two swappable nouns, needs them:
   tests/lessons.spec.js fails a sentence with "and" and no alts.
========================================================= */
const LESSON_CONTENT = {
  comparatives: {
    SEMI_ITEMS: [
      { chips: ["The", "robot", "is", "faster", "than", "the", "golf", "cart"], alts: ["The golf cart is faster than the robot"] },
      { chips: ["The", "mountain", "is", "taller", "than", "the", "hill"] },
      { chips: ["The", "puppy", "is", "smaller", "than", "the", "horse"] },
      { chips: ["The", "diamond", "is", "shinier", "than", "the", "pebble"] },
      { chips: ["My", "backpack", "is", "heavier", "than", "your", "bag"] },
      { chips: ["The", "bear", "is", "bigger", "than", "the", "wolf"] },
      { chips: ["The", "vault", "is", "safer", "than", "the", "drawer"] },
      { chips: ["This", "lesson", "is", "easier", "than", "the", "last", "one"] },
      { chips: ["The", "ocean", "is", "colder", "than", "the", "pool"], alts: ["The pool is colder than the ocean"] },
      { chips: ["Your", "idea", "is", "better", "than", "my", "idea"] }
    ]
  },
  health: {
    SEMI_ITEMS: [
      { chips: ["He", "should", "take", "some", "medicine"] },
      { chips: ["She", "should", "stay", "in", "bed"] },
      { chips: ["They", "shouldn't", "eat", "too", "much"] },
      { chips: ["I", "should", "see", "a", "dentist"] },
      { chips: ["He", "should", "blow", "his", "nose"] },
      { chips: ["You", "should", "drink", "some", "hot", "tea"] },
      { chips: ["She", "shouldn't", "stay", "up", "late"] },
      { chips: ["I", "should", "take", "my", "temperature"] },
      { chips: ["We", "shouldn't", "go", "to", "school"] },
      { chips: ["He", "should", "see", "a", "doctor"] }
    ]
  },
  'comparatives-superlatives': {
    SEMI_ITEMS: [
      { chips: ["Everest", "is", "the", "tallest", "mountain", "in", "the", "world"] },
      { chips: ["The", "cheetah", "is", "faster", "than", "the", "horse"] },
      { chips: ["This", "is", "the", "biggest", "pizza", "in", "the", "shop"] },
      { chips: ["My", "bag", "is", "heavier", "than", "your", "bag"] },
      { chips: ["She", "is", "the", "best", "student", "in", "the", "class"] },
      { chips: ["Today", "is", "hotter", "than", "yesterday"] },
      { chips: ["That", "was", "the", "worst", "film", "of", "the", "year"] },
      { chips: ["The", "blue", "car", "is", "more", "expensive", "than", "the", "red", "one"], alts: ["The red car is more expensive than the blue one"] },
      { chips: ["He", "is", "the", "happiest", "person", "here"] },
      { chips: ["This", "book", "is", "more", "interesting", "than", "that", "one"] }
    ]
  },
  'will-wont': {
    SEMI_ITEMS: [
      { chips: ["I", "will", "call", "you", "tomorrow"] },
      { chips: ["She", "won't", "be", "late", "again"] },
      { chips: ["They", "will", "win", "the", "match"] },
      { chips: ["We", "won't", "forget", "your", "birthday"] },
      { chips: ["It", "will", "rain", "this", "afternoon"] },
      { chips: ["He", "will", "be", "twelve", "next", "year"] },
      { chips: ["I", "won't", "tell", "anyone", "about", "it"] },
      { chips: ["Will", "you", "help", "me", "please"] },
      { chips: ["People", "will", "live", "on", "Mars"] },
      { chips: ["You", "won't", "need", "a", "coat"] }
    ]
  },
  'present-perfect': {
    // Present perfect needs have/has + a participle, which is two chips
    // before the sentence even starts — so these are kept to 5-6 chips
    // total, or the chip bank wraps past the bottom of the stage.
    SEMI_ITEMS: [
      { chips: ["I", "have", "visited", "Japan", "twice"] },
      { chips: ["She", "has", "finished", "her", "homework"] },
      { chips: ["They", "have", "never", "eaten", "sushi"] },
      { chips: ["He", "has", "lost", "his", "keys"] },
      { chips: ["We", "have", "seen", "that", "film"] },
      { chips: ["Have", "you", "ever", "ridden", "a", "horse"] },
      { chips: ["I", "haven't", "finished", "my", "book"] },
      { chips: ["It", "has", "stopped", "raining", "now"] },
      { chips: ["She", "hasn't", "been", "to", "Paris"] },
      { chips: ["The", "train", "has", "already", "left", "the", "station"] }
    ]
  },
  'amusement-park': {
    SEMI_ITEMS: [
      { chips: ["We", "went", "on", "a", "roller", "coaster"] },
      { chips: ["She", "visited", "a", "petting", "zoo"] },
      { chips: ["They", "saw", "a", "parade", "at", "the", "park"] },
      { chips: ["I", "rode", "the", "merry-go-round"] },
      { chips: ["He", "entered", "the", "haunted", "house"] },
      { chips: ["The", "roller", "coaster", "was", "really", "exciting"], alts: ["The roller coaster really was exciting"] },
      { chips: ["I", "was", "scared", "in", "the", "haunted", "house"] },
      { chips: ["We", "were", "amazed", "by", "the", "3D", "film"] },
      { chips: ["The", "parade", "was", "boring", "for", "my", "brother"] },
      { chips: ["My", "sister", "won", "a", "prize", "at", "the", "park"] }
    ]
  },
  'party-fun': {
    SEMI_ITEMS: [
      { chips: ["Rosa", "will", "set", "the", "table"] },
      { chips: ["I'll", "buy", "the", "balloons"] },
      { chips: ["Who", "will", "play", "the", "music"] },
      { chips: ["He", "won't", "draw", "the", "posters"] },
      { chips: ["Will", "you", "bring", "the", "games"] },
      { chips: ["Dave", "will", "order", "the", "pizza"] },
      { chips: ["We'll", "hang", "up", "the", "decorations"], alts: ["We'll hang the decorations up"] },
      { chips: ["What", "will", "you", "do", "for", "the", "party"] },
      { chips: ["She", "won't", "choose", "the", "music"] },
      { chips: ["They'll", "blow", "up", "the", "balloons"], alts: ["They'll blow the balloons up"] }
    ]
  },
  'at-school': {
    SEMI_ITEMS: [
      { chips: ["I've", "got", "a", "marker", "pen"] },
      { chips: ["What", "have", "you", "got"] },
      { chips: ["She's", "got", "a", "colouring", "pencil"] },
      { chips: ["What", "has", "he", "got"] },
      { chips: ["He's", "got", "a", "pencil", "sharpener"] },
      { chips: ["I", "want", "pizza"] },
      { chips: ["What", "do", "you", "want"] },
      { chips: ["She", "wants", "soup", "and", "juice"], alts: ["She wants juice and soup"] },
      { chips: ["What", "does", "he", "want"] },
      { chips: ["We've", "got", "a", "stapler"] }
    ]
  },
  'months-weather': {
    SEMI_ITEMS: [
      { chips: ["When's", "your", "birthday"] },
      { chips: ["My", "birthday", "is", "in", "July"] },
      { chips: ["It's", "on", "the", "fifth", "of", "May"] },
      { chips: ["What's", "the", "weather", "like", "today"] },
      { chips: ["It's", "sunny", "and", "hot"], alts: ["It's hot and sunny"] },
      { chips: ["It's", "cold", "in", "winter"] },
      { chips: ["What's", "your", "favourite", "season"] },
      { chips: ["It's", "rainy", "and", "windy"], alts: ["It's windy and rainy"] },
      { chips: ["Christmas", "is", "on", "the", "25th", "of", "December"] },
      { chips: ["We", "go", "swimming", "in", "summer"] }
    ]
  },
  'food-drink': {
    SEMI_ITEMS: [
      { chips: ["Is", "there", "any", "bread"] },
      { chips: ["There", "are", "some", "cookies"] },
      { chips: ["There", "isn't", "any", "juice"] },
      { chips: ["Are", "there", "any", "carrots"] },
      { chips: ["There's", "an", "apple"] },
      { chips: ["Can", "I", "have", "a", "pizza", "please"] },
      { chips: ["I'd", "like", "some", "water", "please"] },
      { chips: ["Are", "you", "ready", "to", "order"] },
      { chips: ["What", "would", "you", "like", "to", "drink"] },
      { chips: ["There's", "some", "soup", "too"] }
    ]
  },
  'at-the-buffet': {
    SEMI_ITEMS: [
      { chips: ["What", "did", "you", "have", "for", "breakfast"] },
      { chips: ["I", "had", "scrambled", "eggs", "and", "grapefruit", "juice"], alts: ["I had grapefruit juice and scrambled eggs"] },
      { chips: ["How", "did", "the", "fruit", "salad", "taste"] },
      { chips: ["It", "tasted", "sweet"] },
      { chips: ["They", "tasted", "spicy"] },
      { chips: ["She", "had", "fried", "rice", "for", "lunch"] },
      { chips: ["How", "did", "the", "chicken", "wings", "taste"] },
      { chips: ["We", "had", "tuna", "sandwiches", "for", "lunch"] },
      { chips: ["The", "lemonade", "tasted", "sour"] },
      { chips: ["What", "did", "he", "have", "for", "dinner"] }
    ]
  },
  'at-the-market': {
    SEMI_ITEMS: [
      { chips: ["He's", "got", "some", "grapes"] },
      { chips: ["She", "hasn't", "got", "any", "mushrooms"] },
      { chips: ["Have", "you", "got", "any", "beef"] },
      { chips: ["Has", "he", "got", "any", "milk"] },
      { chips: ["What", "has", "she", "got"] },
      { chips: ["I've", "got", "some", "cheese"] },
      { chips: ["We", "haven't", "got", "any", "lemons"] },
      { chips: ["Have", "they", "got", "any", "pumpkins"] },
      { chips: ["She's", "got", "some", "cucumbers"] },
      { chips: ["Has", "Tom", "got", "any", "yoghurt"] }
    ]
  },

  'misunderstood-animals': {
    SEMI_ITEMS: [
      { chips: ["A", "wasp", "must", "have", "stung", "him"] },
      { chips: ["He", "might", "have", "seen", "a", "jellyfish"] },
      { chips: ["It", "could", "have", "been", "a", "spider"] },
      { chips: ["The", "snake", "may", "have", "been", "scared"] },
      { chips: ["I", "would", "love", "to", "see", "a", "bat"] },
      { chips: ["Please", "don't", "make", "me", "look", "at", "them"] },
      { chips: ["We", "heard", "the", "lion", "roar"] },
      { chips: ["Let", "me", "hold", "the", "snake"] },
      { chips: ["She", "decided", "to", "help", "the", "bats"] },
      { chips: ["Bats", "lick", "blood", "to", "stay", "alive"] }
    ]
  },

  'hello-abc': {
    SEMI_ITEMS: [
      { chips: ["My", "name", "is", "Amy"] },
      { chips: ["What's", "your", "name"] },
      { chips: ["It", "is", "red"] },
      { chips: ["A", "is", "for", "apple"] },
      { chips: ["B", "is", "for", "bear"] },
      { chips: ["It", "is", "blue"] },
      { chips: ["My", "name", "is", "Nick"] },
      { chips: ["I", "see", "three", "stars"] },
      { chips: ["The", "sun", "is", "yellow"] },
      { chips: ["C", "is", "for", "car"] }
    ]
  },

  'chores-1': {
    SEMI_ITEMS: [
      { chips: ["I", "have", "to", "do", "my", "homework"] },
      { chips: ["What", "do", "you", "have", "to", "do"] },
      { chips: ["She", "has", "to", "feed", "her", "dog"] },
      { chips: ["What", "does", "he", "have", "to", "do"] },
      { chips: ["He", "has", "to", "go", "to", "the", "dentist"] },
      { chips: ["We", "have", "to", "water", "the", "plants"] },
      { chips: ["Tom", "has", "to", "write", "an", "email"] },
      { chips: ["I", "have", "to", "go", "to", "my", "guitar", "lesson"] },
      { chips: ["They", "have", "to", "feed", "their", "dog"] },
      { chips: ["Mia", "has", "to", "do", "her", "homework"] }
    ]
  }
};

export const SEMI_ITEMS = [];

export function applyLesson(id){
  const data = LESSON_CONTENT[id] || LESSON_CONTENT.comparatives;
  SEMI_ITEMS.length = 0;
  SEMI_ITEMS.push(...data.SEMI_ITEMS);
}
applyLesson('comparatives');
