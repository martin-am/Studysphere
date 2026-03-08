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
 * Build an array of regular expressions for matching forbidden words efficiently.
 * Accounts for common leetspeak character substitutions and requires word boundaries.
 */
const buildRegexps = (words) => {
  return words.map(word => {
    // Escape any regex special characters just in case, though our list doesn't have many
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Replace characters with their common leetspeak equivalents natively in regex
    const pattern = escaped
      .replace(/a/gi, '[a@4]')
      .replace(/e/gi, '[e3]')
      .replace(/i/gi, '[i1!]')
      .replace(/o/gi, '[o0]')
      .replace(/s/gi, '[s\\$5]')
      .replace(/t/gi, '[t7]')
      .replace(/\\s\+/g, '\\s+'); // keep spaces handling intact

    // Use \b for word boundaries to prevent things like "class" matching "ass"
    // Also matching spaces between characters optionally `\s*` was causing heavy ReDoS and Scunthorpe issues.
    return {
      word,
      regex: new RegExp(`\\b${pattern}\\b`, 'gi')
    };
  });
};

let profanityRegexList = buildRegexps(inappropriateWords);

/**
 * Check if text contains harmful/profane language
 * @param {string} text - The text to check
 * @returns {object} - { isHarmful: boolean, cleanedText: string }
 */
export const checkProfanity = (text) => {
  if (!text || typeof text !== 'string') {
    return { isHarmful: false, cleanedText: text };
  }

  let isHarmful = false;
  let cleanedText = text;

  // Check each pattern
  profanityRegexList.forEach(({ word, regex }) => {
    if (regex.test(cleanedText)) {
      isHarmful = true;
      // Replace matches with asterisks of the same length
      cleanedText = cleanedText.replace(regex, (match) => '*'.repeat(match.length));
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
  profanityRegexList = buildRegexps(inappropriateWords); // Rebuild the regex list
};

/**
 * Remove words from the filter
 * @param {string|string[]} words - Word or array of words to remove
 */
export const removeWords = (words) => {
  const wordsToRemove = Array.isArray(words) ? words : [words];
  let changed = false;

  wordsToRemove.forEach((word) => {
    const index = inappropriateWords.indexOf(word);
    if (index > -1) {
      inappropriateWords.splice(index, 1);
      changed = true;
    }
  });

  if (changed) {
    profanityRegexList = buildRegexps(inappropriateWords); // Rebuild the regex list
  }
};

export default { checkProfanity, addCustomWords, removeWords };
