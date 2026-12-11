import React, { useState, useEffect, useRef } from 'react';
import { Camera, MessageCircle, BookOpen, Lightbulb, Send, Image as ImageIcon, CheckCircle2, Loader2, Sparkles, BookMarked, User, Bot, Settings, Key, Share2, Award, BarChart3, Copy, Check, Download, HelpCircle, XCircle, RefreshCw, ArrowRight, Flame, TrendingUp, Target, Sun, Moon, Monitor, Link2, Atom, Compass, History, Trash2, Clock, ChevronRight, ShieldCheck, AlertTriangle } from 'lucide-react';

// --- KaTeX Loader & Math Renderer ---
// CDNからKaTeXのCSSとJSを一度だけ動的に読み込み、LaTeX数式を美しく表示します
const useKatex = () => {
  const [loaded, setLoaded] = useState(typeof window !== 'undefined' && !!window.katex);

  useEffect(() => {
    if (window.katex) {
      setLoaded(true);
      return;
    }

    if (!document.getElementById('katex-css')) {
      const link = document.createElement('link');
      link.id = 'katex-css';
      link.rel = 'stylesheet';
      link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';
      document.head.appendChild(link);
    }

    // 端末に「コーポレート・ロゴ」が未インストールの場合のフォールバック用Webフォントを読み込み
    if (!document.getElementById('corporate-logo-fallback-font')) {
      const fontLink = document.createElement('link');
      fontLink.id = 'corporate-logo-fallback-font';
      fontLink.rel = 'stylesheet';
      fontLink.href = 'https://fonts.googleapis.com/css2?family=M+PLUS+1p:wght@400;500;700;800&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap';
      document.head.appendChild(fontLink);
    }

    let script = document.getElementById('katex-js');
    if (!script) {
      script = document.createElement('script');
      script.id = 'katex-js';
      script.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js';
      script.async = true;
      script.onload = () => setLoaded(true);
      document.head.appendChild(script);
    } else {
      const handleLoad = () => setLoaded(true);
      script.addEventListener('load', handleLoad);
      return () => script.removeEventListener('load', handleLoad);
    }
  }, []);

  return loaded;
};

// テキスト内のLaTeX数式（$$...$$, \[...\], $...$, \(...\)）と裸のLaTeXコマンド、太字（**...**）をレンダリングするコンポーネント
const MathText = ({ text, katexLoaded }) => {
  if (!text) return null;
  // 全角の円記号「¥」の直後に英字コマンドが続く場合も半角バックスラッシュへ正規化
  const content = String(text).replace(/¥(?=[a-zA-Z])/g, '\\');

  // デリミタ付き数式トークンを抽出する正規表現
  const mathRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?:\\.|[^$\\])+\$)/g;
  const parts = content.split(mathRegex);

  // $...$ で囲まれていない裸のLaTeXコマンド（例: \frac{1}{2} R や C_v = \frac{3}{2}R）を検出してレンダリング
  const renderBareLatex = (str, keyPrefix) => {
    const bareLatexRegex = /((?:(?:[A-Za-z](?:_[A-Za-z0-9{}]+|\^[A-Za-z0-9{}]+)?|[0-9]+|[=+\-*/()[\]<>.,|:;])\s*)*\\[a-zA-Z]+(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})*(?:\s*(?:\\[a-zA-Z]+(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})*|[A-Za-z](?:_[A-Za-z0-9{}]+|\^[A-Za-z0-9{}]+)?|[0-9]+|[=+\-*/()[\]<>.,|:;]))*)/g;
    const subParts = str.split(bareLatexRegex);

    return subParts.map((sub, sIdx) => {
      if (!sub) return null;
      if (sub.includes('\\') && /\\[a-zA-Z]+/.test(sub) && katexLoaded && window.katex) {
        const leadingSpace = sub.match(/^\s*/)[0];
        const trailingSpace = sub.match(/\s*$/)[0];
        const coreExpr = sub.trim();
        if (coreExpr) {
          try {
            const html = window.katex.renderToString(coreExpr, {
              displayMode: false,
              throwOnError: false,
              strict: false,
            });
            return (
              <React.Fragment key={`${keyPrefix}-bare-${sIdx}`}>
                {leadingSpace}
                <span
                  className="inline-block align-baseline mx-0.5"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
                {trailingSpace}
              </React.Fragment>
            );
          } catch (e) {
            return <React.Fragment key={`${keyPrefix}-bare-${sIdx}`}>{sub}</React.Fragment>;
          }
        }
      }
      return <React.Fragment key={`${keyPrefix}-t-${sIdx}`}>{sub}</React.Fragment>;
    });
  };

  const renderPlainWithBold = (str, keyPrefix) => {
    const boldParts = str.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((bPart, bIdx) => {
      if (bPart.startsWith('**') && bPart.endsWith('**') && bPart.length > 4) {
        return (
          <strong key={`${keyPrefix}-b-${bIdx}`} className="font-bold">
            {renderBareLatex(bPart.slice(2, -2), `${keyPrefix}-b-${bIdx}`)}
          </strong>
        );
      }
      return <React.Fragment key={`${keyPrefix}-p-${bIdx}`}>{renderBareLatex(bPart, `${keyPrefix}-p-${bIdx}`)}</React.Fragment>;
    });
  };

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;

        let isMath = false;
        let displayMode = false;
        let expr = '';

        if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
          isMath = true;
          displayMode = true;
          expr = part.slice(2, -2).trim();
        } else if (part.startsWith('\\[') && part.endsWith('\\]') && part.length > 4) {
          isMath = true;
          displayMode = true;
          expr = part.slice(2, -2).trim();
        } else if (part.startsWith('\\(') && part.endsWith('\\)') && part.length > 4) {
          isMath = true;
          displayMode = false;
          expr = part.slice(2, -2).trim();
        } else if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          isMath = true;
          displayMode = false;
          expr = part.slice(1, -1).trim();
        }

        if (isMath && katexLoaded && window.katex) {
          try {
            const html = window.katex.renderToString(expr, {
              displayMode,
              throwOnError: false,
              strict: false,
            });
            if (displayMode) {
              return (
                <span
                  key={`math-${idx}`}
                  className="block my-2 overflow-x-auto text-center"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              );
            }
            return (
              <span
                key={`math-${idx}`}
                className="inline-block align-baseline mx-0.5"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          } catch (e) {
            return <React.Fragment key={`math-err-${idx}`}>{part}</React.Fragment>;
          }
        }

        return <React.Fragment key={`plain-${idx}`}>{renderPlainWithBold(part, `plain-${idx}`)}</React.Fragment>;
      })}
    </>
  );
};

// APIキーのサニタイズと検証（空欄の場合は裏側API・自動認証モードとしてそのまま通す）
const sanitizeAndValidateApiKey = (rawKey) => {
  const cleaned = (rawKey || '').replace(/[\s\u200B-\u200D\uFEFF]/g, '');
  if (!cleaned) {
    return '';
  }
  if (/[^\x21-\x7E]/.test(cleaned)) {
    throw new Error('APIキーに全角文字や日本語などの無効な文字が含まれています。半角英数字のキーのみを入力してください。');
  }
  return cleaned;
};

// 指数バックオフ付きfetchヘルパー（一時的なスロットリング時に自動リトライ）
const fetchWithBackoff = async (url, options, maxRetries = 3) => {
  let delay = 1000;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(url, options);
    if (response.ok || (response.status !== 429 && response.status !== 503) || attempt === maxRetries) {
      return response;
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
    delay *= 2;
  }
};

// Gemini API呼び出しヘルパー（入力不要の裏側サーバープロキシ / 自動認証に対応）
const callGeminiGenerateContent = async (cleanKey, preferredModel, payload) => {
  const fallbackModels = ['gemini-3-flash-preview', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];
  const primary = (preferredModel || '').trim() || 'gemini-3-flash-preview';

  // 1. カスタムAPIキーが未入力の場合：まず裏側のサーバーAPI (/api/gemini) を呼び出し、未設置環境では自動認証へフォールバック
  if (!cleanKey) {
    try {
      const proxyRes = await fetchWithBackoff('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: primary, payload }),
      });

      if (proxyRes.ok) {
        return await proxyRes.json();
      }

      if (proxyRes.status !== 404 && proxyRes.status !== 405) {
        const errData = await proxyRes.json().catch(() => ({}));
        const errMsg = errData.error?.message || errData.error || proxyRes.statusText;
        throw new Error(`Server API Error (${proxyRes.status}): ${errMsg}`);
      }
    } catch (proxyErr) {
      if (proxyErr.message && proxyErr.message.startsWith('Server API Error')) {
        throw proxyErr;
      }
      // /api/gemini が存在しない環境（プレビュー環境等）の場合は下の直接呼び出しへフォールバック
    }

    const runtimeCandidates = ['gemini-3-flash-preview', ...fallbackModels.filter((m) => m !== 'gemini-3-flash-preview')];
    let lastRuntimeError = null;
    for (const model of runtimeCandidates) {
      const response = await fetchWithBackoff(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      if (response.ok) {
        return await response.json();
      }

      const errData = await response.json().catch(() => ({}));
      const errMsg = errData.error?.message || response.statusText;
      lastRuntimeError = new Error(`Gemini Error (${response.status}): ${errMsg}`);

      if (response.status !== 404) {
        throw lastRuntimeError;
      }
    }
    throw lastRuntimeError || new Error('AIサーバーとの通信に失敗しました。');
  }

  // 2. カスタムAPIキーが指定されている場合：そのキーで直接呼び出し
  const candidates = [primary, ...fallbackModels.filter((m) => m !== primary)];
  let lastError = null;
  for (const model of candidates) {
    const response = await fetchWithBackoff(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    if (response.ok) {
      return await response.json();
    }

    const errData = await response.json().catch(() => ({}));
    const errMsg = errData.error?.message || response.statusText;
    lastError = new Error(`Gemini Error (${response.status}): ${errMsg}`);

    if (response.status !== 404) {
      throw lastError;
    }
  }

  throw lastError || new Error('Gemini APIの呼び出しに失敗しました。');
};

// AIの出力から安全にJSONを抽出し、LaTeXのバックスラッシュ崩れなどを修復してパースするヘルパー
const extractAndParseJson = (rawText) => {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('AIからの応答が空でした。');
  }

  let cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (codeBlockMatch) {
    cleaned = codeBlockMatch[1].trim();
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  // 左から右へ2文字ペア（\ + 次の1文字）で走査し、二重エスケープを防ぎつつLaTeXの単一バックスラッシュを修復
  const sanitizeJsonEscapes = (str) => {
    return str.replace(/\\([\s\S])/g, (match, nextChar, offset, fullStr) => {
      if (nextChar === '\\' || nextChar === '"' || nextChar === '/') {
        return match;
      }
      if (nextChar === 'u') {
        const hex = fullStr.slice(offset + 2, offset + 6);
        return /^[0-9a-fA-F]{4}$/.test(hex) ? match : '\\\\u';
      }
      if (nextChar === 'f' || nextChar === 'b') {
        const after = fullStr[offset + 2] || '';
        return /[a-zA-Z]/.test(after) ? `\\\\${nextChar}` : match;
      }
      if (nextChar === 't' || nextChar === 'r' || nextChar === 'n') {
        const rest = fullStr.slice(offset + 1);
        if (/^(?:theta|times|text|tau|tan|to|tilde|top|triangle|therefore|tfrac|textstyle|rho|right|rightarrow|Rightarrow|rangle|rceil|rfloor|rm|nu|neq|ne|nabla|neg|notin|ni|natural|nwarrow)(?![a-zA-Z])/.test(rest)) {
          return `\\\\${nextChar}`;
        }
        return match;
      }
      return `\\\\${nextChar}`;
    });
  };

  const sanitized = sanitizeJsonEscapes(cleaned);

  try {
    return JSON.parse(sanitized);
  } catch (e1) {
    const withoutTrailingCommas = sanitized.replace(/,(\s*[}\]])/g, '$1');
    const fixedNewlines = withoutTrailingCommas.replace(/"([^"\\]*(\\.[^"\\]*)*)"/g, (m) =>
      m.replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\t/g, '\\t')
    );
    try {
      return JSON.parse(fixedNewlines);
    } catch (e2) {
      throw new Error(`解析データの読み取りに失敗しました。もう一度お試しください。\n(詳細: ${e1.message})`);
    }
  }
};

