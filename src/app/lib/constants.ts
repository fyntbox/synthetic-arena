/**
 * Constants used throughout the application
 * Contains default values, prompt templates, and configuration
 */

/** Available persona archetypes for generation */
export const PERSONA_ARCHETYPES = [
  'Early Adopter',
  'Skeptic',
  'Power User',
  'Casual User',
  'Budget-Conscious',
  'Tech Enthusiast',
  'Privacy-Focused',
  'Accessibility Advocate',
  'Enterprise User',
  'First-Time User',
] as const;

/** Emoji avatars assigned to personas */
export const PERSONA_AVATARS = [
  '👩‍💻', '👨‍🔬', '👩‍🎨', '🧑‍💼', '👨‍🏫',
  '👩‍⚕️', '🧑‍🔧', '👨‍🍳', '👩‍🚀', '🧑‍🎓',
] as const;

/** Behavioral biases that can be assigned to personas */
export const BEHAVIORAL_BIASES = [
  'Status quo bias',
  'Loss aversion',
  'Anchoring effect',
  'Confirmation bias',
  'Bandwagon effect',
  'Sunk cost fallacy',
  'Availability heuristic',
  'Peak-end rule',
  'Paradox of choice',
  'Endowment effect',
] as const;


/** Color palette for persona nodes in the graph */
export const PERSONA_COLORS = [
  { bg: '#6366f1', glow: 'rgba(99, 102, 241, 0.3)' },   // Indigo
  { bg: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.3)' },   // Violet
  { bg: '#ec4899', glow: 'rgba(236, 72, 153, 0.3)' },   // Pink
  { bg: '#06b6d4', glow: 'rgba(6, 182, 212, 0.3)' },    // Cyan
  { bg: '#10b981', glow: 'rgba(16, 185, 129, 0.3)' },   // Emerald
] as const;

/** Default model for OpenRouter API */
export const DEFAULT_MODEL = 'meta-llama/llama-3.1-8b-instruct:free';

/** Maximum number of personas in MVP */
export const MAX_PERSONAS = 3;
