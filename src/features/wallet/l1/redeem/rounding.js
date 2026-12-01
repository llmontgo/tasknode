import { integer } from "../market/amounts.js";

export const NAVCOIN_VAULT_SAFETY_ACTIVATION_FIELD = "navcoin_vault_safety_v1_activation_height";

export function vaultSafetyActivationHeight(pool) {
  const raw = pool?.[NAVCOIN_VAULT_SAFETY_ACTIVATION_FIELD];
  if (raw === undefined || raw === null) return null;
  const height = integer(raw, "Vault safety activation height");
  return height > 0n ? height : null;
}

export function redeemBaseRounding(pool, executionHeight) {
  const activation = vaultSafetyActivationHeight(pool);
  if (activation === null || executionHeight === undefined || executionHeight === null) return "ceil";
  return integer(executionHeight, "Execution height") >= activation ? "floor" : "ceil";
}

export function redeemMinimumRounding(pool) {
  return vaultSafetyActivationHeight(pool) === null ? "ceil" : "floor";
}

export function divideRounded(numerator, denominator, rounding) {
  const num = integer(numerator, "Numerator"), den = integer(denominator, "Denominator");
  if (den === 0n) throw new Error("Division by zero");
  if (rounding === "floor") return num / den;
  if (rounding === "ceil") return (num + den - 1n) / den;
  throw new Error(`Unsupported rounding mode: ${rounding}`);
}

export function redeemBaseAtoms(amountAtoms, navPerUnit, scale, rounding) {
  return divideRounded(integer(amountAtoms, "Amount") * integer(navPerUnit, "NAV"), integer(scale, "Scale"), rounding);
}