// 解析結果JSONを安全に正規化する
const normalizeAnalysisData = (raw) => {
  const quizzes = Array.isArray(raw?.quizzes) && raw.quizzes.length > 0
    ? raw.quizzes.map((q, idx) => ({
        id: q.id || idx + 1,
        question: q.question || `問題 ${idx + 1}`,
        options: Array.isArray(q.options) && q.options.length >= 2
          ? q.options
          : ['選択肢A', '選択肢B', '選択肢C', '選択肢D'],
        verification: q.verification || '',
        correctIndex: typeof q.correctIndex === 'number' && q.correctIndex >= 0 ? q.correctIndex : 0,
        explanation: q.explanation || '解説はありません。'
      }))
    : raw?.practiceQuestion && raw.practiceQuestion !== '-'
      ? [{
          id: 1,
          question: raw.practiceQuestion,
          options: ['解答を確認して自己採点する（正解できた）', 'まだ少し不安・間違えた'],
          verification: '',
          correctIndex: 0,
          explanation: raw.practiceAnswer || ''
        }]
      : [];

  const keySymbols = Array.isArray(raw?.keySymbols)
    ? raw.keySymbols
        .filter((item) => item && (item.symbol || item.meaning))
        .map((item) => ({
          symbol: item.symbol || '',
          meaning: item.meaning || '',
          unit: item.unit || '-'
        }))
    : [];

  return {
    title: raw?.title || '無題の物理ノート',
    field: raw?.field || '高校物理',
    summary: Array.isArray(raw?.summary) ? raw.summary : ['要点が抽出されませんでした。'],
    keySymbols,
    explanation: raw?.explanation || '',
    quizzes,
    difficulty: raw?.difficulty || null
  };
};

// ユーザー設定可能な物理問題の難易度レベル定義
const DIFFICULTY_LEVELS = {
  basic: {
    id: 'basic',
    label: '基礎・教科書',
    shortLabel: '基礎',
    description: '基本公式の適用・単位・物理現象の定性的理解を固めるレベル',
    badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
    darkBadgeColor: 'bg-sky-950/70 text-sky-300 border-sky-800',
    promptRule: '【出題難易度：物理 基礎・教科書レベル】教科書の基本例題レベルにしてください。公式の直接適用、SI単位の変換、ベクトルの向きや基本法則の定性的な理解を問う問題を中心にし、複雑な文字式変形は避けてください。'
  },
  standard: {
    id: 'standard',
    label: '標準・定期テスト',
    shortLabel: '標準',
    description: '座標軸の設定・立式（運動方程式や保存則など）を問うレベル',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    darkBadgeColor: 'bg-emerald-950/70 text-emerald-300 border-emerald-800',
    promptRule: '【出題難易度：物理 標準・定期テストレベル】高校物理の定期考査レベルにしてください。正の向きの設定、力のつり合い・運動方程式・エネルギー保存・熱力学第一法則・キルヒホッフの法則など、正しい立式と符号処理が問われる問題にしてください。'
  },
  advanced: {
    id: 'advanced',
    label: '応用・入試標準',
    shortLabel: '応用',
    description: '文字式での導出・グラフ選択・複数法則の組み合わせレベル',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    darkBadgeColor: 'bg-orange-950/70 text-orange-300 border-orange-800',
    promptRule: '【出題難易度：物理 応用・共通テスト〜入試標準レベル】数値代入ではなく文字式での導出、物理量の変化を表すグラフの選択、複数の法則（例：運動量保存＋力学的エネルギー保存、電磁誘導＋回路方程式）を組み合わせる実戦問題を作成し、符号ミスや係数違いの紛らわしいダミー選択肢を入れてください。'
  },
  expert: {
    id: 'expert',
    label: '発展・難関大',
    shortLabel: '発展',
    description: '本質的理解・極限チェック・高度な物理的考察を問うレベル',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    darkBadgeColor: 'bg-rose-950/70 text-rose-300 border-rose-800',
    promptRule: '【出題難易度：物理 発展・難関大入試レベル】難関国公立・早慶レベルの歯ごたえのある物理問題にしてください。相対運動・慣性力・単振動の復元力・コンデンサーのエネルギー収支・波の干渉条件など、現象の本質的理解と極限（0や∞）での振る舞い考察を問う良問を作成してください。'
  }
};

// 30秒理解度セルフチェックアンケート項目（物理特化）
const SURVEY_ITEMS = [
  {
    id: 'clarity',
    question: '1. この物理現象のイメージと公式が「なぜ成り立つか」腑に落ちた？',
    options: [
      { label: 'スッキリ理解！', score: 100 },
      { label: 'だいたいOK', score: 50 },
      { label: 'まだモヤモヤ', score: 0 }
    ]
  },
  {
    id: 'explain',
    question: '2. 図を描きながら、登場する文字や正の向きを友達に説明できそう？',
    options: [
      { label: '説明できる！', score: 100 },
      { label: '少し迷いそう', score: 50 },
      { label: 'まだ難しい', score: 0 }
    ]
  },
  {
    id: 'apply',
    question: '3. 問題の条件や文字が変わっても、自分で式を立てられそう？',
    options: [
      { label: '自信あり！', score: 100 },
      { label: '半分くらい', score: 50 },
      { label: '不安がある', score: 0 }
    ]
  }
];

// ユーザー学習プロフィールの初期読み込み（localStorage）
const loadUserProfile = () => {
  const defaults = {
    difficulty: 'standard',
    studyGoal: '',
    totalAnswered: 0,
    totalCorrect: 0
  };
  try {
    const saved = localStorage.getItem('bansho_user_profile');
    if (!saved) return defaults;
    const parsed = JSON.parse(saved);
    return {
      difficulty: DIFFICULTY_LEVELS[parsed.difficulty] ? parsed.difficulty : 'standard',
      studyGoal: typeof parsed.studyGoal === 'string' ? parsed.studyGoal : '',
      totalAnswered: typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      totalCorrect: typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0
    };
  } catch {
    return defaults;
  }
};

// 共有用データのUTF-8対応Base64URL変換・圧縮・短縮URLエンコード・デコード
const uint8ToBase64Url = (bytes) => {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const base64UrlToUint8 = (str) => {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

// 問題演習に必要な最小データに絞り込み＋Deflate圧縮して短縮共有リンクを生成
const encodeShareUrl = async (obj) => {
  const compactPayload = {
    t: obj.title || '共有問題',
    d: obj.difficulty || 'standard',
    s: obj.creatorScore ?? null,
    q: (obj.quizzes || []).map((item) => ({
      q: item.question,
      o: item.options,
      c: item.correctIndex,
      e: item.explanation
    }))
  };

  const jsonStr = JSON.stringify(compactPayload);
  const rawBytes = new TextEncoder().encode(jsonStr);
  let token = '';

  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(rawBytes);
    writer.close();
    const compressedBuf = await new Response(cs.readable).arrayBuffer();
    token = 'z.' + uint8ToBase64Url(new Uint8Array(compressedBuf));
  } else {
    token = 'r.' + uint8ToBase64Url(rawBytes);
  }

  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  return `${baseUrl}?q=${token}`;
};

// 短縮共有URL・短縮トークン・旧BANSHOコードのいずれからも問題データを復元
const decodeSharePayload = async (inputStr) => {
  let trimmed = (inputStr || '').trim();
  if (!trimmed) {
    throw new Error('共有リンクまたはコードを入力してください。');
  }

  // 旧形式（BANSHO-...）との後方互換性を維持
  if (trimmed.startsWith('BANSHO-')) {
    const base64 = trimmed.slice('BANSHO-'.length).replace(/\s+/g, '');
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const jsonStr = new TextDecoder().decode(bytes);
    return JSON.parse(jsonStr);
  }

  // URL全体が貼り付けられた場合は ?q=... のパラメータ部分を抽出
  let token = trimmed;
  if (trimmed.includes('?q=') || trimmed.includes('&q=')) {
    try {
      const urlObj = new URL(trimmed);
      token = urlObj.searchParams.get('q') || '';
    } catch {
      const match = trimmed.match(/[?&]q=([^&\s]+)/);
      token = match ? decodeURIComponent(match[1]) : '';
    }
  }

  if (!token) {
    throw new Error('有効な共有パラメータが見つかりませんでした。');
  }

  const isCompressed = token.startsWith('z.');
  const rawToken = (token.startsWith('z.') || token.startsWith('r.')) ? token.slice(2) : token;
  let bytes = base64UrlToUint8(rawToken.replace(/\s+/g, ''));

  if (isCompressed) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('お使いのブラウザは圧縮リンクの展開に対応していません。');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const decompressedBuf = await new Response(ds.readable).arrayBuffer();
    bytes = new Uint8Array(decompressedBuf);
  }

  const jsonStr = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(jsonStr);

  // 短縮キー構造（t, d, s, q）から標準オブジェクトへ復元
  if (Array.isArray(parsed.q)) {
    return {
      title: parsed.t || '共有された問題セット',
      difficulty: parsed.d || 'standard',
      creatorScore: parsed.s ?? null,
      summary: ['共有リンクから読み込まれた問題セットです。まずは演習に挑戦してみよう！'],
      explanation: '友達から共有された4択テストです。全問解いて理解度スコアをチェックしよう！',
      quizzes: parsed.q.map((item, idx) => ({
        id: idx + 1,
        question: item.q,
        options: item.o,
        correctIndex: item.c,
        explanation: item.e
      }))
    };
  }

  return parsed;
};

