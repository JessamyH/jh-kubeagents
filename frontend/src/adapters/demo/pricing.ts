/** Example per-million-token rates (price table v1). Not real prices. */
export interface ModelPrice {
  inPerMillionUsd: number
  outPerMillionUsd: number
}

export const PRICE_TABLE_VERSION = 'v1'

export const MODEL_SONNET = 'Claude Sonnet'
export const MODEL_HAIKU = 'Claude Haiku'
export const MODEL_NOVA = 'Amazon Nova Pro'

export const PRICES: Readonly<Record<string, ModelPrice>> = {
  [MODEL_SONNET]: { inPerMillionUsd: 3, outPerMillionUsd: 15 },
  [MODEL_HAIKU]: { inPerMillionUsd: 0.8, outPerMillionUsd: 4 },
  [MODEL_NOVA]: { inPerMillionUsd: 0.8, outPerMillionUsd: 3.2 },
}

/** Typical output-to-input token ratio for these agents. */
const OUT_TO_IN_RATIO = 0.0957

const roundTokens = (value: number): number => Math.round(value / 10) * 10

/** Token counts that price out to `costUsd` under the example rates. */
export function usageForCost(model: string, costUsd: number): { tokensIn: number; tokensOut: number } {
  const price = PRICES[model]
  if (!price) throw new Error(`No example price for model "${model}"`)
  const perInToken = price.inPerMillionUsd + OUT_TO_IN_RATIO * price.outPerMillionUsd
  const tokensIn = roundTokens((costUsd * 1_000_000) / perInToken)
  return { tokensIn, tokensOut: roundTokens(tokensIn * OUT_TO_IN_RATIO) }
}
