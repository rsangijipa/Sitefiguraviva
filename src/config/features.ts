/**
 * Feature flags for controlled rollout.
 * Only flags that a route actually reads stay here.
 */

export const FEATURE_FLAGS = {
  marketplaceTenancy: false,
};

export type FeatureFlag = keyof typeof FEATURE_FLAGS;

export function isFeatureEnabled(feature: FeatureFlag): boolean {
  return FEATURE_FLAGS[feature] ?? false;
}