// --- 学習履歴ストレージ管理（localStorage） ---
const STORAGE_HISTORY_KEY = 'bansho_study_history';
const STORAGE_ACTIVE_ID_KEY = 'bansho_active_study_id';
const MAX_HISTORY_ITEMS = 25;

const loadStudyHistory = () => {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const formatHistoryDate = (isoStr) => {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${month}/${day} ${hours}:${minutes}`;
  } catch {
    return '';
  }
};

// スマホの高画質写真でもVercelの4.5MB通信上限(413エラー)を超えないよう自動リサイズ＆JPEG圧縮するヘルパー
const getBase64Data = (file) =>
  new Promise((resolve, reject) => {
    const fallbackWithFileReader = () => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result !== 'string') {
          reject(new Error('画像の読み込みに失敗しました。'));
          return;
        }
        const commaIdx = result.indexOf(',');
        const data = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
        resolve({
          mimeType: file.type || 'image/jpeg',
          data,
          compressedSizeKB: Math.round((data.length * 0.75) / 1024)
        });
      };
      reader.onerror = () => reject(new Error('画像ファイルの読み取りエラー'));
      reader.readAsDataURL(file);
    };

    try {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        try {
          const renderCompressed = (maxDim, quality) => {
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            // 透過PNG等が黒塗りにならないよう白背景で初期化
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            return dataUrl.split(',')[1];
          };

          // 手書き数式がくっきり読める解像度(1280px・品質0.8)で圧縮（通常150〜400KB程度）
          let base64 = renderCompressed(1280, 0.8);
          // 万が一まだ2.5MBを超える超高密度画像の場合はさらに軽量化
          if (base64.length > 2.5 * 1024 * 1024) {
            base64 = renderCompressed(960, 0.65);
          }

          resolve({
            mimeType: 'image/jpeg',
            data: base64,
            compressedSizeKB: Math.round((base64.length * 0.75) / 1024)
          });
        } catch {
          fallbackWithFileReader();
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        fallbackWithFileReader();
      };

      img.src = objectUrl;
    } catch {
      fallbackWithFileReader();
    }
  });

// ES2015ターゲット環境でも警告が出ないよう安全に環境変数・グローバル変数を参照
const getDefaultApiKey = () => {
  try {
    if (typeof process !== 'undefined' && process.env) {
      return process.env.VITE_GEMINI_API_KEY || process.env.REACT_APP_GEMINI_API_KEY || '';
    }
  } catch {
    // ignore
  }
  try {
    if (typeof window !== 'undefined' && typeof window.__GEMINI_API_KEY__ === 'string') {
      return window.__GEMINI_API_KEY__;
    }
  } catch {
    // ignore
  }
  return '';
};

const ENV_GEMINI_API_KEY = getDefaultApiKey();

export default function App() {
  const katexLoaded = useKatex();
  const [apiKey, setApiKey] = useState(() => {
    if (typeof window !== 'undefined') {
      const urlKey = new URLSearchParams(window.location.search).get('k');
      if (urlKey && urlKey.trim()) {
        return urlKey.trim();
      }
    }
    return localStorage.getItem('bansho_api_key') || ENV_GEMINI_API_KEY || '';
  });
  const [geminiModel, setGeminiModel] = useState(() => localStorage.getItem('bansho_gemini_model') || 'gemini-3.5-flash-lite');
  const [userProfile, setUserProfile] = useState(() => loadUserProfile());
  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('bansho_theme_mode') || 'light');
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  );

  // 保存済み学習履歴の初期読み込み（前回開いていたノートがあれば自動復元）
  const [initialRestore] = useState(() => {
    const history = loadStudyHistory();
    const hasShareParam =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('q');
    if (hasShareParam || history.length === 0) {
      return { history, activeItem: null };
    }
    const savedActiveId = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
    const activeItem =
      history.find((item) => item.id === savedActiveId) || history[0] || null;
    return { history, activeItem };
  });

  const [studyHistory, setStudyHistory] = useState(initialRestore.history);
  const [currentStudyId, setCurrentStudyId] = useState(
    initialRestore.activeItem ? initialRestore.activeItem.id : null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [imageData, setImageData] = useState(null); // { mimeType, data, compressedSizeKB }
  
  // スマホでは 'scan' | 'analysis' | 'quiz' | 'chat' の4タブで切り替え
  const [activeTab, setActiveTab] = useState('scan');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(() =>
    initialRestore.activeItem ? initialRestore.activeItem.analysisResult : null
  );
  
  // 演習クイズ＆理解度アンケート状態（履歴から自動復元）
  const [userAnswers, setUserAnswers] = useState(() =>
    initialRestore.activeItem?.userAnswers || {}
  ); // { [quizIndex]: selectedOptionIndex }
  const [surveyAnswers, setSurveyAnswers] = useState(() =>
    initialRestore.activeItem?.surveyAnswers || {}
  ); // { [surveyId]: score }
  const [isGeneratingMoreQuizzes, setIsGeneratingMoreQuizzes] = useState(false);
  const [verifyingQuizIndex, setVerifyingQuizIndex] = useState(null);
  const [quizVerifyResults, setQuizVerifyResults] = useState({}); // { [quizIndex]: { isValid, reason } }

  // 問題共有・インポートモーダル状態
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [sharePreviewMode, setSharePreviewMode] = useState('question'); // 'question' | 'result'
  const [generatedShareUrl, setGeneratedShareUrl] = useState('');
  const [copiedType, setCopiedType] = useState(null); // 'text' | 'url' | null
  const [copiedKeyLink, setCopiedKeyLink] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importCodeInput, setImportCodeInput] = useState('');
  const [importError, setImportError] = useState('');
  
  const [chatHistory, setChatHistory] = useState(() =>
    initialRestore.activeItem?.chatHistory || []
  );
  const [currentMessage, setCurrentMessage] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const chatEndRef = useRef(null);

  // 設定をlocalStorageに自動保存（URLの ?k=... で渡された場合はアドレスバーから消去）
  useEffect(() => {
    localStorage.setItem('bansho_api_key', apiKey);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('k')) {
        url.searchParams.delete('k');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    }
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem('bansho_gemini_model', geminiModel);
  }, [geminiModel]);

  // ユーザー学習データ（希望難易度・目標・累計実績）を自動保存
  useEffect(() => {
    try {
      localStorage.setItem('bansho_user_profile', JSON.stringify(userProfile));
    } catch (e) {
      // ignore storage error
    }
  }, [userProfile]);

  // 外観テーマの保存とOSダークモード変更の監視
  useEffect(() => {
    localStorage.setItem('bansho_theme_mode', themeMode);
  }, [themeMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => setSystemPrefersDark(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemPrefersDark);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
      document.title = '物理わかるくん';
    }
  }, [isDark]);

  const toggleQuickTheme = () => {
    setThemeMode(isDark ? 'light' : 'dark');
  };

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory]);

  // 共有リンク（?q=...）経由でアクセスされた場合に自動で問題を読み込んで演習画面を開く
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sharedParam = params.get('q');
    if (!sharedParam) return;

    let cancelled = false;
    (async () => {
      try {
        const decoded = await decodeSharePayload(sharedParam);
        if (cancelled) return;
        if (decoded && decoded.title && Array.isArray(decoded.quizzes) && decoded.quizzes.length > 0) {
          const normalized = normalizeAnalysisData(decoded);
          const restoredResult = {
            ...normalized,
            sharedFromScore: decoded.creatorScore ?? null
          };
          const initialChats = [{
            role: 'model',
            text: `共有リンクから問題セット「${normalized.title}」を読み込んだよ！${decoded.creatorScore !== null && decoded.creatorScore !== undefined ? `（共有してくれた人の理解度スコアは ${decoded.creatorScore}点 だったみたい！）` : ''}さっそく問題に挑戦して理解度をチェックしよう！`
          }];
          const newId = `study_${Date.now()}`;
          const newEntry = {
            id: newId,
            updatedAt: new Date().toISOString(),
            analysisResult: restoredResult,
            userAnswers: {},
            surveyAnswers: {},
            chatHistory: initialChats,
            masteryScore: 0,
            hasQuizProgress: false
          };

          setStudyHistory((prev) => [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS));
          setCurrentStudyId(newId);
          setAnalysisResult(restoredResult);
          setUserAnswers({});
          setSurveyAnswers({});
          setChatHistory(initialChats);
          setActiveTab('quiz');
          window.history.replaceState({}, '', window.location.pathname);
        }
      } catch (err) {
        console.error('共有リンクの自動読み込みに失敗しました:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const currentDifficultyInfo = DIFFICULTY_LEVELS[userProfile.difficulty] || DIFFICULTY_LEVELS.standard;
  const difficultyOrder = ['basic', 'standard', 'advanced', 'expert'];
  const currentDifficultyIndex = difficultyOrder.indexOf(currentDifficultyInfo.id);
  const nextDifficultyInfo = currentDifficultyIndex < difficultyOrder.length - 1
    ? DIFFICULTY_LEVELS[difficultyOrder[currentDifficultyIndex + 1]]
    : null;

  // --- 理解度スコアのリアルタイム算出 ---
  const quizzes = analysisResult?.quizzes || [];
  const totalQuizzes = quizzes.length;
  const answeredQuizCount = Object.keys(userAnswers).length;
  const correctQuizCount = quizzes.reduce((acc, q, idx) => {
    return acc + (userAnswers[idx] === q.correctIndex ? 1 : 0);
  }, 0);
  const accuracyRate = totalQuizzes > 0 ? Math.round((correctQuizCount / totalQuizzes) * 100) : 0;

  const answeredSurveyCount = Object.keys(surveyAnswers).length;
  const surveyRate = answeredSurveyCount > 0
    ? Math.round(Object.values(surveyAnswers).reduce((a, b) => a + b, 0) / SURVEY_ITEMS.length)
    : 0;

  // 総合理解度スコア（テスト正答率60% + 理解度アンケート40%）
  const hasQuizProgress = answeredQuizCount > 0 || answeredSurveyCount > 0;
  const masteryScore = Math.round(accuracyRate * 0.6 + surveyRate * 0.4);

  // 学習履歴リストとアクティブIDをlocalStorageへ自動同期保存
  useEffect(() => {
    try {
      if (currentStudyId) {
        localStorage.setItem(STORAGE_ACTIVE_ID_KEY, currentStudyId);
      } else {
        localStorage.removeItem(STORAGE_ACTIVE_ID_KEY);
      }
    } catch {
      // ignore storage error
    }
  }, [currentStudyId]);

  useEffect(() => {
    if (!currentStudyId || !analysisResult) return;
    setStudyHistory((prev) => {
      const idx = prev.findIndex((item) => item.id === currentStudyId);
      if (idx === -1) return prev;
      const updated = [...prev];
      updated[idx] = {
        ...updated[idx],
        analysisResult,
        userAnswers,
        surveyAnswers,
        chatHistory,
        masteryScore,
        hasQuizProgress
      };
      try {
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage error
      }
      return updated;
    });
  }, [currentStudyId, analysisResult, userAnswers, surveyAnswers, chatHistory, masteryScore, hasQuizProgress]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(studyHistory));
    } catch {
      // ignore storage error
    }
  }, [studyHistory]);

  // 画像選択時のハンドラー（自動で軽量圧縮して413エラーを防止）
  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImageFile(file);
      const previewUrl = URL.createObjectURL(file);
      setImagePreviewUrl(previewUrl);
      const compressed = await getBase64Data(file);
      setImageData(compressed);
    } catch (err) {
      alert(err.message || '画像の読み込みに失敗しました。');
    }
  };

  // サンプル物理問題で即座に動作確認するハンドラー
  const handleLoadSample = () => {
    const sampleData = normalizeAnalysisData({
      title: 'なめらかな斜面上の物体の運動（力学）',
      field: '力学（運動方程式）',
      summary: [
        '斜面に沿って下向きを正の向き（$x$ 軸）にとり、重力を斜面に平行な成分 $mg\\sin\\theta$ と垂直な成分 $mg\\cos\\theta$ に分解する。',
        '垂直抗力 $N$ は斜面に垂直な方向のつり合いより $N = mg\\cos\\theta$ となる。',
        '斜面に沿った運動方程式は $ma = mg\\sin\\theta$ となり、加速度は質量 $m$ によらず $a = g\\sin\\theta$ で一定になる。'
      ],
      keySymbols: [
        { symbol: '$m$', meaning: '物体の質量', unit: '$\\mathrm{kg}$' },
        { symbol: '$g$', meaning: '重力加速度の大きさ', unit: '$\\mathrm{m/s^2}$' },
        { symbol: '$\\theta$', meaning: '水平面と斜面のなす角', unit: '$\\mathrm{rad}$ または ${}^\\circ$' },
        { symbol: '$N$', meaning: '斜面から受ける垂直抗力', unit: '$\\mathrm{N}$' }
      ],
      explanation: '斜面の問題では**「座標軸のとり方」**が最大のポイントです。\n\n1. **座標軸の設定**: 物体は斜面に沿って動くので、斜面に平行（下向き）を $x$ 軸、斜面に垂直（上向き）を $y$ 軸にとります。\n2. **力の分解**: 重力 $mg$（鉛直下向き）を $x$ 成分と $y$ 成分に分解すると、角度 $\\theta$ の位置関係からそれぞれ $mg\\sin\\theta$、$mg\\cos\\theta$ になります。\n3. **立式**: 垂直方向は動かないので $N - mg\\cos\\theta = 0$。斜面方向は運動方程式 $ma = mg\\sin\\theta$ より $a = g\\sin\\theta$ が求まります。',
      difficulty: userProfile.difficulty,
      quizzes: [
        {
          id: 1,
          question: '傾角 $\\theta$ のなめらかな斜面上をすべり降りる質量 $m$ の物体が、斜面から受ける垂直抗力の大きさ $N$ はどれか。ただし、重力加速度の大きさを $g$ とする。',
          options: [
            '$mg\\cos\\theta$',
            '$mg\\sin\\theta$',
            '$mg\\tan\\theta$',
            '$\\frac{mg}{\\cos\\theta}$'
          ],
          verification: '斜面に垂直な方向には加速度が生じないため力のつり合いが成立する。重力 mg の斜面に垂直な成分は mg cosθ であり、単位は [N] で一致。',
          correctIndex: 0,
          explanation: '斜面に垂直な方向には物体は動かないため、垂直抗力 $N$ と重力の垂直成分 $mg\\cos\\theta$ がつり合います。よって $N = mg\\cos\\theta$ です。'
        },
        {
          id: 2,
          question: '同じ斜面上を質量 $2m$ の物体がすべり降りるとき、その加速度の大きさは質量 $m$ の場合と比べてどうなるか。',
          options: [
            '変わらず $g\\sin\\theta$ である',
            '2倍の $2g\\sin\\theta$ になる',
            '半分の $\\frac{1}{2}g\\sin\\theta$ になる',
            '4倍の $4g\\sin\\theta$ になる'
          ],
          verification: '運動方程式 (2m)a = (2m)g sinθ より両辺の 2m が約分され、a = g sinθ となる。',
          correctIndex: 0,
          explanation: '運動方程式は $(2m)a = (2m)g\\sin\\theta$ となり、両辺の質量 $2m$ が約分されるため、加速度は質量によらず $a = g\\sin\\theta$ のまま変わりません。'
        }
      ]
    });

    const initialChats = [{
      role: 'model',
      text: `サンプルノート「${sampleData.title}」を読み込んだよ！要点・解説や理解度診断テストを試してみてね。`
    }];
    const newId = `study_${Date.now()}`;
    const newEntry = {
      id: newId,
      updatedAt: new Date().toISOString(),
      analysisResult: sampleData,
      userAnswers: {},
      surveyAnswers: {},
      chatHistory: initialChats,
      masteryScore: 0,
      hasQuizProgress: false
    };

    setStudyHistory((prev) => [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS));
    setCurrentStudyId(newId);
    setAnalysisResult(sampleData);
    setUserAnswers({});
    setSurveyAnswers({});
    setQuizVerifyResults({});
    setChatHistory(initialChats);
    setActiveTab('analysis');
  };

  // ノート画像のAI解析を実行
  const analyzeImage = async () => {
    if (!imageData) return;

    setIsAnalyzing(true);
    try {
      const cleanKey = sanitizeAndValidateApiKey(apiKey);
      const goalNote = userProfile.studyGoal
        ? `生徒の学習目標は「${userProfile.studyGoal}」です。`
        : '';

      const systemInstruction = `あなたは高校物理・大学受験物理の専門AI家庭教師「物理わかるくん」です。
生徒が撮影した物理のノートやプリントの画像を読み取り、物理法則・公式・文字の定義・符号の向きを正確に整理して解説してください。
${currentDifficultyInfo.promptRule}
${goalNote}

【厳守ルール】
1. 数式や物理記号は必ず半角の $...$ （インライン）または $$...$$ （ディスプレイ）で囲んだLaTeX形式で記述すること（例: $F = ma$, $\\frac{1}{2}mv^2$, $\\Delta U = Q - W$）。
2. ハルシネーション（計算ミスや正解番号ズレ）を防ぐため、各クイズ問題では必ず 'correctIndex' を決める前に、'verification' フィールドで「①使う物理法則と立式 → ②途中計算 → ③単位(次元)と符号の検算 → ④options[correctIndex]の文字列と一致確認」を書き出してから、その正解のインデックス(0〜3)を 'correctIndex' に指定すること。
3. 出力は必ず以下のJSONスキーマのみを返し、余計な前置きやマークダウン外の解説文は書かないこと。

{
  "title": "単元やテーマの簡潔なタイトル",
  "field": "分野名（例: 力学、熱力学、波動、電磁気、原子）",
  "summary": ["要点1（数式は$...$）", "要点2", "要点3"],
  "keySymbols": [
    { "symbol": "$v$", "meaning": "速度", "unit": "$\\mathrm{m/s}$" }
  ],
  "explanation": "初学者にも腑に落ちるステップバイステップの詳しい物理解説（座標軸のとり方、力の図示、立式の理由など）",
  "quizzes": [
    {
      "id": 1,
      "question": "問題文",
      "options": ["選択肢0", "選択肢1", "選択肢2", "選択肢3"],
      "verification": "①立式 → ②途中計算 → ③単位・符号チェック → ④正解選択肢の確認",
      "correctIndex": 0,
      "explanation": "なぜその選択肢が正解で、他の選択肢が間違いなのかの詳しい解説"
    }
  ]
}`;

      const payload = {
        systemInstruction: {
          parts: [{ text: systemInstruction }]
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: 'この物理ノート・プリントの画像を解析し、要点整理・登場する文字一覧・詳しい解説・確認用の4択問題（3問）をJSON形式で作成してください。'
              },
              {
                inlineData: {
                  mimeType: imageData.mimeType,
                  data: imageData.data
                }
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json'
        }
      };

      const data = await callGeminiGenerateContent(cleanKey, geminiModel, payload);
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = extractAndParseJson(rawText);
      const normalized = normalizeAnalysisData({
        ...parsed,
        difficulty: userProfile.difficulty
      });

      const initialChats = [
        {
          role: 'model',
          text: `「${normalized.title}」（${normalized.field}）のノートを解析したよ！わからない式変形や「なぜこの向きが正なの？」など、なんでも聞いてね。`
        }
      ];

      const newId = `study_${Date.now()}`;
      const newEntry = {
        id: newId,
        updatedAt: new Date().toISOString(),
        analysisResult: normalized,
        userAnswers: {},
        surveyAnswers: {},
        chatHistory: initialChats,
        masteryScore: 0,
        hasQuizProgress: false
      };

      setStudyHistory((prev) => [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS));
      setCurrentStudyId(newId);
      setAnalysisResult(normalized);
      setUserAnswers({});
      setSurveyAnswers({});
      setQuizVerifyResults({});
      setChatHistory(initialChats);
      setActiveTab('analysis');
    } catch (err) {
      alert(`解析中にエラーが発生しました。\n\n【詳細】\n${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // クイズ選択肢を選んだときの処理
  const handleSelectQuizOption = (quizIdx, optionIdx) => {
    const isFirstAttempt = userAnswers[quizIdx] === undefined;
    setUserAnswers((prev) => ({
      ...prev,
      [quizIdx]: optionIdx
    }));

    if (isFirstAttempt && analysisResult?.quizzes?.[quizIdx]) {
      const isCorrect = optionIdx === analysisResult.quizzes[quizIdx].correctIndex;
      setUserProfile((prev) => ({
        ...prev,
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0)
      }));
    }
  };

  // AI再検算チェック＆自動修正ボタンのハンドラー
  const handleVerifyQuiz = async (quizIdx) => {
    const targetQuiz = analysisResult?.quizzes?.[quizIdx];
    if (!targetQuiz || verifyingQuizIndex !== null) return;

    setVerifyingQuizIndex(quizIdx);
    try {
      const cleanKey = sanitizeAndValidateApiKey(apiKey);
      const prompt = `あなたは厳格な物理の検算官です。以下の4択問題について、まず提示されている「現在の正解設定」を鵜呑みにせず、ゼロから自分で立式・途中計算・単位（次元）チェックを行ってください。
その後、現在の正解設定と解説が物理的・数学的に100%正しいか判定してください。もし計算ミス、符号ミス、選択肢と正解番号のズレ、あるいは選択肢の中に正解がない不備があれば、修正版の選択肢・正解番号・解説を出力してください。

【問題文】
${targetQuiz.question}

【現在の選択肢】
0: ${targetQuiz.options[0]}
1: ${targetQuiz.options[1]}
2: ${targetQuiz.options[2]}
3: ${targetQuiz.options[3]}

【現在の正解番号】
${targetQuiz.correctIndex} (${targetQuiz.options[targetQuiz.correctIndex] || '不明'})

【現在の解説】
${targetQuiz.explanation}

必ず以下のJSONのみを出力してください（数式は半角$...$で囲むこと）：
{
  "isValid": true または false,
  "reason": "検算結果の簡潔な説明（どこをどう検算したか）",
  "fixedQuestion": "修正が必要な場合の問題文（不要なら元の問題文）",
  "fixedOptions": ["選択肢0", "選択肢1", "選択肢2", "選択肢3"],
  "fixedCorrectIndex": 0,
  "fixedExplanation": "検算済みの正確な解説"
}`;

      const payload = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      };

      const data = await callGeminiGenerateContent(cleanKey, geminiModel, payload);
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = extractAndParseJson(rawText);

      const isValid = Boolean(parsed.isValid);
      setQuizVerifyResults((prev) => ({
        ...prev,
        [quizIdx]: {
          isValid,
          reason: parsed.reason || (isValid ? '立式・計算・単位すべて一致しました。' : '誤りを検出したため自動修正しました。')
        }
      }));

      if (!isValid && Array.isArray(parsed.fixedOptions) && parsed.fixedOptions.length >= 2) {
        setAnalysisResult((prev) => {
          if (!prev) return prev;
          const nextQuizzes = [...prev.quizzes];
          nextQuizzes[quizIdx] = {
            ...nextQuizzes[quizIdx],
            question: parsed.fixedQuestion || nextQuizzes[quizIdx].question,
            options: parsed.fixedOptions,
            correctIndex: typeof parsed.fixedCorrectIndex === 'number' ? parsed.fixedCorrectIndex : nextQuizzes[quizIdx].correctIndex,
            explanation: parsed.fixedExplanation || nextQuizzes[quizIdx].explanation
          };
          return { ...prev, quizzes: nextQuizzes };
        });
      }
    } catch (err) {
      alert(`再検算中にエラーが発生しました: ${err.message}`);
    } finally {
      setVerifyingQuizIndex(null);
    }
  };

  // 類題の追加生成または難易度アップ挑戦
  const handleGenerateMoreQuizzes = async (targetDifficultyId = userProfile.difficulty, replaceExisting = false) => {
    if (!analysisResult || isGeneratingMoreQuizzes) return;

    setIsGeneratingMoreQuizzes(true);
    try {
      const cleanKey = sanitizeAndValidateApiKey(apiKey);
      const diffInfo = DIFFICULTY_LEVELS[targetDifficultyId] || currentDifficultyInfo;

      if (targetDifficultyId !== userProfile.difficulty) {
        setUserProfile((prev) => ({ ...prev, difficulty: targetDifficultyId }));
      }

      const existingQuestions = (analysisResult.quizzes || []).map((q) => q.question).join('\n- ');
      const prompt = `単元「${analysisResult.title}」（分野: ${analysisResult.field}）について、新しい高校物理の4択演習問題を3問作成してください。
${diffInfo.promptRule}

【学習要点の参考】
${(analysisResult.summary || []).join('\n')}

【既存の問題（これらと重複しない別パターンの問題にすること）】
- ${existingQuestions}

【重要】
- 数式は必ず半角の $...$ で囲んだLaTeX形式で書くこと。
- 'correctIndex' を出力する前に必ず 'verification' で立式・途中計算・単位チェック・正解選択肢の確認を行うこと。
- 以下のJSONのみを出力すること：
{
  "quizzes": [
    {
      "id": 1,
      "question": "問題文",
      "options": ["選択肢0", "選択肢1", "選択肢2", "選択肢3"],
      "verification": "①立式 → ②途中計算 → ③単位・符号チェック → ④正解確認",
      "correctIndex": 0,
      "explanation": "詳しい解説"
    }
  ]
}`;

      const payload = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json'
        }
      };

      const data = await callGeminiGenerateContent(cleanKey, geminiModel, payload);
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = extractAndParseJson(rawText);
      const normalized = normalizeAnalysisData(parsed);

      if (normalized.quizzes.length > 0) {
        setAnalysisResult((prev) => {
          if (!prev) return prev;
          const combined = replaceExisting
            ? normalized.quizzes
            : [...(prev.quizzes || []), ...normalized.quizzes].map((q, idx) => ({ ...q, id: idx + 1 }));
          return {
            ...prev,
            difficulty: targetDifficultyId,
            quizzes: combined
          };
        });
        if (replaceExisting) {
          setUserAnswers({});
          setQuizVerifyResults({});
        }
      }
    } catch (err) {
      alert(`問題の生成に失敗しました: ${err.message}`);
    } finally {
      setIsGeneratingMoreQuizzes(false);
    }
  };

  // チャット送信ハンドラー
  const handleSendMessage = async (presetText = null) => {
    const textToSend = (presetText !== null ? presetText : currentMessage).trim();
    if (!textToSend || isChatting) return;

    const updatedHistory = [...chatHistory, { role: 'user', text: textToSend }];
    setChatHistory(updatedHistory);
    if (presetText === null) {
      setCurrentMessage('');
    }
    setIsChatting(true);

    try {
      const cleanKey = sanitizeAndValidateApiKey(apiKey);
      const contextSummary = analysisResult
        ? `現在学習中の単元: ${analysisResult.title}（${analysisResult.field}）\n要点:\n${(analysisResult.summary || []).join('\n')}\n解説:\n${analysisResult.explanation}`
        : '現在特定のノート画像は選択されていません。高校物理全般の質問に答えてください。';

      const systemInstruction = `あなたは親しみやすく論理的な高校物理のAI家庭教師「物理わかるくん」です。
生徒の質問に対して、直感的なイメージと厳密な数式（必ず半角 $...$ または $$...$$ のLaTeX形式）の両面からわかりやすく答えてください。
${contextSummary}`;

      const contents = updatedHistory.map((msg, idx) => {
        const parts = [{ text: msg.text }];
        if (idx === 0 && msg.role === 'user' && imageData) {
          parts.push({
            inlineData: {
              mimeType: imageData.mimeType,
              data: imageData.data
            }
          });
        }
        return {
          role: msg.role === 'user' ? 'user' : 'model',
          parts
        };
      });

      const payload = {
        systemInstruction: {
          parts: [{ text: systemInstruction }]
        },
        contents,
        generationConfig: {
          temperature: 0.4
        }
      };

      const data = await callGeminiGenerateContent(cleanKey, geminiModel, payload);
      const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'すみません、うまく回答を生成できませんでした。もう一度聞いてみてください。';

      setChatHistory((prev) => [...prev, { role: 'model', text: replyText }]);
    } catch (err) {
      setChatHistory((prev) => [
        ...prev,
        { role: 'model', text: `通信エラーが発生しました：${err.message}` }
      ]);
    } finally {
      setIsChatting(false);
    }
  };

  // 共有モーダルを開く
  const handleOpenShareModal = async (mode = 'question') => {
    if (!analysisResult) return;
    setSharePreviewMode(mode);
    setCopiedType(null);
    try {
      const url = await encodeShareUrl({
        title: analysisResult.title,
        difficulty: analysisResult.difficulty || userProfile.difficulty,
        creatorScore: mode === 'result' ? masteryScore : null,
        quizzes: analysisResult.quizzes || []
      });
      setGeneratedShareUrl(url);
      setIsShareModalOpen(true);
    } catch (err) {
      alert(`共有リンクの生成に失敗しました: ${err.message}`);
    }
  };

  // 共有コード・URLからの問題インポート
  const handleImportShare = async () => {
    setImportError('');
    try {
      const decoded = await decodeSharePayload(importCodeInput);
      const normalized = normalizeAnalysisData(decoded);
      if (!normalized.quizzes || normalized.quizzes.length === 0) {
        throw new Error('問題データが見つかりませんでした。');
      }
      const restoredResult = {
        ...normalized,
        sharedFromScore: decoded.creatorScore ?? null
      };
      const initialChats = [{
        role: 'model',
        text: `共有された問題セット「${normalized.title}」を読み込んだよ！さっそく演習に挑戦しよう！`
      }];
      const newId = `study_${Date.now()}`;
      const newEntry = {
        id: newId,
        updatedAt: new Date().toISOString(),
        analysisResult: restoredResult,
        userAnswers: {},
        surveyAnswers: {},
        chatHistory: initialChats,
        masteryScore: 0,
        hasQuizProgress: false
      };

      setStudyHistory((prev) => [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS));
      setCurrentStudyId(newId);
      setAnalysisResult(restoredResult);
      setUserAnswers({});
      setSurveyAnswers({});
      setQuizVerifyResults({});
      setChatHistory(initialChats);
      setImportCodeInput('');
      setIsImportModalOpen(false);
      setActiveTab('quiz');
    } catch (err) {
      setImportError(err.message || '共有コードの読み込みに失敗しました。');
    }
  };

  // 履歴から過去のノートを復元
  const handleSelectHistory = (item) => {
    setCurrentStudyId(item.id);
    setAnalysisResult(item.analysisResult);
    setUserAnswers(item.userAnswers || {});
    setSurveyAnswers(item.surveyAnswers || {});
    setChatHistory(item.chatHistory || []);
    setQuizVerifyResults({});
    setActiveTab('analysis');
  };

  // 履歴アイテムの削除
  const handleDeleteHistory = (id) => {
    setStudyHistory((prev) => prev.filter((item) => item.id !== id));
    if (currentStudyId === id) {
      setCurrentStudyId(null);
      setAnalysisResult(null);
      setUserAnswers({});
      setSurveyAnswers({});
      setChatHistory([]);
    }
    setConfirmDeleteId(null);
  };

  // クリップボードコピーヘルパー
  const copyToClipboard = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      alert('コピーに失敗しました。手動で選択してコピーしてください。');
    }
  };

  // スマホ用APIキー自動登録リンクのコピー
  const handleCopyAutoKeyLink = async () => {
    if (!apiKey.trim()) return;
    try {
      const url = `${window.location.origin}${window.location.pathname}?k=${encodeURIComponent(apiKey.trim())}`;
      await navigator.clipboard.writeText(url);
      setCopiedKeyLink(true);
      setTimeout(() => setCopiedKeyLink(false), 2500);
    } catch {
      alert('リンクのコピーに失敗しました。');
    }
  };

  const physicsSymbols = [
    { label: '→', insert: '\\vec{}' },
    { label: 'Δ', insert: '\\Delta ' },
    { label: 'θ', insert: '\\theta ' },
    { label: 'ω', insert: '\\omega ' },
    { label: 'λ', insert: '\\lambda ' },
    { label: 'μ', insert: '\\mu ' },
    { label: 'ρ', insert: '\\rho ' },
    { label: 'π', insert: '\\pi ' },
    { label: '√', insert: '\\sqrt{}' },
    { label: '²', insert: '^2' },
    { label: '分数', insert: '\\frac{}{}' }
  ];

  const appFontStyle = {
    fontFamily: "'コーポレート・ロゴ', 'Corporate Logo', 'Corporate Logo ver2', 'Corporate Logo ver3', 'M PLUS 1p', 'Zen Kaku Gothic New', sans-serif"
  };

  return (
    <div
      style={appFontStyle}
      className={`min-h-screen transition-colors duration-200 ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* ヘッダー */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-sm">
              <Atom className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight leading-none flex items-center gap-1.5">
                物理わかるくん
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-500">
                  AI Tutor
                </span>
              </h1>
              <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                撮るだけで物理の立式・本質・演習が身につく
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsImportModalOpen(true)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border transition ${
                isDark
                  ? 'border-slate-700 bg-slate-800 hover:bg-slate-750 text-slate-200'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
              }`}
              title="共有リンク・コードから問題を開く"
            >
              <Download className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden sm:inline">問題読込</span>
            </button>

            <button
              onClick={toggleQuickTheme}
              className={`p-2 rounded-lg border transition ${
                isDark
                  ? 'border-slate-700 bg-slate-800 text-amber-400 hover:bg-slate-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
              title="ダーク/ライト切替"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition ${
                isDark
                  ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Settings className="w-3.5 h-3.5 text-indigo-500" />
              <span>設定</span>
            </button>
          </div>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="max-w-5xl mx-auto px-4 pt-4 pb-24">
        {/* ナビゲーションタブ */}
        <div
          className={`grid grid-cols-4 gap-1 p-1 rounded-2xl mb-5 border ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'
          }`}
        >
          {[
            { id: 'scan', label: '撮影・履歴', icon: Camera },
            { id: 'analysis', label: '要点・解説', icon: BookOpen, badge: analysisResult ? '済' : null },
            { id: 'quiz', label: '理解度診断', icon: Target, badge: totalQuizzes > 0 ? `${answeredQuizCount}/${totalQuizzes}` : null },
            { id: 'chat', label: '質問チャット', icon: MessageCircle }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 transition ${
                  active
                    ? isDark
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white text-indigo-600 shadow-sm'
                    : isDark
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      active
                        ? isDark
                          ? 'bg-white/20 text-white'
                          : 'bg-indigo-100 text-indigo-700'
                        : isDark
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-slate-300/70 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ==================== タブ1: 撮影・履歴 ==================== */}
        {activeTab === 'scan' && (
          <div className="space-y-6">
            <div
              className={`rounded-2xl p-5 sm:p-6 border shadow-sm ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
                    <Camera className="w-5 h-5 text-indigo-500" />
                    物理ノート・プリントを撮影して解析
                  </h2>
                  <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    高画質写真も自動で軽量最適化して送信します。
                  </p>
                </div>

                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                    isDark ? currentDifficultyInfo.darkBadgeColor : currentDifficultyInfo.badgeColor
                  }`}
                >
                  出題レベル: {currentDifficultyInfo.label}
                </span>
              </div>

              {/* カメラ・画像選択ボタン */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <label className="cursor-pointer flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition">
                  <Camera className="w-5 h-5" />
                  <span>カメラでノートを撮影</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>

                <label
                  className={`cursor-pointer flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border font-bold text-sm transition ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 hover:bg-slate-750 text-slate-200'
                      : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <ImageIcon className="w-5 h-5 text-indigo-500" />
                  <span>写真ライブラリから選択</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>

              {/* 画像プレビュー＆解析実行 */}
              {imagePreviewUrl ? (
                <div className="space-y-4">
                  <div className="relative rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-black/5">
                    <img
                      src={imagePreviewUrl}
                      alt="選択されたノート"
                      className="max-h-80 w-full object-contain mx-auto"
                    />
                    {imageData?.compressedSizeKB && (
                      <span className="absolute bottom-2 right-2 text-[11px] font-bold px-2 py-1 rounded-md bg-black/70 text-white">
                        送信最適化済み ({imageData.compressedSizeKB} KB)
                      </span>
                    )}
                  </div>

                  <button
                    onClick={analyzeImage}
                    disabled={isAnalyzing}
                    className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-60 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md transition"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>物理法則と数式を解析中...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        <span>このノートをAIで解析する</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div
                  className={`rounded-xl border-2 border-dashed p-6 text-center ${
                    isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <p className={`text-xs sm:text-sm mb-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    手元にノートがない場合は、サンプル問題で機能をお試しいただけます
                  </p>
                  <button
                    onClick={handleLoadSample}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold border transition ${
                      isDark
                        ? 'border-indigo-500/40 bg-indigo-950/40 text-indigo-300 hover:bg-indigo-900/50'
                        : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                    }`}
                  >
                    <Lightbulb className="w-4 h-4" />
                    サンプルノート（斜面の運動）で試す
                  </button>
                </div>
              )}
            </div>

            {/* 保存済み学習履歴 */}
            <div
              className={`rounded-2xl p-5 border shadow-sm ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
                  <History className="w-4 h-4 text-indigo-500" />
                  最近の学習履歴（最大{MAX_HISTORY_ITEMS}件自動保存）
                </h3>
                <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {studyHistory.length}件
                </span>
              </div>

              {studyHistory.length === 0 ? (
                <p className={`text-xs py-4 text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  まだ履歴がありません。ノートを撮影して解析するとここに自動保存されます。
                </p>
              ) : (
                <div className="space-y-2">
                  {studyHistory.map((item) => {
                    const isSelected = item.id === currentStudyId;
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition ${
                          isSelected
                            ? isDark
                              ? 'border-indigo-500 bg-indigo-950/30'
                              : 'border-indigo-300 bg-indigo-50/60'
                            : isDark
                              ? 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                              : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                        }`}
                      >
                        <button
                          onClick={() => handleSelectHistory(item)}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold truncate">
                              {item.analysisResult?.title || '無題のノート'}
                            </span>
                            {item.hasQuizProgress && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 shrink-0">
                                理解度 {item.masteryScore}点
                              </span>
                            )}
                          </div>
                          <div className={`text-[11px] mt-0.5 flex items-center gap-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <span>{item.analysisResult?.field || '高校物理'}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-0.5">
                              <Clock className="w-3 h-3" />
                              {formatHistoryDate(item.updatedAt)}
                            </span>
                          </div>
                        </button>

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleDeleteHistory(item.id)}
                              className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-bold"
                            >
                              削除
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded bg-slate-500/20 text-xs"
                            >
                              取消
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(item.id)}
                            className={`p-1.5 rounded-lg transition ${
                              isDark ? 'text-slate-500 hover:text-rose-400' : 'text-slate-400 hover:text-rose-600'
                            }`}
                            title="履歴を削除"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== タブ2: 要点・解説 ==================== */}
        {activeTab === 'analysis' && (
          <div>
            {!analysisResult ? (
              <div
                className={`rounded-2xl p-8 text-center border ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <BookOpen className="w-10 h-10 text-indigo-500 mx-auto mb-3 opacity-80" />
                <p className="font-bold text-sm mb-2">まだ解析されたノートがありません</p>
                <p className={`text-xs mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  「撮影・履歴」タブからノートを撮影するか、サンプル問題を読み込んでください。
                </p>
                <button
                  onClick={() => setActiveTab('scan')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                >
                  撮影画面へ移動
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {/* タイトルカード */}
                <div
                  className={`rounded-2xl p-5 border shadow-sm ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500">
                      {analysisResult.field}
                    </span>
                    <button
                      onClick={() => handleOpenShareModal('question')}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                        isDark
                          ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Share2 className="w-3.5 h-3.5 text-indigo-500" />
                      問題を友達に共有
                    </button>
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold">{analysisResult.title}</h2>
                </div>

                {/* 3行要点まとめ */}
                <div
                  className={`rounded-2xl p-5 border shadow-sm ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <h3 className="text-sm font-extrabold flex items-center gap-2 mb-3 text-indigo-500">
                    <Sparkles className="w-4 h-4" />
                    重要ポイント整理
                  </h3>
                  <ul className="space-y-2.5">
                    {(analysisResult.summary || []).map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm leading-relaxed">
                        <span className="w-5 h-5 rounded-full bg-indigo-500/15 text-indigo-500 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div>
                          <MathText text={point} katexLoaded={katexLoaded} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 登場する物理量・文字記号 */}
                {analysisResult.keySymbols && analysisResult.keySymbols.length > 0 && (
                  <div
                    className={`rounded-2xl p-5 border shadow-sm ${
                      isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                    }`}
                  >
                    <h3 className="text-sm font-extrabold flex items-center gap-2 mb-3 text-emerald-500">
                      <Compass className="w-4 h-4" />
                      登場する文字・単位チェック
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {analysisResult.keySymbols.map((sym, idx) => (
                        <div
                          key={idx}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                            isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="font-bold text-base text-indigo-500">
                              <MathText text={sym.symbol} katexLoaded={katexLoaded} />
                            </span>
                            <span className="text-xs font-medium">
                              <MathText text={sym.meaning} katexLoaded={katexLoaded} />
                            </span>
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600 border border-slate-200'}`}>
                            <MathText text={sym.unit} katexLoaded={katexLoaded} />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ステップ解説 */}
                <div
                  className={`rounded-2xl p-5 border shadow-sm ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <h3 className="text-sm font-extrabold flex items-center gap-2 mb-3 text-amber-500">
                    <BookMarked className="w-4 h-4" />
                    物理的イメージと立式のステップ解説
                  </h3>
                  <div className="text-sm leading-relaxed whitespace-pre-wrap space-y-2">
                    <MathText text={analysisResult.explanation} katexLoaded={katexLoaded} />
                  </div>
                </div>

                {/* 次のアクション導線 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => setActiveTab('quiz')}
                    className="py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    <Target className="w-4 h-4" />
                    確認テスト（{totalQuizzes}問）に挑戦する
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setActiveTab('chat')}
                    className={`py-3.5 px-4 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 transition ${
                      isDark
                        ? 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                        : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4 text-indigo-500" />
                    わからない箇所をAIに質問する
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== タブ3: 理解度診断 ==================== */}
        {activeTab === 'quiz' && (
          <div>
            {!analysisResult ? (
              <div
                className={`rounded-2xl p-8 text-center border ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <Target className="w-10 h-10 text-indigo-500 mx-auto mb-3 opacity-80" />
                <p className="font-bold text-sm mb-2">演習問題がまだありません</p>
                <p className={`text-xs mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  ノートを解析するか、共有リンクから問題を読み込んでください。
                </p>
                <button
                  onClick={() => setActiveTab('scan')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                >
                  撮影・読込へ移動
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* 理解度スコアボード */}
                <div
                  className={`rounded-2xl p-5 border shadow-sm ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <h2 className="text-base font-extrabold flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-500" />
                        リアルタイム理解度スコア
                      </h2>
                      <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        テスト正答率（60%）＋ セルフチェック（40%）で算出
                      </p>
                    </div>
                    <button
                      onClick={() => handleOpenShareModal(hasQuizProgress ? 'result' : 'question')}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      結果・問題を共有
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-indigo-50/70 border-indigo-100'}`}>
                      <div className="text-[11px] font-bold text-indigo-500">総合理解度</div>
                      <div className="text-2xl font-extrabold mt-0.5">{masteryScore}<span className="text-xs ml-0.5">点</span></div>
                    </div>
                    <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-emerald-50/70 border-emerald-100'}`}>
                      <div className="text-[11px] font-bold text-emerald-500">テスト正答率</div>
                      <div className="text-2xl font-extrabold mt-0.5">{accuracyRate}<span className="text-xs ml-0.5">%</span></div>
                      <div className="text-[10px] opacity-70">{correctQuizCount}/{totalQuizzes}問正解</div>
                    </div>
                    <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-amber-50/70 border-amber-100'}`}>
                      <div className="text-[11px] font-bold text-amber-500">累計演習実績</div>
                      <div className="text-2xl font-extrabold mt-0.5">{userProfile.totalCorrect}<span className="text-xs ml-0.5">問</span></div>
                      <div className="text-[10px] opacity-70">全{userProfile.totalAnswered}問中</div>
                    </div>
                  </div>
                </div>

                {/* 4択演習問題リスト */}
                <div className="space-y-4">
                  {quizzes.map((quiz, qIdx) => {
                    const selected = userAnswers[qIdx];
                    const isAnswered = selected !== undefined;
                    const isCorrect = selected === quiz.correctIndex;
                    const verifyStatus = quizVerifyResults[qIdx];

                    return (
                      <div
                        key={quiz.id || qIdx}
                        className={`rounded-2xl p-5 border shadow-sm ${
                          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-500">
                            Q{qIdx + 1}
                          </span>

                          {/* AI再検算チェックボタン */}
                          <button
                            onClick={() => handleVerifyQuiz(qIdx)}
                            disabled={verifyingQuizIndex === qIdx}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                              verifyStatus
                                ? verifyStatus.isValid
                                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                                  : 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                                : isDark
                                  ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300'
                                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'
                            }`}
                          >
                            {verifyingQuizIndex === qIdx ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>独立検算中...</span>
                              </>
                            ) : verifyStatus ? (
                              <>
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>{verifyStatus.isValid ? 'AI検算済み（正常）' : 'AI検算で自動修正済み'}</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3 h-3 text-amber-500" />
                                <span>この答えおかしくない？AI再検算</span>
                              </>
                            )}
                          </button>
                        </div>

                        {verifyStatus && (
                          <div
                            className={`mb-3 p-2.5 rounded-xl text-xs border ${
                              verifyStatus.isValid
                                ? isDark
                                  ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-300'
                                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : isDark
                                  ? 'bg-amber-950/30 border-amber-800/60 text-amber-300'
                                  : 'bg-amber-50 border-amber-200 text-amber-800'
                            }`}
                          >
                            <strong>検算レポート：</strong>
                            <MathText text={verifyStatus.reason} katexLoaded={katexLoaded} />
                          </div>
                        )}

                        <div className="text-sm sm:text-base font-bold leading-relaxed mb-4">
                          <MathText text={quiz.question} katexLoaded={katexLoaded} />
                        </div>

                        <div className="space-y-2">
                          {(quiz.options || []).map((opt, optIdx) => {
                            const isThisSelected = selected === optIdx;
                            const isThisCorrect = optIdx === quiz.correctIndex;

                            let optionStyle = isDark
                              ? 'border-slate-800 bg-slate-950/50 hover:border-indigo-500/60'
                              : 'border-slate-200 bg-slate-50/70 hover:border-indigo-300';

                            if (isAnswered) {
                              if (isThisCorrect) {
                                optionStyle = isDark
                                  ? 'border-emerald-500 bg-emerald-950/40 text-emerald-200'
                                  : 'border-emerald-500 bg-emerald-50 text-emerald-900';
                              } else if (isThisSelected) {
                                optionStyle = isDark
                                  ? 'border-rose-500 bg-rose-950/40 text-rose-200'
                                  : 'border-rose-500 bg-rose-50 text-rose-900';
                              }
                            }

                            return (
                              <button
                                key={optIdx}
                                onClick={() => handleSelectQuizOption(qIdx, optIdx)}
                                className={`w-full text-left p-3.5 rounded-xl border text-sm font-medium flex items-center justify-between gap-2 transition ${optionStyle}`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <span className="w-6 h-6 rounded-full border border-current/30 text-xs font-bold flex items-center justify-center shrink-0">
                                    {['A', 'B', 'C', 'D'][optIdx] || optIdx + 1}
                                  </span>
                                  <span>
                                    <MathText text={opt} katexLoaded={katexLoaded} />
                                  </span>
                                </div>

                                {isAnswered && isThisCorrect && (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                                )}
                                {isAnswered && isThisSelected && !isThisCorrect && (
                                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {isAnswered && (
                          <div
                            className={`mt-4 p-4 rounded-xl border text-xs sm:text-sm leading-relaxed ${
                              isCorrect
                                ? isDark
                                  ? 'bg-emerald-950/25 border-emerald-800/60'
                                  : 'bg-emerald-50/80 border-emerald-200'
                                : isDark
                                  ? 'bg-rose-950/25 border-rose-800/60'
                                  : 'bg-rose-50/80 border-rose-200'
                            }`}
                          >
                            <div className="font-extrabold mb-1 flex items-center gap-1.5">
                              {isCorrect ? (
                                <span className="text-emerald-500">正解！ナイス立式！</span>
                              ) : (
                                <span className="text-rose-500">
                                  惜しい！正解は {['A', 'B', 'C', 'D'][quiz.correctIndex]} です
                                </span>
                              )}
                            </div>
                            <MathText text={quiz.explanation} katexLoaded={katexLoaded} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* 類題生成・レベルアップボタン */}
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => handleGenerateMoreQuizzes(userProfile.difficulty, false)}
                    disabled={isGeneratingMoreQuizzes}
                    className={`flex-1 min-w-[200px] py-3 px-4 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
                      isDark
                        ? 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                        : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {isGeneratingMoreQuizzes ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4 text-indigo-500" />
                    )}
                    <span>同レベルの類題を3問追加</span>
                  </button>

                  {nextDifficultyInfo && (
                    <button
                      onClick={() => handleGenerateMoreQuizzes(nextDifficultyInfo.id, true)}
                      disabled={isGeneratingMoreQuizzes}
                      className="flex-1 min-w-[200px] py-3 px-4 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <TrendingUp className="w-4 h-4" />
                      <span>次のレベル（{nextDifficultyInfo.shortLabel}）に挑戦</span>
                    </button>
                  )}
                </div>

                {/* 30秒理解度セルフチェック */}
                <div
                  className={`rounded-2xl p-5 border shadow-sm ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <h3 className="text-sm font-extrabold flex items-center gap-2 mb-3">
                    <BarChart3 className="w-4 h-4 text-indigo-500" />
                    30秒理解度セルフチェック
                  </h3>
                  <div className="space-y-4">
                    {SURVEY_ITEMS.map((item) => (
                      <div key={item.id}>
                        <p className="text-xs font-bold mb-2">{item.question}</p>
                        <div className="grid grid-cols-3 gap-2">
                          {item.options.map((opt) => {
                            const active = surveyAnswers[item.id] === opt.score;
                            return (
                              <button
                                key={opt.label}
                                onClick={() =>
                                  setSurveyAnswers((prev) => ({ ...prev, [item.id]: opt.score }))
                                }
                                className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                                  active
                                    ? 'border-indigo-600 bg-indigo-600 text-white'
                                    : isDark
                                      ? 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== タブ4: 質問チャット ==================== */}
        {activeTab === 'chat' && (
          <div
            className={`rounded-2xl border shadow-sm flex flex-col h-[70vh] min-h-[460px] ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            {/* チャット履歴 */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatHistory.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <Bot className="w-10 h-10 text-indigo-500 mb-2 opacity-80" />
                  <p className="text-sm font-bold mb-1">物理わかるくんに何でも質問しよう！</p>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    「なぜここでエネルギー保存則が使えるの？」「符号がマイナスになる理由は？」など気軽に聞いてね。
                  </p>
                </div>
              ) : (
                chatHistory.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={idx}
                      className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          isUser
                            ? 'bg-indigo-600 text-white'
                            : isDark
                              ? 'bg-slate-800 text-indigo-400'
                              : 'bg-indigo-100 text-indigo-600'
                        }`}
                      >
                        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                      </div>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'bg-indigo-600 text-white'
                            : isDark
                              ? 'bg-slate-800 text-slate-100'
                              : 'bg-slate-100 text-slate-900'
                        }`}
                      >
                        <MathText text={msg.text} katexLoaded={katexLoaded} />
                      </div>
                    </div>
                  );
                })
              )}
              {isChatting && (
                <div className="flex items-center gap-2 text-xs text-indigo-500 font-bold">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>物理わかるくんが考え中...</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* クイック質問＆物理記号バー */}
            <div className={`px-3 pt-2 pb-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar">
                {[
                  'この式の変形をもう少し詳しく教えて',
                  '正の向きの決め方のコツは？',
                  'よく出るひっかけポイントは？'
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => handleSendMessage(q)}
                    disabled={isChatting}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                      isDark
                        ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto pb-2">
                {physicsSymbols.map((sym) => (
                  <button
                    key={sym.label}
                    type="button"
                    onClick={() => setCurrentMessage((prev) => `${prev}$${sym.insert}$`)}
                    className={`shrink-0 px-2 py-0.5 rounded text-xs font-mono border ${
                      isDark
                        ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {sym.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={currentMessage}
                  onChange={(e) => setCurrentMessage(e.target.value)}
                  placeholder="物理の質問を入力（例: なぜ垂直抗力は仕事しないの？）"
                  className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    isDark
                      ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-500'
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                  }`}
                />
                <button
                  type="submit"
                  disabled={!currentMessage.trim() || isChatting}
                  className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* ==================== 設定モーダル ==================== */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-2xl p-5 border shadow-xl max-h-[90vh] overflow-y-auto ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Settings className="w-4 h-4 text-indigo-500" />
                学習・アプリ設定
              </h3>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-500/15"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* 難易度レベル選択 */}
              <div>
                <label className="block text-xs font-extrabold mb-2">希望の出題難易度</label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(DIFFICULTY_LEVELS).map((lvl) => {
                    const active = userProfile.difficulty === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        onClick={() => setUserProfile((prev) => ({ ...prev, difficulty: lvl.id }))}
                        className={`p-2.5 rounded-xl border text-left transition ${
                          active
                            ? 'border-indigo-600 bg-indigo-600/10 ring-1 ring-indigo-600'
                            : isDark
                              ? 'border-slate-800 bg-slate-950/50'
                              : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-extrabold">{lvl.label}</div>
                        <div className={`text-[10px] mt-0.5 line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {lvl.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 学習目標 */}
              <div>
                <label className="block text-xs font-extrabold mb-1.5">学習目標（任意）</label>
                <input
                  type="text"
                  value={userProfile.studyGoal}
                  onChange={(e) => setUserProfile((prev) => ({ ...prev, studyGoal: e.target.value }))}
                  placeholder="例: 次の定期考査で80点以上、共通テスト物理対策"
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>

              {/* 外観テーマ */}
              <div>
                <label className="block text-xs font-extrabold mb-1.5">外観テーマ</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'light', label: 'ライト', icon: Sun },
                    { id: 'dark', label: 'ダーク', icon: Moon },
                    { id: 'system', label: '自動', icon: Monitor }
                  ].map((t) => {
                    const Icon = t.icon;
                    const active = themeMode === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setThemeMode(t.id)}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : isDark
                              ? 'border-slate-800 bg-slate-950/50 text-slate-300'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 使用AIモデル */}
              <div>
                <label className="block text-xs font-extrabold mb-1.5">AIモデル選択</label>
                <select
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-bold ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite（高速・軽量）</option>
                  <option value="gemini-3-flash-preview">gemini-3-flash-preview（高精度バランス）</option>
                  <option value="gemini-3.8-flash">gemini-3.8-flash（最新世代）</option>
                </select>
              </div>

              {/* APIキー設定（空欄時は裏側サーバーAPI自動利用） */}
              <div className={`p-3.5 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-extrabold flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-indigo-500" />
                    カスタムGemini APIキー（通常は空欄でOK）
                  </label>
                </div>
                <p className={`text-[11px] mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  空欄のままにすると、裏側のサーバーAPI経由でキー入力なしに自動動作します。自分のAPIキーを使いたい場合のみ入力してください。
                </p>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="未入力（裏側サーバーAPI自動連携中）"
                  className={`w-full px-3 py-2 rounded-lg border text-xs ${
                    isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
                {apiKey.trim() && (
                  <button
                    onClick={handleCopyAutoKeyLink}
                    className="mt-2 w-full py-1.5 px-3 rounded-lg bg-indigo-500/15 text-indigo-500 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    {copiedKeyLink ? '自動登録リンクをコピーしました！' : 'スマホ用「APIキー自動登録リンク」をコピー'}
                  </button>
                )}
              </div>

              <button
                onClick={() => setIsSettingsOpen(false)}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
              >
                完了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 共有モーダル ==================== */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-2xl p-5 border shadow-xl ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Share2 className="w-4 h-4 text-indigo-500" />
                問題セット・結果を共有
              </h3>
              <button onClick={() => setIsShareModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-500/15">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                onClick={() => handleOpenShareModal('question')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                  sharePreviewMode === 'question'
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : isDark
                      ? 'border-slate-800 bg-slate-950 text-slate-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                問題だけ送る
              </button>
              <button
                onClick={() => handleOpenShareModal('result')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                  sharePreviewMode === 'result'
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : isDark
                      ? 'border-slate-800 bg-slate-950 text-slate-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                理解度スコア付きで送る
              </button>
            </div>

            <p className={`text-xs mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              下のリンクをLINE等で送ると、相手がタップするだけで同じ物理クイズに挑戦できます。
            </p>

            <div
              className={`p-2.5 rounded-xl border text-xs break-all max-h-24 overflow-y-auto mb-3 font-mono ${
                isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              {generatedShareUrl}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => copyToClipboard(generatedShareUrl, 'url')}
                className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {copiedType === 'url' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedType === 'url' ? 'コピー完了！' : '共有URLをコピー'}</span>
              </button>
              <button
                onClick={() =>
                  copyToClipboard(
                    `【物理わかるくん】「${analysisResult?.title}」の演習問題に挑戦しよう！${
                      sharePreviewMode === 'result' ? `（私の理解度スコア: ${masteryScore}点）` : ''
                    }\n${generatedShareUrl}`,
                    'text'
                  )
                }
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                  isDark ? 'border-slate-700 bg-slate-800 text-slate-200' : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                {copiedType === 'text' ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4 text-indigo-500" />}
                <span>{copiedType === 'text' ? 'コピー完了！' : 'メッセージ付きコピー'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 問題インポートモーダル ==================== */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-2xl p-5 border shadow-xl ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Download className="w-4 h-4 text-indigo-500" />
                共有リンク・コードから問題を読み込む
              </h3>
              <button onClick={() => setIsImportModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-500/15">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <textarea
              rows={3}
              value={importCodeInput}
              onChange={(e) => setImportCodeInput(e.target.value)}
              placeholder="友達から送られた共有URL（https://.../?q=...）またはコードを貼り付けてください"
              className={`w-full p-3 rounded-xl border text-xs mb-2 ${
                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />

            {importError && (
              <p className="text-xs text-rose-500 font-bold mb-2">{importError}</p>
            )}

            <button
              onClick={handleImportShare}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
            >
              問題を読み込んでスタート
            </button>
          </div>
        </div>
      )}
    </div>
  );
}