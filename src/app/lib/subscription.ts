export const PLAN_LIMITS = {
  free: {
    agents: 10,
    exports: false,
    advancedPrompts: false,
    priority: false
  },
  starter: {
    agents: 15,
    exports: false,
    advancedPrompts: true,
    priority: false
  },
  pro: {
    agents: 25,
    exports: true,
    advancedPrompts: true,
    priority: false
  },
  advanced: {
    agents: 50,
    exports: true,
    advancedPrompts: true,
    priority: true
  }
};

export type PlanType = keyof typeof PLAN_LIMITS;

export function validatePlan(plan: PlanType, requestedAgents: number) {
  const limit = PLAN_LIMITS[plan].agents;
  if (requestedAgents > limit) {
    throw new Error(`Plan limit exceeded. Your plan allows up to ${limit} agents.`);
  }
}

export function validateFeatureAccess(plan: PlanType, feature: 'exports' | 'advancedPrompts') {
  if (!PLAN_LIMITS[plan][feature]) {
    throw new Error(`Feature locked. Your plan does not support ${feature}.`);
  }
}
