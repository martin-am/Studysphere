// src/utils/profanityFilter.js

// Comprehensive profanity filter without external dependencies
// Filters out common inappropriate words and handles variations with spacing/case
const inappropriateWords = [
  // Offensive language - common expletives
  'damn', 'hell', 'ass', 'bastard', 'bitch', 'crap', 'piss', 'shit', 'fuck', 'dick', 'dick head',
  'dickhead', 'asshole', 'arsehole', 'twat', 'wanker', 'bloody hell', 'bugger', 'sod', 'goddam',

  // Racial slurs and discriminatory language
  'nigger', 'n-word', 'negro', 'cracker', 'honky', 'chink', 'gook', 'spic', 'wetback',
  'jap', 'towelhead', 'camel jockey', 'raghead', 'paki', 'muzzy',

  // Sexual/Adult content
  'porn', 'xxx', 'dildo', 'vibrator', 'orgasm', 'cum', 'jizz', 'blowjob', 'handjob', 'rimjob',
  'pussy', 'cock', 'sex', 'rape', 'pedophile', 'pedophilia', 'child abuse', 'molest',

  // Discriminatory language
  'racist', 'racism', 'sexist', 'sexism', 'homophobe', 'homophobic', 'transphobe', 'transphobic',
  'fatso', 'fatass', 'retard', 'retarded', 'gay slur', 'dyke', 'faggot', 'fag',

  // Hate speech and threats
  'hate', 'kill yourself', 'kys', 'die', 'go die', 'hang yourself', 'harm yourself',
  'harass', 'bully', 'threaten', 'threat', 'violence', 'violent', 'murder', 'kill',
  'assault', 'rape', 'abuse', 'torture',

  // Drug references
  'cocaine', 'coke', 'heroin', 'meth', 'methamphetamine', 'weed', 'marijuana', 'cannabis',
  'ecstasy', 'molly', 'lsd', 'acid', 'crack', 'xanax', 'oxycodone', 'fentanyl',

  // Self-harm indicators
  'suicide', 'self harm', 'self-harm', 'cutting', 'self destruct',

  // Spam/Scam indicators
  'viagra', 'cialis', 'casino', 'lottery', 'click here', 'buy now', 'get rich quick',
  'free money', 'hot singles', 'bitcoin', 'crypto scam', 'work from home',

  // Hate groups/extremism
  'kkk', 'nazi', 'swastika', 'white supremacy', 'white power', 'white pride',
  'aryan', 'skinhead', 'neo-nazi', 'fascist', 'terrorism', 'terrorist',

  // Religious/cultural slurs
  'allah', 'prophet', 'quran', 'synagogue', 'jihad', 'infidel',

  // Other offensive terms
  'cunt', 'whore', 'slut', 'skank', 'tramp', 'bimbo', 'dumb bitch', 'stupid bitch',
  'loser', 'piece of shit', 'waste of space', 'useless', 'worthless',
];

/**
 * Normalize text by removing extra spaces and converting to lowercase
 * This helps catch variations like "f u c k" or "FUCK" or "F@ck"
 * @param {string} text - The text to normalize
 * @returns {string} - Normalized text
 */
const normalizeText = (text) => {
  if (!text || typeof text !== 'string') {
    return '';
  }
  // Convert to lowercase, remove extra spaces, remove common character replacements
  return text
    .toLowerCase()
    .replace(/\s+/g, '') // Remove all spaces
    .replace(/@/g, 'a') // Replace @ with a
    .replace(/0/g, 'o') // Replace 0 with o
    .replace(/1/g, 'i') // Replace 1 with i
    .replace(/3/g, 'e') // Replace 3 with e
    .replace(/4/g, 'a') // Replace 4 with a
    .replace(/5/g, 's') // Replace 5 with s
    .replace(/7/g, 't') // Replace 7 with t
    .replace(/!/g, 'i') // Replace ! with i
    .replace(/\$/g, 's') // Replace $ with s
    .trim();
};

/**
 * Normalize a word from the filter list for comparison
 * @param {string} word - The word to normalize
 * @returns {string} - Normalized word
 */
const normalizeWord = (word) => {
  if (!word || typeof word !== 'string') {
    return '';
  }
  return word.toLowerCase().replace(/\s+/g, ''); // Remove spaces for comparison
};

/**
 * Check if text contains harmful/profane language
 * Handles variations like spacing, case, and character substitutions
 * @param {string} text - The text to check
 * @returns {object} - { isHarmful: boolean, cleanedText: string }
 */
export const checkProfanity = (text) => {
  if (!text || typeof text !== 'string') {
    return { isHarmful: false, cleanedText: text };
  }

  let isHarmful = false;
  let cleanedText = text;

  // Normalize the text for comparison (removes spaces, converts to lowercase, etc.)
  const normalizedText = normalizeText(text);

  // Check for inappropriate words
  inappropriateWords.forEach((word) => {
    const normalizedWord = normalizeWord(word);

    // Check if the normalized word appears in the normalized text
    if (normalizedText.includes(normalizedWord)) {
      isHarmful = true;

      // Replace original word in cleaned text with asterisks
      // This preserves the original text structure while censoring
      const regex = new RegExp(
        word.split('').join('\\s*'), // Allow spaces between characters
        'gi'
      );
      cleanedText = cleanedText.replace(regex, '*'.repeat(word.length));
    }
  });

  return { isHarmful, cleanedText };
};

/**
 * Add custom words to the filter
 * @param {string|string[]} words - Word or array of words to add
 */
export const addCustomWords = (words) => {
  const wordsToAdd = Array.isArray(words) ? words : [words];
  inappropriateWords.push(...wordsToAdd);
};

/**
 * Remove words from the filter
 * @param {string|string[]} words - Word or array of words to remove
 */
export const removeWords = (words) => {
  const wordsToRemove = Array.isArray(words) ? words : [words];
  wordsToRemove.forEach((word) => {
    const index = inappropriateWords.indexOf(word);
    if (index > -1) {
      inappropriateWords.splice(index, 1);
    }
  });
};

export default { checkProfanity, addCustomWords, removeWords };
