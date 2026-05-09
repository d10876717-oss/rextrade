// netlify/functions/ai-portfolio.js
// Real AI portfolio analysis via Groq (free)

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };

  try {
    const { positions } = JSON.parse(event.body || '{}');

    const defaultPositions = [
      { asset: 'EUR/USD', market: 'Forex', entry: 1.0790, current: 1.0842, pnl: 124 },
      { asset: 'BTC/USD', market: 'Crypto', entry: 91200, current: 97420, pnl: 622 },
      { asset: 'AAPL', market: 'Stocks', entry: 178.4, current: 189.2, pnl: 108 },
      { asset: 'TSLA', market: 'Stocks', entry: 182.0, current: 174.3, pnl: -77 },
      { asset: 'ETH/USD', market: 'Crypto', entry: 3010, current: 3218, pnl: 208 },
      { asset: 'GBP/USD', market: 'Forex', entry: 1.2780, current: 1.2731, pnl: -49 },
      { asset: 'SOL/USD', market: 'Crypto', entry: 168.0, current: 172.4, pnl: 44 },
    ];

    const posData = positions || defaultPositions;
    const totalPnl = posData.reduce((sum, p) => sum + p.pnl, 0);
    const positionsList = posData
      .map(p => `${p.asset} (${p.market}): Entry ${p.entry}, Current ${p.current}, P&L $${p.pnl}`)
      .join('\n');

    const prompt = `You are REX, an elite AI portfolio manager. Analyze these trading positions.

Positions:
${positionsList}
Total P&L: $${totalPnl}

Respond ONLY with pure JSON. No markdown, no explanation:
{
  "analysis": "3-4 sharp sentences. Name specific assets. Be direct. Sound like a professional fund manager.",
  "health": "Good",
  "topPerformer": "BTC/USD",
  "worstPosition": "TSLA",
  "recommendations": [
    { "asset": "TSLA", "action": "EXIT", "reason": "Fighting momentum, cut losses now" },
    { "asset": "BTC/USD", "action": "ADD", "reason": "Strong trend, increase on dip" },
    { "asset": "GBP/USD", "action": "EXIT", "reason": "Bearish momentum, protect capital" }
  ]
}

Rules:
- health must be one of: Excellent, Good, Average, Weak, Critical
- action must be one of: EXIT, HOLD, ADD
- reason max 8 words each
- give exactly 3 recommendations`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama3-70b-8192',
        max_tokens: 600,
        temperature: 0.6,
        messages: [
          { role: 'system', content: 'You are REX, an elite AI portfolio manager. Always respond with pure JSON only. No markdown. No extra text whatsoever.' },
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
    console.error('Portfolio error:', err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to analyze portfolio' }) };
  }
};
