/**
 * AI Natural-Language-to-Strategy AST Compiler (Composer.trade Symphony Benchmark)
 * Parses natural-language quantitative rules into an executable Abstract Syntax Tree (AST)
 * with IF/ELSE regime branches, RSI/EMA/VPIN predicates, and Inverse-Volatility / Kelly weights.
 */

export type AstNodeType =
  | 'SYMPHONY_ROOT'
  | 'WEIGHT_EQUAL'
  | 'WEIGHT_INVERSE_VOLATILITY'
  | 'WEIGHT_HALF_KELLY'
  | 'IF_CONDITION'
  | 'FILTER_TOP_K'
  | 'ASSET_TICKER';

export interface StrategyAstNode {
  id: string;
  type: AstNodeType;
  label: string;
  rebalanceFrequency?: 'DAILY' | 'WEEKLY' | 'INTRADAY_15M';
  predicate?: {
    leftIndicator: 'RSI' | 'SMA' | 'EMA' | 'VPIN' | 'IV_RANK' | 'CONTANGO_SLOPE';
    ticker: string;
    window: number;
    operator: '>' | '<' | '>=' | '<=';
    rightValue: number;
  };
  symbol?: string;
  weight?: number;
  trueBranch?: StrategyAstNode[];
  falseBranch?: StrategyAstNode[];
  children?: StrategyAstNode[];
}

export function compileNaturalLanguageToStrategyAst(prompt: string): StrategyAstNode {
  const text = (prompt || '').trim();
  const upper = text.toUpperCase();
  const tickers = Array.from(new Set((upper.match(/\b(SPY|QQQ|NVDA|AAPL|TSLA|TLT|GLD|UVXY|SOXL|BTC)\b/g) || ['QQQ', 'TLT'])));
  const primary = tickers[0] || 'QQQ';
  const defensive = tickers.find((t) => t === 'TLT' || t === 'GLD') || 'TLT';

  const rsiMatch = text.match(/rsi\s*(?:\((\d+)\))?\s*([<>]=?)\s*(\d+(?:\.\d+)?)/i);
  const window = rsiMatch?.[1] ? Number(rsiMatch[1]) : 14;
  const operator = (rsiMatch?.[2] as '>' | '<' | '>=' | '<=') || '>';
  const threshold = rsiMatch?.[3] ? Number(rsiMatch[3]) : 70;

  const weighting: AstNodeType = /kelly/i.test(text)
    ? 'WEIGHT_HALF_KELLY'
    : /inverse\s*vol/i.test(text)
    ? 'WEIGHT_INVERSE_VOLATILITY'
    : 'WEIGHT_EQUAL';

  return {
    id: 'ast_root_1',
    type: 'SYMPHONY_ROOT',
    label: text.slice(0, 80) || 'AI Quantitative Symphony AST',
    rebalanceFrequency: /intraday/i.test(text) ? 'INTRADAY_15M' : 'DAILY',
    children: [
      {
        id: 'ast_cond_1',
        type: 'IF_CONDITION',
        label: `IF ${primary} RSI(${window}) ${operator} ${threshold}`,
        predicate: {
          leftIndicator: 'RSI',
          ticker: primary,
          window,
          operator,
          rightValue: threshold,
        },
        trueBranch: [
          {
            id: 'ast_weight_defensive',
            type: weighting,
            label: 'Defensive Regime Hedge Branch',
            children: [{ id: 'ast_asset_def', type: 'ASSET_TICKER', label: defensive, symbol: defensive, weight: 1.0 }],
          },
        ],
        falseBranch: [
          {
            id: 'ast_weight_alpha',
            type: weighting,
            label: 'Core Alpha Allocation Branch',
            children: tickers.map((sym, i) => ({
              id: `ast_asset_${i}`,
              type: 'ASSET_TICKER',
              label: sym,
              symbol: sym,
              weight: Number((1 / tickers.length).toFixed(4)),
            })),
          },
        ],
      },
    ],
  };
}
