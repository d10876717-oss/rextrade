// netlify/functions/ai-signals.js
// Real AI trading signals via Groq (free)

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
      forex: `EUR/USD at 1.0842 (+0.18%), GBP/USD at 1.2731 (-0.07%), USD/JPY at 154.32 (+0.22%), AUD/USD at 0.6541 (-0.11%). Fed held rates. ECB signaled recovery confidence.`,
      crypto: `BTC/USD at $97,420 (+2.41%), ETH/USD at $3,218 (+1.87%), SOL/USD at $172.4 (-0.93%), BNB at $412 (+0.54%). BlackRock BTC ETF saw record inflows. Ethereum staking yields rising.`,
      stocks: `S&P 500 at 5,842 (+0.54%), NASDAQ at 18,904 (+0.71%), NVDA at $924.3 (-1.12%), AAPL at $189.2 (+1.32%), TSLA at $174.3 (-2.14%). Apple beat earnings. Tesla missed deliveries.`,
    };

    const prompt = `You are REX, an elite AI trading analyst. Analyze the following ${market.toUpperCase()} market data and generate 3 trading signals.

Current market data:
${marketContext[market] || marketContext.forex}

Respond ONLY with a valid JSON array. No markdown, no explanation, no extra text. Exactly this format:
[
  {
    "pair": "ASSET NAME",
    "direction": "BUY",
    "confidence": 87,
    "reason": "One sharp sentence max 12 words"
  },
  {
    "pair": "ASSET NAME",
    "direction": "SELL",
    "confidence": 74,
    "reason": "One sharp sentence max 12 words"
  },
  {
    "pair": "ASSET NAME",
    "direction": "HOLD",
    "confidence": 61,
    "reason": "One sharp sentence max 12 words"
  }
]`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama3-70b-8192',
        max_tokens: 500,
        temperature: 0.7,
        messages: [
          { role: 'system', content: 'You are REX, an elite AI trading analyst. Always respond with pure JSON only. No markdown. No explanation.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    const data = await response.json();
    const text = data.choices[0].message.content.trim();
    const clean = text.replace(/```json|```/g, '').trim();
    const signals = JSON.parse(clean);

    return { statusCode: 200, headers, body: JSON.stringify({ signals, market }) };
  } catch (err) {
    console.error('Signal error:', err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to generate signals' }) };
  }
};
