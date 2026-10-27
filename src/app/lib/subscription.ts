export const PLAN_LIMITS = {
  free: {
    agents: 100,
    exports: true,
    advancedPrompts: true,
    priority: true
  },
  starter: {
    agents: 100,
    exports: true,
    advancedPrompts: true,
    priority: true
  },
  pro: {
    agents: 100,
    exports: true,
    advancedPrompts: true,
    priority: true
  },
  advanced: {
    agents: 100,
    exports: true,
    advancedPrompts: true,
    priority: true
  }
};

export type PlanType = keyof typeof PLAN_LIMITS;

export function validatePlan(plan: PlanType, requestedAgents: number) {
  const limit = PLAN_LIMITS[plan]?.agents || 100;
  if (requestedAgents > limit) {
    throw new Error(`Plan limit exceeded. Your plan allows up to ${limit} agents.`);
  }
}

export function validateFeatureAccess(plan: PlanType, feature: 'exports' | 'advancedPrompts') {
  if (!PLAN_LIMITS[plan][feature]) {
    throw new Error(`Feature locked. Your plan does not support ${feature}.`);
  }
}
