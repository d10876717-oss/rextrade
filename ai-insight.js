// netlify/functions/ai-insight.js
// Real AI market insight + sentiment via Groq (free)

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };

  try {
    const { market } = JSON.parse(event.body || '{}');

    const marketContext = {
      forex: {
        data: 'EUR/USD 1.0842 (+0.18%), GBP/USD 1.2731 (-0.07%), USD/JPY 154.32 (+0.22%), AUD/USD 0.6541 (-0.11%)',
        news: 'Fed held rates steady. ECB signaled eurozone recovery confidence. UK CPI data due Friday.',
      },
      crypto: {
        data: 'BTC $97,420 (+2.41%), ETH $3,218 (+1.87%), SOL $172.4 (-0.93%), BNB $412 (+0.54%)',
        news: 'BlackRock BTC ETF record inflows. Ethereum staking yields rising. Solana facing resistance at $175.',
      },
      stocks: {
        data: 'S&P 500 5,842 (+0.54%), NASDAQ 18,904 (+0.71%), NVDA $924.3 (-1.12%), AAPL $189.2 (+1.32%), TSLA $174.3 (-2.14%)',
        news: 'Apple beat earnings estimates. Tesla missed delivery numbers. Fed minutes cautious on rate cuts.',
      },
    };

    const ctx = marketContext[market] || marketContext.forex;

    const prompt = `You are REX, an elite AI market analyst. Analyze this ${market.toUpperCase()} market data.

Market prices: ${ctx.data}
Recent news: ${ctx.news}

Respond ONLY with pure JSON. No markdown, no explanation, no extra text:
{
  "insight": "2-3 sharp sentences of professional market analysis referencing specific assets and prices.",
  "sentiment": {
    "bullish": 58,
    "bearish": 28,
    "neutral": 14
  },
  "bias": "Bullish",
  "score": 74
}

Rules:
- sentiment values must add up to exactly 100
- bias must be one of: Bullish, Bearish, Neutral, Cautiously Bullish, Cautiously Bearish
- score must be between 40 and 95
- insight must sound like a professional hedge fund analyst`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama3-70b-8192',
        max_tokens: 400,
        temperature: 0.6,
        messages: [
          { role: 'system', content: 'You are REX, an elite AI market analyst. Always respond with pure JSON only. No markdown. No extra text.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    const data = await response.json();
    const text = data.choices[0].message.content.trim();
    const clean = text.replace(/```json|```/g, '').trim();
    const result = JSON.parse(clean);

    return { statusCode: 200, headers, body: JSON.stringify(result) };
  } catch (err) {
    console.error('Insight error:', err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to generate insight' }) };
  }
};
