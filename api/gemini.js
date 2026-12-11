export default async function handler(req, res) {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method Not Allowed' });
    }
  
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: 'サーバー側に GEMINI_API_KEY が設定されていません。Vercelの Environment Variables を確認してください。',
      });
    }
  
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const { model, payload } = body;
  
      if (!payload) {
        return res.status(400).json({ error: 'リクエストデータ（payload）が不足しています。' });
      }
  
      const fallbackModels = ['gemini-3-flash-preview', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];
      const preferred = (model || '').trim() || 'gemini-3-flash-preview';
      const candidates = [preferred, ...fallbackModels.filter((m) => m !== preferred)];
  
      let lastStatus = 500;
      let lastData = { error: 'Gemini APIの呼び出しに失敗しました。' };
  
      for (const targetModel of candidates) {
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
  
        const data = await response.json().catch(() => ({}));
  
        if (response.ok) {
          return res.status(200).json(data);
        }
  
        lastStatus = response.status;
        lastData = data;
  
        if (response.status !== 404) {
          return res.status(response.status).json(data);
        }
      }
  
      return res.status(lastStatus).json(lastData);
    } catch (error) {
      return res.status(500).json({
        error: error.message || 'サーバー内部でエラーが発生しました。',
      });
    }
  }