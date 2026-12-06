/** Attribué côté administration uniquement après vérification de la majorité.
 *  Ne jamais se fonder sur user_metadata, que le membre peut modifier. */
export function hasSitoeAdultAccess(appMetadata: Record<string, unknown> | null | undefined) {
  return appMetadata?.sitoe_adult_verified === true
}
