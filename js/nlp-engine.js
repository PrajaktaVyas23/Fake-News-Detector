/**
 * TruthGuard NLP Analysis Engine
 * Performs heuristic, pattern-matching, sentiment, source attribution,
 * and fact-check database cross-referencing on news text.
 */

// Dictionary of sensationalist & clickbait trigger phrases
const SENSATIONALIST_PATTERNS = [
  /shocking secret/i, /they don't want you to know/i, /doctors (are )?terrified/i,
  /miracle cure/i, /must read before/i, /gets taken down/i, /before it's deleted/i,
  /you won't believe/i, /mind[- ]blowing/i, /100% (cured|proven|guaranteed)/i,
  /eliminates all/i, /secret underground/i, /corrupt elites/i, /global government censorship/i,
  /forward this to everyone/i, /share before/i, /leaked whistleblower/i,
  /conspiracy/i, /alien coverup/i, /free money now/i, /bankrupt their/i
];

// Dictionary of high-credibility source and attribution markers
const CREDIBILITY_PATTERNS = [
  /published in (the journal|nature|science|lancet|cell|jama)/i,
  /according to (a study|nasa|reuters|associated press|the iea|researchers|scientists|dr\.|professor)/i,
  /peer-reviewed/i, /press briefing/i, /official data/i, /statistical annex/i,
  /near-infrared spectrograph/i, /transit observations/i, /independent astronomical teams/i,
  /international energy agency/i, /university/i, /spokesperson/i
];

// Dictionary of vague or suspicious source attributions
const VAGUE_SOURCE_PATTERNS = [
  /anonymous insider/i, /unverified reports/i, /floating on social media/i,
  /sources claim/i, /some people say/i, /rumors suggest/i, /unconfirmed post/i,
  /forum post/i, /secret memo/i, /leaked internal/i
];

// Dictionary of emotional manipulation keywords
const EMOTIONAL_MANIPULATION_PATTERNS = [
  /terrified/i, /widespread panic/i, /catastrophe/i, /corrupt/i, /immediately/i,
  /disaster/i, /outrageous/i, /evil/i, /horrifying/i, /furious/i, /bankrupt/i
];

// Known Fact-Check Database Mock Signatures
const KNOWN_HOAXES = [
  {
    topic: "Miracle Spice Health Cure",
    keywords: ["turmeric", "vinegar", "cures all", "pharmaceutical", "24 hours"],
    verdict: "FALSE",
    explanation: "No kitchen spice mixture is scientifically proven to cure all chronic illnesses or cancer in 24 hours. Medical consensus disproves this claim."
  },
  {
    topic: "90% Instant AI Mass Replacement Leak",
    keywords: ["anonymous insider", "fire almost its entire workforce", "super-ai", "next month"],
    verdict: "UNVERIFIED HOAX",
    explanation: "Viral social media post based on an anonymous forum thread without corporate filings or verified press releases."
  },
  {
    topic: "Alien Microchip Vaccines",
    keywords: ["microchip", "5g", "alien dna", "mind control"],
    verdict: "DEBUNKED",
    explanation: "Extensive scientific reviews by WHO and global health organizations have disproven microchip or alien DNA claims."
  }
];

const KNOWN_VERIFIED_FACTS = [
  {
    topic: "James Webb Telescope Water Vapor Detection",
    keywords: ["james webb", "lhs 1140 b", "nature astronomy", "water vapor"],
    verdict: "VERIFIED REAL",
    explanation: "Published in Nature Astronomy by international astrophysics teams using NASA Webb NIRSpec instrument."
  },
  {
    topic: "IEA Global Renewable Energy Report 2025",
    keywords: ["international energy agency", "renewable power", "38%", "510 gigawatts"],
    verdict: "VERIFIED REAL",
    explanation: "Official statistical release from the International Energy Agency (IEA)."
  }
];

/**
 * Main Text Analysis Function
 * @param {string} text - News article text to evaluate
 * @returns {Object} Full diagnostic analysis report
 */
export function analyzeNewsText(text) {
  if (!text || text.trim().length < 20) {
    return {
      isValid: false,
      message: "Please enter at least 20 characters of news text for accurate analysis."
    };
  }

  const cleanText = text.trim();
  const sentences = cleanText.match(/[^.!?]+[.!?]+/g) || [cleanText];
  const words = cleanText.split(/\s+/).filter(w => w.length > 0);
  const totalWords = words.length;

  // 1. Sensationalism & Exaggeration Score
  let sensationalCount = 0;
  SENSATIONALIST_PATTERNS.forEach(pattern => {
    const matches = cleanText.match(pattern);
    if (matches) sensationalCount += matches.length;
  });

  // Uppercase ratio (excluding short acronyms)
  const uppercaseWords = words.filter(w => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w));
  const uppercaseRatio = totalWords > 0 ? (uppercaseWords.length / totalWords) : 0;
  if (uppercaseRatio > 0.08) sensationalCount += Math.floor(uppercaseRatio * 15);

  // Excessive punctuation
  const exclamationMatches = (cleanText.match(/!{2,}|\?{2,}|!\?/g) || []).length;
  sensationalCount += exclamationMatches * 2;

  const sensationalismPercent = Math.min(98, Math.max(5, Math.round((sensationalCount / Math.max(1, sentences.length)) * 45 + uppercaseRatio * 100)));

  // 2. Emotional Manipulation Score
  let emotionalHits = 0;
  EMOTIONAL_MANIPULATION_PATTERNS.forEach(pattern => {
    if (pattern.test(cleanText)) emotionalHits++;
  });
  const emotionalPercent = Math.min(95, Math.max(10, Math.round((emotionalHits / Math.max(1, sentences.length)) * 50 + (sensationalCount > 2 ? 25 : 0))));

  // 3. Source Credibility Score
  let credibilityHits = 0;
  CREDIBILITY_PATTERNS.forEach(pattern => {
    if (pattern.test(cleanText)) credibilityHits++;
  });

  let vagueHits = 0;
  VAGUE_SOURCE_PATTERNS.forEach(pattern => {
    if (pattern.test(cleanText)) vagueHits++;
  });

  let sourceScore = 50; // base score
  sourceScore += credibilityHits * 22;
  sourceScore -= vagueHits * 25;
  sourceScore -= sensationalCount * 8;
  sourceScore = Math.min(98, Math.max(8, sourceScore));

  // 4. Fact-Checking DB Lookup
  let factCheckMatch = null;
  const lowerText = cleanText.toLowerCase();

  for (const hoax of KNOWN_HOAXES) {
    const hitCount = hoax.keywords.filter(kw => lowerText.includes(kw.toLowerCase())).length;
    if (hitCount >= 2) {
      factCheckMatch = {
        type: "hoax",
        topic: hoax.topic,
        verdict: hoax.verdict,
        explanation: hoax.explanation
      };
      break;
    }
  }

  if (!factCheckMatch) {
    for (const realFact of KNOWN_VERIFIED_FACTS) {
      const hitCount = realFact.keywords.filter(kw => lowerText.includes(kw.toLowerCase())).length;
      if (hitCount >= 2) {
        factCheckMatch = {
          type: "verified",
          topic: realFact.topic,
          verdict: realFact.verdict,
          explanation: realFact.explanation
        };
        break;
      }
    }
  }

  // 5. Calculate Overall Credibility Index (0 - 100)
  // Higher score = More Likely Real, Lower score = More Likely Fake
  let score = 70; // baseline neutral high
  score -= sensationalismPercent * 0.45;
  score -= emotionalPercent * 0.25;
  score += sourceScore * 0.40;

  if (factCheckMatch) {
    if (factCheckMatch.type === "hoax") {
      score = Math.min(score, 22);
    } else if (factCheckMatch.type === "verified") {
      score = Math.max(score, 88);
    }
  }

  const finalScore = Math.min(99, Math.max(5, Math.round(score)));

  // Categorize Status
  let status = "real";
  let statusTitle = "VERIFIED REAL";
  let statusBadgeColor = "green";
  let statusDescription = "High confidence in article authenticity and factual integrity.";

  if (finalScore < 40) {
    status = "fake";
    statusTitle = "LIKELY FAKE / HIGH RISK";
    statusBadgeColor = "red";
    statusDescription = "Contains significant markers of sensationalism, unverified claims, or emotional manipulation.";
  } else if (finalScore < 70) {
    status = "uncertain";
    statusTitle = "UNCERTAIN / UNVERIFIED";
    statusBadgeColor = "yellow";
    statusDescription = "Contains mixed credibility signals or unverified social media claims. Exercise caution.";
  }

  // 6. Sentence Analysis & Flagging
  const sentenceAnalysis = sentences.map((sentence, idx) => {
    let flags = [];
    let riskLevel = "low"; // low, medium, high

    // Check sensationalist patterns
    SENSATIONALIST_PATTERNS.forEach(pattern => {
      if (pattern.test(sentence)) {
        flags.push("Exaggerated / Clickbait Language");
        riskLevel = "high";
      }
    });

    // Check vague sources
    VAGUE_SOURCE_PATTERNS.forEach(pattern => {
      if (pattern.test(sentence)) {
        flags.push("Unverified / Anonymous Source");
        if (riskLevel !== "high") riskLevel = "medium";
      }
    });

    // Check uppercase words in sentence
    const sWords = sentence.trim().split(/\s+/);
    const sCaps = sWords.filter(w => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w));
    if (sCaps.length >= 2) {
      flags.push(`Excessive Capitalization (${sCaps.slice(0, 3).join(", ")})`);
      if (riskLevel !== "high") riskLevel = "medium";
    }

    // Check emotional manipulation
    EMOTIONAL_MANIPULATION_PATTERNS.forEach(pattern => {
      if (pattern.test(sentence)) {
        flags.push("Emotional Manipulation / Fear-mongering");
        if (riskLevel !== "high") riskLevel = "medium";
      }
    });

    // Check high credibility
    let hasCredibility = false;
    CREDIBILITY_PATTERNS.forEach(pattern => {
      if (pattern.test(sentence)) {
        hasCredibility = true;
      }
    });

    return {
      index: idx,
      text: sentence,
      riskLevel,
      hasCredibility,
      flags: [...new Set(flags)]
    };
  });

  // Key Flagged Highlights summary list
  const flagBreakdown = [
    {
      title: "Sensationalist & Exaggerated Language",
      percentage: sensationalismPercent,
      severity: sensationalismPercent > 60 ? "high" : (sensationalismPercent > 35 ? "medium" : "low"),
      detail: sensationalismPercent > 60 
        ? "Frequent use of ALL-CAPS, clickbait trigger phrases, or hyperbolic punctuation." 
        : "Low use of clickbait phrasing."
    },
    {
      title: "Source Credibility & Attribution",
      percentage: sourceScore,
      severity: sourceScore < 40 ? "high" : (sourceScore < 70 ? "medium" : "low"),
      detail: sourceScore >= 75 
        ? "Cites reputable journals, peer-reviewed studies, or named institutional sources." 
        : "Relies on vague, anonymous, or unverified claims."
    },
    {
      title: "Emotional Manipulation Index",
      percentage: emotionalPercent,
      severity: emotionalPercent > 60 ? "high" : (emotionalPercent > 35 ? "medium" : "low"),
      detail: emotionalPercent > 60 
        ? "Uses high-intensity emotional triggers (fear, panic, urgency) to influence reader perception." 
        : "Neutral and objective tone maintained."
    },
    {
      title: "Fact-Check Database Match",
      percentage: factCheckMatch ? (factCheckMatch.type === "hoax" ? 15 : 95) : 65,
      severity: factCheckMatch ? (factCheckMatch.type === "hoax" ? "high" : "low") : "medium",
      detail: factCheckMatch 
        ? `Matched database topic: "${factCheckMatch.topic}" (${factCheckMatch.verdict}). ${factCheckMatch.explanation}`
        : "No direct match with known viral hoax database; evaluated via structural NLP heuristics."
    }
  ];

  return {
    isValid: true,
    cleanText,
    wordCount: totalWords,
    sentenceCount: sentences.length,
    score: finalScore,
    status,
    statusTitle,
    statusBadgeColor,
    statusDescription,
    flagBreakdown,
    sentenceAnalysis,
    factCheckMatch
  };
}
