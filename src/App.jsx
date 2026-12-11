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

// 画像ファイルをBase64データへ変換するヘルパー
const getBase64Data = (file) =>
  new Promise((resolve, reject) => {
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
        data
      });
    };
    reader.onerror = () => reject(new Error('画像ファイルの読み取りエラー'));
    reader.readAsDataURL(file);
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
  const [imageData, setImageData] = useState(null); // { mimeType, data }
  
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
          // アドレスバーの長いクエリパラメータを消去して見た目をスッキリさせる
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
    if (!currentStudyId || !analysisResult || analysisResult.field === 'エラー') return;
    setStudyHistory((prev) => {
      const idx = prev.findIndex((item) => item.id === currentStudyId);
      const updatedItem = {
        id: currentStudyId,
        updatedAt: idx >= 0 ? prev[idx].updatedAt : new Date().toISOString(),
        analysisResult,
        userAnswers,
        surveyAnswers,
        chatHistory,
        masteryScore,
        hasQuizProgress
      };
      const nextList =
        idx >= 0
          ? prev.map((item, i) => (i === idx ? updatedItem : item))
          : [updatedItem, ...prev].slice(0, MAX_HISTORY_ITEMS);
      try {
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(nextList));
      } catch {
        // ignore storage quota error
      }
      return nextList;
    });
  }, [currentStudyId, analysisResult, userAnswers, surveyAnswers, chatHistory, masteryScore, hasQuizProgress]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(studyHistory));
    } catch {
      // ignore storage quota error
    }
  }, [studyHistory]);

  // 履歴から過去の学習データを復元する
  const handleSelectHistoryItem = (item) => {
    if (!item || !item.analysisResult) return;
    setCurrentStudyId(item.id);
    setAnalysisResult(item.analysisResult);
    setUserAnswers(item.userAnswers || {});
    setSurveyAnswers(item.surveyAnswers || {});
    setQuizVerifyResults({});
    setVerifyingQuizIndex(null);
    setChatHistory(item.chatHistory || []);
    setImageFile(null);
    setImagePreviewUrl(null);
    setImageData(null);
    setConfirmDeleteId(null);
    setActiveTab('analysis');
  };

  // 履歴アイテムの削除
  const handleDeleteHistoryItem = (id) => {
    setStudyHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (currentStudyId === id) {
        if (next.length > 0) {
          const fallback = next[0];
          setCurrentStudyId(fallback.id);
          setAnalysisResult(fallback.analysisResult);
          setUserAnswers(fallback.userAnswers || {});
          setSurveyAnswers(fallback.surveyAnswers || {});
          setChatHistory(fallback.chatHistory || []);
        } else {
          setCurrentStudyId(null);
          setAnalysisResult(null);
          setUserAnswers({});
          setSurveyAnswers({});
          setChatHistory([]);
        }
      }
      return next;
    });
    setConfirmDeleteId(null);
  };

  const getMasteryInfo = (score) => {
    if (score >= 85) return { rank: 'S', label: '完全マスター！', color: 'text-emerald-600', stroke: '#059669', bg: 'bg-emerald-50 border-emerald-200' };
    if (score >= 65) return { rank: 'A', label: 'あと一歩で完璧！', color: 'text-blue-600', stroke: '#2563eb', bg: 'bg-blue-50 border-blue-200' };
    if (score >= 40) return { rank: 'B', label: '基礎定着中！', color: 'text-amber-600', stroke: '#d97706', bg: 'bg-amber-50 border-amber-200' };
    return { rank: 'C', label: 'これから伸ばそう！', color: 'text-rose-600', stroke: '#e11d48', bg: 'bg-rose-50 border-rose-200' };
  };

  const getMetaCognitionFeedback = () => {
    if (answeredQuizCount === 0 && answeredSurveyCount === 0) {
      return 'まずは確認問題とアンケートに答えて、今の理解度を数値化してみよう！';
    }
    if (answeredQuizCount > 0 && answeredSurveyCount > 0) {
      if (accuracyRate >= 67 && surveyRate < 50) {
        return '【謙虚な実力者タイプ】実は問題にはしっかり正解できているよ！自信を持って大丈夫。';
      }
      if (accuracyRate < 67 && surveyRate >= 70) {
        return '【わかったつもり注意報】感覚的には理解できていても、実戦問題に少し穴があるかも！間違えた問題の解説を見直そう。';
      }
      if (accuracyRate >= 80 && surveyRate >= 75) {
        return '【アウトプット準備完了】実力も自信もバッチリ！ぜひ友達に問題を共有して教え合ってみよう。';
      }
    }
    return '間違えた問題や不安な項目は、そのままAIチューターに質問して潰しておこう！';
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    try {
      const base64 = await getBase64Data(file);
      setImageData(base64);
      analyzeImage(base64);
    } catch (err) {
      setAnalysisResult({
        title: "読み込みエラー",
        field: "エラー",
        summary: ["画像の読み込みに失敗しました。"],
        keySymbols: [],
        explanation: "別の画像ファイルでもう一度お試しください。",
        quizzes: []
      });
      setActiveTab('analysis');
    }
    e.target.value = '';
  };

  const analyzeImage = async (base64) => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setUserAnswers({});
    setSurveyAnswers({});
    setQuizVerifyResults({});
    setVerifyingQuizIndex(null);
    setActiveTab('analysis');
    setChatHistory([]);

    const activeDiff = DIFFICULTY_LEVELS[userProfile.difficulty] || DIFFICULTY_LEVELS.standard;
    const goalContext = userProfile.studyGoal.trim()
      ? `\n※学習者の目標・メモ: 「${userProfile.studyGoal.trim()}」も意識して問題レベルを調整してください。`
      : '';

    const systemInstruction = `あなたは「物理が苦手な生徒も絶対に落ちこぼれさせない、物理専門の専属AIチューター」です。
画像から物理の板書ノート・プリント・問題図を解析し、以下のキーを持つJSON形式で必ず出力してください:
{
  "field": "物理の5大分野から最も近いものを1つ選択（力学 / 熱力学 / 波動 / 電磁気 / 原子 / 物理基礎総合）",
  "title": "物理の単元名やテーマ（例：斜方投射と力学的エネルギー保存、コンデンサーの接続と静電エネルギー）",
  "summary": [
    "この単元で最も重要な物理法則・現象のポイント1",
    "立式するときの鉄則（正の向きの決め方・保存則が使える条件など）2",
    "テストでひっかかりやすい注意点3"
  ],
  "keySymbols": [
    {
      "symbol": "$v_0$",
      "meaning": "初速度の大きさ（物体が動き出した瞬間の速さ）",
      "unit": "$\\\\mathrm{m/s}$"
    }
  ],
  "explanation": "ノートの内容について、①どんな物理現象が起きているかのイメージ、②なぜその公式・法則を使うのかの根拠、③式変形の意味を、物理が苦手な中高生にもスッと腑に落ちるように優しく噛み砕いて解説",
  "quizzes": [
    {
      "question": "確認用4択問題1（指定難易度に合わせた物理問題）",
      "options": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
      "verification": "【自己検算ステップ】①使う物理法則と立式 → ②途中の文字式・数値計算 → ③単位（次元）と符号の検算 → ④正解となる選択肢の文字列とインデックス(0〜3)の照合確認",
      "correctIndex": 0,
      "explanation": "なぜその選択肢が正解なのか（立式の根拠・途中計算・単位や符号の考え方）と、他の選択肢が間違いである理由の丁寧な解説"
    },
    {
      "question": "確認用4択問題2（指定難易度に合わせた別角度の問題）",
      "options": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
      "verification": "【自己検算ステップ】①立式 → ②途中計算 → ③単位・符号チェック → ④正解インデックス照合",
      "correctIndex": 1,
      "explanation": "丁寧な解説"
    },
    {
      "question": "確認用4択問題3（指定難易度の中でも特に本質理解が深まる物理の良問）",
      "options": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
      "verification": "【自己検算ステップ】①立式 → ②途中計算 → ③単位・符号チェック → ④正解インデックス照合",
      "correctIndex": 2,
      "explanation": "丁寧な解説"
    }
  ]
}
${activeDiff.promptRule}${goalContext}
※【最重要・計算ミス防止ルール】必ず各問題で 'correctIndex' を出力する「前」に、'verification' フィールド内で実際にゼロから立式・計算・単位（次元）チェックを行い、算出した答えが 'options[correctIndex]' と完全に一致していることを検算してから番号を確定させてください。
※keySymbolsには、その板書や公式に登場する重要な文字記号（$F, m, a, v, T, Q, V, I, R, \\lambda, f$ など）を3〜6個抽出して意味と単位をまとめてください。
※correctIndexは0〜3の整数にしてください。
※問題文・選択肢（options）・解説・要点・記号のすべてにおいて、数式や物理量・分数・添字・単位・ギリシャ文字を書く場合は必ず $...$ のLaTeX形式で囲み（例: $F = ma$, $\\frac{1}{2}mv^2$）、JSON文字列内ではバックスラッシュを必ず二重（例: \\\\frac{3}{2}）にエスケープしてください。`;
    const prompt = `この物理の板書・ノート画像を解析し、分野判定・要点・登場する物理量と単位の整理・現象のやさしい解説・【${activeDiff.label}】レベルの物理確認テスト3問を作成してください。`;

    try {
      const cleanKey = sanitizeAndValidateApiKey(apiKey);
      const payload = {
        contents: [{
          role: "user",
          parts: [{ text: prompt }, { inlineData: { mimeType: base64.mimeType, data: base64.data } }]
        }],
        systemInstruction: { parts: [{ text: systemInstruction }] },
        generationConfig: {
          responseMimeType: "application/json",
        }
      };
      const result = await callGeminiGenerateContent(cleanKey, geminiModel, payload);
      const parsedJson = extractAndParseJson(result.candidates[0].content.parts[0].text);

      const normalized = normalizeAnalysisData({ ...parsedJson, difficulty: activeDiff.id });
      const initialChats = [{ role: 'model', text: `物理ノートの解析が終わったよ！（分野：**${normalized.field}**）\n登場する文字記号の意味も整理しておいたし、【${activeDiff.label}】レベルの物理テストを3問作ったから「理解度診断」タブで挑戦してみてね！` }];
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
      setChatHistory(initialChats);
    } catch (err) {
      console.error(err);
      setAnalysisResult({
        title: "解析エラー",
        field: "エラー",
        summary: ["通信またはサーバー設定エラーが発生しました。"],
        keySymbols: [],
        explanation: `サーバー通信または利用制限・モデル設定のエラーが発生しました。少し時間をおいて再度お試しください。\n\n【詳細】\n${err.message}`,
        quizzes: []
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 4択クイズ回答時のハンドラ（初回回答時はユーザーデータの累計成績にも加算）
  const handleSelectQuizAnswer = (qIdx, optionIdx) => {
    const isFirstAnswer = userAnswers[qIdx] === undefined;
    setUserAnswers(prev => ({ ...prev, [qIdx]: optionIdx }));
    if (isFirstAnswer && quizzes[qIdx]) {
      const isCorrect = optionIdx === quizzes[qIdx].correctIndex;
      setUserProfile(prev => ({
        ...prev,
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0)
      }));
    }
  };

  // 類題を新しく3問作り直す（難易度指定にも対応）
  const handleRegenerateQuizzes = async (overrideDifficulty = null) => {
    if (!analysisResult || isGeneratingMoreQuizzes) return;
    const targetDiffId = typeof overrideDifficulty === 'string' && DIFFICULTY_LEVELS[overrideDifficulty]
      ? overrideDifficulty
      : userProfile.difficulty;
    const targetDiff = DIFFICULTY_LEVELS[targetDiffId] || DIFFICULTY_LEVELS.standard;

    if (targetDiff.id !== userProfile.difficulty) {
      setUserProfile(prev => ({ ...prev, difficulty: targetDiff.id }));
    }

    setIsGeneratingMoreQuizzes(true);
    try {
      const cleanKey = sanitizeAndValidateApiKey(apiKey);
      const goalContext = userProfile.studyGoal.trim()
        ? `\n※学習者の目標・メモ: 「${userProfile.studyGoal.trim()}」`
        : '';
      const prompt = `高校物理の単元「${analysisResult.title}」（分野：${analysisResult.field || '高校物理'}）および以下の解説内容に基づき、先ほどとは切り口を変えた新しい物理の4択確認問題を3問作成してください。\n\n${targetDiff.promptRule}${goalContext}\n\n【解説内容】\n${analysisResult.explanation}\n\n以下のJSON形式のみで出力してください:\n{"quizzes":[{"question":"...","options":["A","B","C","D"],"verification":"【自己検算】①立式 → ②途中計算 → ③単位・符号チェック → ④正解番号照合","correctIndex":0,"explanation":"..."}]}\n※必ず各問題で correctIndex を決める「前」に verification 欄でゼロから計算・検算を行い、算出した答えと options[correctIndex] が一致していることを確認してください。\n※物理の問題文・選択肢（options）・解説のすべてで、数式や物理量・分数は必ず $...$ で囲み（例: $\\frac{1}{2}mv^2$）、バックスラッシュは二重（\\\\frac）にエスケープしてください。`;

      const data = await callGeminiGenerateContent(cleanKey, geminiModel, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      });
      const parsed = extractAndParseJson(data.candidates[0].content.parts[0].text);

      const normalized = normalizeAnalysisData({ ...analysisResult, quizzes: parsed.quizzes, difficulty: targetDiff.id });
      setAnalysisResult(normalized);
      setUserAnswers({});
      setQuizVerifyResults({});
      setVerifyingQuizIndex(null);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: 'model', text: `問題の再生成中にエラーが起きました: ${err.message}` }]);
      setActiveTab('chat');
    } finally {
      setIsGeneratingMoreQuizzes(false);
    }
  };

  // 個別の問題に対する「AI再検算チェック＆自動修正」機能
  const handleVerifyAndFixQuiz = async (qIdx) => {
    const targetQuiz = quizzes[qIdx];
    if (!targetQuiz || verifyingQuizIndex !== null) return;

    setVerifyingQuizIndex(qIdx);
    try {
      const cleanKey = sanitizeAndValidateApiKey(apiKey);
      const optionLabels = ['A', 'B', 'C', 'D'];
      const optionsText = (targetQuiz.options || [])
        .map((opt, i) => `${optionLabels[i] || i} (index=${i}): ${opt}`)
        .join('\n');

      const verifyPrompt = `あなたは高校物理の厳密な「問題検算官」です。以下の4択物理問題について、現在設定されている正解と解説に計算ミス・符号ミス・単位ミス・選択肢と正解番号のズレ・問題文の条件不足がないかをゼロから独立して解き直して検証してください。

【検証対象の問題（単元: ${analysisResult?.title || '高校物理'}）】
問題文: ${targetQuiz.question}
選択肢一覧:
${optionsText}
現在設定されている正解: ${optionLabels[targetQuiz.correctIndex] || targetQuiz.correctIndex} (index=${targetQuiz.correctIndex}: ${targetQuiz.options?.[targetQuiz.correctIndex] || ''})
現在の解説: ${targetQuiz.explanation}

【出力JSON形式（必ずこの形式のみで出力）】
{
  "stepByStepCheck": "ゼロから自分で立式・計算・次元解析・符号確認を行った検算プロセス",
  "isValid": true,
  "reason": "生徒向けの簡潔で安心感のある検算結果メッセージ（正しい場合はなぜ正しいかの要点、誤りがあった場合はどこにミスがありどう修正したかの説明）",
  "correctedQuiz": {
    "question": "修正後の問題文（問題文自体に不備がない場合は元のまま）",
    "options": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
    "correctIndex": 0,
    "explanation": "修正後の正確な解説"
  }
}
※現在の正解・選択肢・解説がすべて物理的・数学的に正しければ "isValid": true にしてください。少しでも計算ミス・符号ミス・正解番号の不一致・条件不足がある場合は "isValid": false とし、必ず correctedQuiz に完全に正しい4択問題を入れてください。
※数式や単位は必ず $...$ で囲み、JSON内のバックスラッシュは二重（\\\\frac 等）にエスケープしてください。`;

      const data = await callGeminiGenerateContent(cleanKey, geminiModel, {
        contents: [{ role: 'user', parts: [{ text: verifyPrompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      });
      const parsed = extractAndParseJson(data.candidates[0].content.parts[0].text);

      if (parsed.isValid === false && parsed.correctedQuiz && Array.isArray(parsed.correctedQuiz.options)) {
        const fixed = {
          ...targetQuiz,
          question: parsed.correctedQuiz.question || targetQuiz.question,
          options: parsed.correctedQuiz.options,
          correctIndex: typeof parsed.correctedQuiz.correctIndex === 'number' ? parsed.correctedQuiz.correctIndex : targetQuiz.correctIndex,
          explanation: parsed.correctedQuiz.explanation || targetQuiz.explanation,
          verification: parsed.stepByStepCheck || targetQuiz.verification
        };

        setAnalysisResult((prev) => {
          if (!prev || !Array.isArray(prev.quizzes)) return prev;
          const nextQuizzes = prev.quizzes.map((item, idx) => (idx === qIdx ? fixed : item));
          return { ...prev, quizzes: nextQuizzes };
        });

        // 誤りが見つかり自動修正された場合は、その問題の解答選択をリセットして解き直せるようにする
        setUserAnswers((prev) => {
          const next = { ...prev };
          delete next[qIdx];
          return next;
        });

        setQuizVerifyResults((prev) => ({
          ...prev,
          [qIdx]: {
            isValid: false,
            reason: parsed.reason || '計算や選択肢の整合性に誤りが見つかったため、正しい問題・正解に自動修正しました。'
          }
        }));
      } else {
        setQuizVerifyResults((prev) => ({
          ...prev,
          [qIdx]: {
            isValid: true,
            reason: parsed.reason || '立式・符号・単位および正解番号のすべてに誤りがないことを確認しました！'
          }
        }));
      }
    } catch (err) {
      setQuizVerifyResults((prev) => ({
        ...prev,
        [qIdx]: {
          isValid: null,
          reason: `再検算中に通信エラーが発生しました: ${err.message}`
        }
      }));
    } finally {
      setVerifyingQuizIndex(null);
    }
  };

  // モバイルSafari等でも即座にクリップボードコピーできるよう、短縮共有URLを事前生成して保持
  useEffect(() => {
    if (!analysisResult || !Array.isArray(analysisResult.quizzes) || analysisResult.quizzes.length === 0) {
      setGeneratedShareUrl('');
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const url = await encodeShareUrl({
          title: analysisResult.title,
          quizzes: analysisResult.quizzes,
          difficulty: analysisResult.difficulty || userProfile.difficulty,
          creatorScore: hasQuizProgress ? masteryScore : null
        });
        if (!cancelled) {
          setGeneratedShareUrl(url);
        }
      } catch (e) {
        console.error('共有リンク生成エラー:', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [analysisResult, userProfile.difficulty, hasQuizProgress, masteryScore]);

  // LINE・チャット共有用のクイズテキスト生成
  const buildShareText = () => {
    if (!analysisResult) return '';
    const labels = ['A', 'B', 'C', 'D'];
    const quizDiff = DIFFICULTY_LEVELS[analysisResult.difficulty] || currentDifficultyInfo;
    let text = `⚛️【物理わかるくん クイズ共有】${analysisResult.title}\n`;
    text += `📘 分野: ${analysisResult.field || '高校物理'} / 難易度: ${quizDiff.label}\n`;
    if (hasQuizProgress) {
      text += `🏆 作成者の理解度スコア: ${masteryScore}点（正答率 ${accuracyRate}%）\n`;
    }
    if (generatedShareUrl) {
      text += `\n👇 アプリで直接解く（タップで開く）\n${generatedShareUrl}\n`;
    }
    text += `\n全${quizzes.length}問にチャレンジしてみよう！\n\n`;

    quizzes.forEach((q, idx) => {
      text += `Q${idx + 1}. ${q.question}\n`;
      (q.options || []).forEach((opt, oIdx) => {
        text += `  ${labels[oIdx] || oIdx + 1}: ${opt}\n`;
      });
      text += '\n';
    });

    text += '--- 正解（スクロールして確認） ---\n↓\n↓\n';
    quizzes.forEach((q, idx) => {
      const ansLabel = labels[q.correctIndex] || q.correctIndex + 1;
      text += `Q${idx + 1}の正解：${ansLabel}（${q.options?.[q.correctIndex] || ''}）\n`;
    });

    return text;
  };

  // 共有URL・共有テキストのクリップボードコピー
  const handleCopyShare = async (type) => {
    if (!analysisResult) return;
    try {
      let textToCopy = '';
      if (type === 'url') {
        textToCopy =
          generatedShareUrl ||
          (await encodeShareUrl({
            title: analysisResult.title,
            quizzes: analysisResult.quizzes,
            difficulty: analysisResult.difficulty || userProfile.difficulty,
            creatorScore: hasQuizProgress ? masteryScore : null
          }));
      } else {
        textToCopy = buildShareText();
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2500);
    } catch (err) {
      console.error('コピー失敗:', err);
    }
  };

  // 共有コード・共有リンクからの問題インポート処理
  const handleImportSharedQuiz = async (e) => {
    if (e) e.preventDefault();
    setImportError('');
    try {
      const decoded = await decodeSharePayload(importCodeInput);
      if (!decoded || !Array.isArray(decoded.quizzes) || decoded.quizzes.length === 0) {
        throw new Error('有効な問題データが見つかりませんでした。');
      }
      const normalized = normalizeAnalysisData(decoded);
      const restoredResult = {
        ...normalized,
        sharedFromScore: decoded.creatorScore ?? null
      };
      const initialChats = [
        {
          role: 'model',
          text: `共有された物理問題「${normalized.title}」を読み込んだよ！${
            decoded.creatorScore !== null && decoded.creatorScore !== undefined
              ? `（共有してくれた人の理解度スコアは ${decoded.creatorScore}点 だったみたい！）`
              : ''
          }さっそくテストに挑戦して理解度スコアを測ってみよう！`
        }
      ];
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
      setImportCodeInput('');
      setIsImportModalOpen(false);
      setChatHistory(initialChats);
      setActiveTab('quiz');
    } catch (err) {
      setImportError(err.message || '共有コードの読み取りに失敗しました。形式を確認してください。');
    }
  };

  // 理解度診断結果をもとにチューターへ弱点相談を送る
  const handleAskTutorWithDiagnosis = () => {
    const wrongQuestions = quizzes
      .map((q, idx) => (userAnswers[idx] !== undefined && userAnswers[idx] !== q.correctIndex ? `・第${idx + 1}問: ${q.question}` : null))
      .filter(Boolean);

    const lowSurveyLabels = SURVEY_ITEMS
      .filter(item => surveyAnswers[item.id] !== undefined && surveyAnswers[item.id] < 70)
      .map(item => `・${item.question}`);

    let consultMsg = `今の理解度スコアは ${masteryScore}点（正答率 ${accuracyRate}% / 納得度 ${surveyRate}%）でした！\n`;
    if (wrongQuestions.length > 0) {
      consultMsg += `\n【間違えた問題】\n${wrongQuestions.join('\n')}\n`;
    }
    if (lowSurveyLabels.length > 0) {
      consultMsg += `\n【まだ不安な点】\n${lowSurveyLabels.join('\n')}\n`;
    }
    consultMsg += `\nこの結果をもとに、どこから復習すればいいか優しく教えてください！`;

    setCurrentMessage(consultMsg);
    setActiveTab('chat');
  };

  const handleSendMessage = async (e, overrideText = null) => {
    if (e) e.preventDefault();
    const messageToSend = (overrideText !== null ? overrideText : currentMessage).trim();
    if (!messageToSend || isChatting) return;

    const newUserMsg = { role: 'user', text: messageToSend };
    const updatedHistory = [...chatHistory, newUserMsg];
    setChatHistory(updatedHistory);
    if (overrideText === null) {
      setCurrentMessage('');
    }
    setIsChatting(true);

    const activeDiff = DIFFICULTY_LEVELS[userProfile.difficulty] || DIFFICULTY_LEVELS.standard;
    const contextSummary = analysisResult
      ? `\n\n【現在学習中の物理ノート情報】\n・分野: ${analysisResult.field || '高校物理'}\n・単元名: ${analysisResult.title}\n・要点: ${(analysisResult.summary || []).join(' / ')}\n・解説概要: ${analysisResult.explanation}`
      : '';
    const goalNote = userProfile.studyGoal.trim()
      ? `\n・学習者の目標: ${userProfile.studyGoal.trim()}`
      : '';

    const systemInstruction = `あなたは「絶対に生徒を見捨てない、物理専門の専属AIチューター」です。
生徒が物理の概念や数式に何度つまずいても決して否定せず、納得できるまで根気強く伴走してください。
【物理指導の5つの鉄則】
1. いきなり数式だけを並べるのではなく、まず「目の前でどんな物理現象が起きているか」を日常の身近な例（電車・ボール・水道のホース・坂道など）にたとえてイメージさせてください。
2. 登場する文字記号（$v, a, F, T, Q, V, I, R, \\lambda$ など）の意味と単位を毎回わかりやすく補ってください。
3. 「なぜこの公式（運動方程式・保存則など）を選ぶのか？」「正の向きや符号はどう決めるか？」という思考の手順を明確に示してください。
4. 必要に応じて、極端な場合（質量を0にしたら？角度を90°にしたら？など）の直感的な確かめ方も教えてあげてください。
5. 数式や物理量・分数・添字・単位を書く場合は、必ず $...$ または $$...$$ のLaTeX形式で記述してください。
・現在の希望難易度レベル: ${activeDiff.label}${goalNote}${contextSummary}`;

    try {
      const cleanKey = sanitizeAndValidateApiKey(apiKey);
      // Gemini APIは最初のターンが必ず 'user' である必要があるため、先頭の 'model' 挨拶を除外
      const firstUserIdx = updatedHistory.findIndex((m) => m.role === 'user');
      const validTurns = firstUserIdx >= 0 ? updatedHistory.slice(firstUserIdx) : [newUserMsg];

      const contents = validTurns.map((msg, idx) => {
        const parts = [{ text: msg.text }];
        if (idx === 0 && msg.role === 'user' && imageData) {
          parts.push({
            inlineData: {
              mimeType: imageData.mimeType,
              data: imageData.data,
            },
          });
        }
        return {
          role: msg.role === 'model' ? 'model' : 'user',
          parts,
        };
      });

      const result = await callGeminiGenerateContent(cleanKey, geminiModel, {
        contents,
        systemInstruction: { parts: [{ text: systemInstruction }] },
      });
      const replyText = result.candidates?.[0]?.content?.parts?.[0]?.text || '回答を取得できませんでした。';

      setChatHistory((prev) => [...prev, { role: 'model', text: replyText }]);
    } catch (err) {
      setChatHistory((prev) => [
        ...prev,
        {
          role: 'model',
          text: `ごめんね、通信中にエラーが発生しちゃったみたい。\n\n【詳細】\n${err.message}`,
        },
      ]);
    } finally {
      setIsChatting(false);
    }
  };

  // APIキー設定＆ユーザー学習プロフィールフォームの共通コンポーネント（PC左ペインとスマホ設定モーダルで共用）
  const renderApiSettingsContent = () => {
    const lifetimeRate = userProfile.totalAnswered > 0
      ? Math.round((userProfile.totalCorrect / userProfile.totalAnswered) * 100)
      : null;

    const themeOptions = [
      { id: 'light', label: 'ライト', icon: Sun },
      { id: 'dark', label: 'ダーク', icon: Moon },
      { id: 'system', label: '端末設定', icon: Monitor }
    ];

    return (
      <div className="space-y-4">
        {/* 外観テーマ設定（白メイン / 黒メイン / 端末に合わせる） */}
        <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
          isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-gray-100/80 border-gray-200'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-extrabold flex items-center gap-1.5 ${isDark ? 'text-slate-100' : 'text-gray-800'}`}>
              {isDark ? <Moon className="w-3.5 h-3.5 text-amber-400" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
              外観テーマ
            </span>
            <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
              {isDark ? '黒メイン表示中' : '白メイン表示中'}
            </span>
          </div>
          <div className={`grid grid-cols-3 gap-1.5 p-1 rounded-xl ${isDark ? 'bg-slate-900' : 'bg-gray-200/80'}`}>
            {themeOptions.map((opt) => {
              const IconComp = opt.icon;
              const isSelected = themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThemeMode(opt.id)}
                  className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    isSelected
                      ? isDark
                        ? 'bg-slate-700 text-white shadow-xs'
                        : 'bg-white text-gray-900 shadow-xs'
                      : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ユーザー学習プロフィール（問題難易度・目標・累計実績） */}
        <div className={`p-3.5 rounded-2xl border space-y-3 ${
          isDark ? 'bg-emerald-950/35 border-emerald-800/70' : 'bg-emerald-50/70 border-emerald-200/80'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Target className={`w-4 h-4 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
              <span className={`text-xs font-extrabold ${isDark ? 'text-emerald-200' : 'text-emerald-950'}`}>マイ学習設定（端末に自動保存）</span>
            </div>
            {userProfile.totalAnswered > 0 && (
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                isDark ? 'text-emerald-300 bg-slate-900 border-emerald-800' : 'text-emerald-800 bg-white border-emerald-200'
              }`}>
                累計 {userProfile.totalAnswered}問解答 / 正答率 {lifetimeRate}%
              </span>
            )}
          </div>

          <div>
            <label className={`block text-xs font-bold mb-1.5 ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>希望する問題の難易度</label>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.values(DIFFICULTY_LEVELS).map((level) => {
                const isSelected = userProfile.difficulty === level.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => setUserProfile(prev => ({ ...prev, difficulty: level.id }))}
                    className={`p-2 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : isDark
                          ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-emerald-50'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{level.label}</div>
                    <div className={`text-[10px] leading-tight mt-0.5 line-clamp-1 ${
                      isSelected ? 'text-emerald-100' : isDark ? 'text-slate-400' : 'text-gray-400'
                    }`}>
                      {level.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>物理の学習目標・出題リクエスト（任意）</label>
            <input
              type="text"
              value={userProfile.studyGoal}
              onChange={(e) => setUserProfile(prev => ({ ...prev, studyGoal: e.target.value }))}
              placeholder="例：共通テスト物理8割目標、力学の立式と電磁気を得意にしたい"
              className={`w-full px-3 py-2 text-xs border rounded-xl focus:outline-none focus:border-emerald-500 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500'
                  : 'bg-white border-emerald-200 text-gray-800'
              }`}
            />
          </div>
        </div>

        {/* Gemini APIキー設定（裏側自動処理対応） */}
        <div className="space-y-3">
          <div className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
            isDark
              ? 'bg-emerald-950/50 border-emerald-800 text-emerald-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold">APIキー入力不要（裏側で自動処理中）</p>
              <p className={`text-[11px] mt-0.5 ${isDark ? 'text-emerald-300/80' : 'text-emerald-700'}`}>
                キーを入力しなくても、そのままノート撮影・AI解説・質問を利用できます。
              </p>
            </div>
          </div>

          <details className={`rounded-xl border p-3 ${
            isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-gray-50 border-gray-200'
          }`}>
            <summary className={`text-xs font-bold cursor-pointer select-none ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>
              詳細・カスタムAPIキー設定（通常は変更不要）
            </summary>
            <div className="mt-3 space-y-3">
              <div>
                <label className={`block text-xs font-bold mb-1.5 ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>
                  個人用 Gemini APIキー（任意・空欄でOK）
                </label>
                <div className="relative">
                  <Key className={`w-4 h-4 absolute left-3 top-3 ${isDark ? 'text-slate-500' : 'text-gray-400'}`} />
                  <input 
                    type="password"
                    placeholder="空欄のまま裏側APIを使用"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className={`w-full pl-9 pr-3 py-2.5 text-sm border rounded-xl focus:outline-none focus:border-emerald-500 ${
                      isDark
                        ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500'
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  />
                </div>
                {/[^\x21-\x7E]/.test(apiKey.replace(/[\s\u200B-\u200D\uFEFF]/g, '')) && (
                  <p className={`text-xs font-medium mt-1 ${isDark ? 'text-rose-400' : 'text-red-600'}`}>
                    ※APIキーに全角文字や日本語が含まれています。半角英数字のキーのみを入力してください。
                  </p>
                )}
              </div>
              {apiKey.trim() && (
                <button
                  type="button"
                  onClick={async () => {
                    const autoUrl = `${window.location.origin}${window.location.pathname}?k=${encodeURIComponent(apiKey.trim())}`;
                    try {
                      await navigator.clipboard.writeText(autoUrl);
                      setCopiedKeyLink(true);
                      setTimeout(() => setCopiedKeyLink(false), 2500);
                    } catch {
                      // ignore clipboard error
                    }
                  }}
                  className={`w-full py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-emerald-300'
                      : 'bg-emerald-50/70 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
                  }`}
                >
                  {copiedKeyLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span>{copiedKeyLink ? '自動登録リンクをコピーしました！' : 'スマホ用「APIキー自動登録リンク」をコピー'}</span>
                </button>
              )}
              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>使用モデル</label>
                <select
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className={`w-full px-3 py-2.5 text-xs border rounded-xl focus:outline-none focus:border-emerald-500 ${
                    isDark
                      ? 'bg-slate-800 border-slate-700 text-slate-200'
                      : 'bg-white border-gray-300 text-gray-700'
                  }`}
                >
                  <option value="gemini-3-flash-preview">gemini-3-flash-preview（標準・高速）</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite（軽量高速）</option>
                  <option value="gemini-3.8-flash">gemini-3.8-flash（高精度）</option>
                </select>
              </div>
            </div>
          </details>
        </div>
      </div>
    );
  };

  // ノート撮影・アップロードUI（スマホの「スキャン」タブとPC左ペインで共用）
  const renderUploadArea = (isMobileLayout = false) => (
    <div className="flex flex-col space-y-4">
      {/* 画像プレビューまたはスキャン案内カード */}
      {imagePreviewUrl ? (
        <div className={`relative rounded-2xl overflow-hidden border-2 shadow-sm ${
          isDark ? 'border-emerald-800 bg-slate-900' : 'border-emerald-200 bg-white'
        }`}>
          <img
            src={imagePreviewUrl}
            alt="Note Preview"
            className={`w-full object-contain ${isDark ? 'bg-slate-950' : 'bg-gray-900/5'} ${isMobileLayout ? 'max-h-[300px]' : 'h-[260px] object-cover'}`}
          />
          {isAnalyzing && (
            <div className={`absolute inset-0 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center ${
              isDark ? 'bg-slate-950/85' : 'bg-white/80'
            }`}>
              <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-2" />
              <p className={`font-bold text-base ${isDark ? 'text-emerald-300' : 'text-emerald-900'}`}>板書ノートを読み解き中...</p>
              <p className={`text-xs mt-1 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>要点まとめ・解説・確認テストを作成しています</p>
            </div>
          )}
        </div>
      ) : (
        <div className={`border-2 border-dashed rounded-2xl p-6 text-center flex flex-col items-center justify-center min-h-[200px] ${
          isDark ? 'border-emerald-800/80 bg-emerald-950/25' : 'border-emerald-300 bg-emerald-50/60'
        }`}>
          <div className={`p-4 rounded-full mb-3 ${isDark ? 'bg-emerald-900/50' : 'bg-emerald-100'}`}>
            <Atom className={`w-8 h-8 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
          </div>
          <p className={`text-base font-bold mb-1 ${isDark ? 'text-emerald-200' : 'text-emerald-900'}`}>物理の板書や図解ノートをスキャン</p>
          <p className={`text-xs leading-relaxed max-w-xs ${isDark ? 'text-emerald-400/90' : 'text-emerald-700'}`}>
            力学・熱力学・波動・電磁気・原子のノートから、現象のイメージ・文字記号・確認テストを自動生成します
          </p>
        </div>
      )}

      {/* 出題難易度のワンタップ切替バー（ユーザーデータとして自動保存） */}
      <div className={`p-3 rounded-2xl border shadow-2xs space-y-2 ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200/90'
      }`}>
        <div className="flex items-center justify-between">
          <span className={`text-xs font-bold flex items-center gap-1 ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
            <Flame className="w-3.5 h-3.5 text-orange-500" />
            出題難易度（保存済み）
          </span>
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
            isDark ? currentDifficultyInfo.darkBadgeColor : currentDifficultyInfo.badgeColor
          }`}>
            {currentDifficultyInfo.label}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {Object.values(DIFFICULTY_LEVELS).map((level) => {
            const isSelected = userProfile.difficulty === level.id;
            return (
              <button
                key={level.id}
                type="button"
                onClick={() => setUserProfile(prev => ({ ...prev, difficulty: level.id }))}
                className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : isDark
                      ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-emerald-50'
                }`}
              >
                {level.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* スマホで片手でも押しやすい2つの大きなアクションボタン */}
      <div className="grid grid-cols-2 gap-3">
        <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold py-3.5 px-3 rounded-2xl shadow-sm flex flex-col items-center justify-center gap-1.5 transition-all text-center">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleImageUpload}
            disabled={isAnalyzing}
          />
          <Camera className="w-5 h-5" />
          <span className="text-xs sm:text-sm">カメラで撮る</span>
        </label>

        <label className={`cursor-pointer active:scale-[0.98] border-2 font-bold py-3.5 px-3 rounded-2xl shadow-xs flex flex-col items-center justify-center gap-1.5 transition-all text-center ${
          isDark
            ? 'bg-slate-900 hover:bg-slate-800 text-emerald-300 border-emerald-800'
            : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-200'
        }`}>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageUpload}
            disabled={isAnalyzing}
          />
          <ImageIcon className={`w-5 h-5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
          <span className="text-xs sm:text-sm">写真から選ぶ</span>
        </label>
      </div>

      {/* スマホ画面で既に解析済みの場合のショートカット */}
      {isMobileLayout && analysisResult && !isAnalyzing && (
        <button
          type="button"
          onClick={() => setActiveTab('analysis')}
          className={`w-full border font-bold py-3.5 px-4 rounded-2xl flex items-center justify-between transition-colors ${
            isDark
              ? 'bg-emerald-950/50 hover:bg-emerald-950/80 border-emerald-800 text-emerald-200'
              : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2.5 truncate">
            <BookOpen className={`w-5 h-5 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
            <span className="text-sm truncate">「{analysisResult.title}」の解説を見る</span>
          </div>
          <ArrowRight className={`w-4 h-4 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
        </button>
      )}
    </div>
  );

  // 保存済み学習履歴リストUI（スマホのノート撮影タブとPC左サイドバーで共用）
  const renderStudyHistoryList = () => {
    if (!studyHistory || studyHistory.length === 0) return null;

    return (
      <div className={`p-4 rounded-2xl border shadow-2xs space-y-3 ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200/90'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <History className={`w-4 h-4 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
            <span className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-gray-800'}`}>
              これまでの学習履歴（{studyHistory.length}件）
            </span>
          </div>
          <span className={`text-[10px] font-medium ${isDark ? 'text-slate-400' : 'text-gray-400'}`}>
            端末に自動保存
          </span>
        </div>

        <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
          {studyHistory.map((item) => {
            const res = item.analysisResult;
            if (!res) return null;
            const isCurrent = item.id === currentStudyId;
            const diffBadge = DIFFICULTY_LEVELS[res.difficulty] || DIFFICULTY_LEVELS.standard;
            const dateLabel = formatHistoryDate(item.updatedAt);

            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                  isCurrent
                    ? isDark
                      ? 'bg-emerald-950/45 border-emerald-700/80'
                      : 'bg-emerald-50/80 border-emerald-300'
                    : isDark
                      ? 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800'
                      : 'bg-gray-50/80 border-gray-200/80 hover:bg-gray-100/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectHistoryItem(item)}
                  className="flex-1 min-w-0 text-left space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isCurrent && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                        選択中
                      </span>
                    )}
                    {res.field && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                        isDark
                          ? 'bg-slate-900 border-slate-700 text-emerald-300'
                          : 'bg-white border-gray-200 text-emerald-700'
                      }`}>
                        {res.field}
                      </span>
                    )}
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                      isDark ? diffBadge.darkBadgeColor : diffBadge.badgeColor
                    }`}>
                      {diffBadge.shortLabel}
                    </span>
                    {dateLabel && (
                      <span className={`text-[10px] flex items-center gap-0.5 ${isDark ? 'text-slate-400' : 'text-gray-400'}`}>
                        <Clock className="w-2.5 h-2.5" />
                        {dateLabel}
                      </span>
                    )}
                  </div>

                  <p className={`text-xs sm:text-sm font-bold truncate ${isDark ? 'text-slate-100' : 'text-gray-900'}`}>
                    {res.title || '無題の物理ノート'}
                  </p>

                  <div className={`flex items-center gap-3 text-[11px] ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                    <span>
                      理解度: {item.hasQuizProgress ? (
                        <strong className={isDark ? 'text-emerald-300' : 'text-emerald-700'}>{item.masteryScore}点</strong>
                      ) : '未診断'}
                    </span>
                    {Array.isArray(item.chatHistory) && item.chatHistory.length > 1 && (
                      <span>質問履歴 {item.chatHistory.length - 1}件</span>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDeleteHistoryItem(item.id)}
                        className="px-2 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                      >
                        削除
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-bold ${
                          isDark ? 'bg-slate-700 text-slate-300' : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        戻す
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          isDark
                            ? 'text-slate-500 hover:text-rose-400 hover:bg-slate-700/60'
                            : 'text-gray-400 hover:text-rose-600 hover:bg-gray-200/70'
                        }`}
                        title="この履歴を削除"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectHistoryItem(item)}
                        className={`p-1.5 rounded-lg ${isDark ? 'text-slate-400' : 'text-gray-400'}`}
                        title="この単元を開く"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // PC表示時は左ペインにスキャンが常時表示されているため、右ペインは 'analysis' をフォールバック表示
  const effectiveRightTab = activeTab === 'scan' ? 'analysis' : activeTab;

  const QUICK_PROMPTS = [
    'この物理現象を日常の例でたとえて！',
    'なぜこの公式を使うの？立式のコツは？',
    '正の向きや符号の決め方を教えて！',
    '登場する文字と単位を整理して！',
    '極限（0や∞）で式が正しいか確かめて！'
  ];

  const PHYSICS_SYMBOLS = ['Δ', 'θ', 'μ', 'ω', 'λ', 'π', '²', '√', '→', '±'];

  const handleInsertPhysicsSymbol = (sym) => {
    setCurrentMessage((prev) => prev + sym);
  };

  return (
    <div className={`min-h-[100dvh] font-sans flex flex-col md:flex-row overflow-x-hidden transition-colors duration-200 ${
      isDark ? 'bg-slate-950 text-slate-100' : 'bg-emerald-50 text-gray-800'
    }`}>
      
      {/* ================= MOBILE TOP HEADER (< md) ================= */}
      <header className={`md:hidden sticky top-0 z-30 backdrop-blur-md border-b px-3.5 h-14 flex items-center justify-between shadow-2xs shrink-0 transition-colors ${
        isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-emerald-100'
      }`}>
        <div className="flex items-center gap-2 min-w-0">
          <div className="bg-emerald-500 p-1.5 rounded-xl shrink-0">
            <Atom className="text-white w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className={`text-base font-extrabold tracking-tight truncate ${isDark ? 'text-slate-100' : 'text-emerald-950'}`}>物理わかるくん</h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {analysisResult && quizzes.length > 0 && (
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="bg-emerald-600 active:bg-emerald-700 text-white text-xs font-bold px-2.5 py-2 rounded-xl flex items-center gap-1 shadow-2xs"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>共有</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => { setImportError(''); setIsImportModalOpen(true); }}
            className={`border text-xs font-bold px-2.5 py-2 rounded-xl flex items-center gap-1 ${
              isDark
                ? 'bg-indigo-950/60 active:bg-indigo-900/70 text-indigo-300 border-indigo-800'
                : 'bg-indigo-50 active:bg-indigo-100 text-indigo-700 border-indigo-200'
            }`}
            title="共有コードから問題に挑戦"
          >
            <Download className="w-3.5 h-3.5" />
            <span>読込</span>
          </button>
          <button
            type="button"
            onClick={toggleQuickTheme}
            className={`p-2 rounded-xl border transition-colors ${
              isDark
                ? 'bg-slate-800 active:bg-slate-700 text-amber-400 border-slate-700'
                : 'bg-gray-100 active:bg-gray-200 text-gray-700 border-gray-200'
            }`}
            title={isDark ? 'ライトテーマ（白メイン）に切替' : 'ダークテーマ（黒メイン）に切替'}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className={`relative p-2 rounded-xl border transition-colors ${
              isDark
                ? 'bg-slate-800 active:bg-slate-700 text-slate-200 border-slate-700'
                : 'bg-gray-100 active:bg-gray-200 text-gray-700 border-gray-200'
            }`}
            title="学習・外観設定"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ================= DESKTOP LEFT SIDEBAR (md+) ================= */}
      <aside className={`hidden md:flex md:w-1/3 lg:w-[380px] border-r p-6 flex-col shadow-lg z-10 h-screen overflow-y-auto shrink-0 transition-colors ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-emerald-100'
      }`}>
        <div className="flex items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-emerald-500 p-2 rounded-xl shrink-0">
              <Atom className="text-white w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className={`text-lg font-bold tracking-tight truncate ${isDark ? 'text-slate-100' : 'text-emerald-900'}`}>物理わかるくん</h1>
              <p className={`text-[11px] font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>力学・熱・波動・電磁気・原子対応</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleQuickTheme}
              className={`p-2 rounded-xl border transition-colors ${
                isDark
                  ? 'bg-slate-800 hover:bg-slate-700 text-amber-400 border-slate-700'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-200'
              }`}
              title={isDark ? 'ライトテーマ（白メイン）に切替' : 'ダークテーマ（黒メイン）に切替'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => { setImportError(''); setIsImportModalOpen(true); }}
              className={`text-xs font-bold border px-2.5 py-2 rounded-xl flex items-center gap-1 transition-colors ${
                isDark
                  ? 'bg-indigo-950/60 text-indigo-300 hover:bg-indigo-900/70 border-indigo-800'
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200'
              }`}
              title="友達から送られた共有問題コードを読み込みます"
            >
              <Download className="w-3.5 h-3.5" />
              共有挑戦
            </button>
          </div>
        </div>

        {/* API Settings Box */}
        <div className={`p-4 rounded-2xl border mb-6 ${
          isDark ? 'bg-slate-800/50 border-slate-800' : 'bg-gray-50 border-gray-200'
        }`}>
          <div className="flex items-center gap-2 mb-3">
            <Settings className={`w-4 h-4 ${isDark ? 'text-slate-400' : 'text-gray-500'}`} />
            <span className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-gray-700'}`}>Gemini API・学習設定</span>
          </div>
          {renderApiSettingsContent()}
        </div>

        <div className="flex-1 flex flex-col space-y-5">
          <div>
            <h2 className={`text-xs font-bold mb-3 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>ノートをスキャン</h2>
            {renderUploadArea(false)}
          </div>
          {renderStudyHistoryList()}
        </div>

        {/* Feature Highlights */}
        <div className="mt-6 space-y-3">
          <div className={`flex items-start gap-3 p-3.5 rounded-xl border ${
            isDark ? 'bg-emerald-950/30 border-emerald-900/70' : 'bg-emerald-50/60 border-emerald-100'
          }`}>
            <Compass className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <p className={`text-xs leading-relaxed ${isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>公式の丸暗記ではなく「なぜその現象が起きるのか・どう立式するか」を噛み砕いて解説します。</p>
          </div>
          <div className={`flex items-start gap-3 p-3.5 rounded-xl border ${
            isDark ? 'bg-blue-950/30 border-blue-900/70' : 'bg-blue-50/60 border-blue-100'
          }`}>
            <MessageCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <p className={`text-xs leading-relaxed ${isDark ? 'text-blue-300' : 'text-blue-800'}`}>符号の決め方や文字の意味など、物理でつまずきやすい疑問を何度でも質問できます。</p>
          </div>
        </div>
      </aside>

      {/* ================= MAIN CONTENT AREA ================= */}
      <main className={`flex-1 flex flex-col md:h-screen min-w-0 transition-colors ${
        isDark ? 'bg-slate-950' : 'bg-gray-50'
      }`}>
        
        {/* Desktop Top Tabs (md+) */}
        <div className={`hidden md:flex items-center justify-between border-b px-6 pt-3 shrink-0 transition-colors ${
          isDark ? 'border-slate-800 bg-slate-900' : 'border-gray-200 bg-white'
        }`}>
          <div className="flex">
            <button
              type="button"
              onClick={() => setActiveTab('analysis')}
              className={`px-5 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                effectiveRightTab === 'analysis' 
                  ? isDark
                    ? 'border-emerald-500 text-emerald-400 font-bold'
                    : 'border-emerald-500 text-emerald-700 font-bold'
                  : isDark
                    ? 'border-transparent text-slate-400 hover:text-slate-200'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              まとめと解説
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              className={`px-5 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                effectiveRightTab === 'quiz' 
                  ? isDark
                    ? 'border-emerald-500 text-emerald-400 font-bold'
                    : 'border-emerald-500 text-emerald-700 font-bold'
                  : isDark
                    ? 'border-transparent text-slate-400 hover:text-slate-200'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              演習・理解度診断
              {analysisResult && quizzes.length > 0 && (
                <span className={`ml-1 px-2 py-0.5 text-xs font-bold rounded-full ${
                  hasQuizProgress
                    ? isDark ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-emerald-100 text-emerald-800'
                    : isDark ? 'bg-slate-800 text-slate-300' : 'bg-gray-100 text-gray-600'
                }`}>
                  {hasQuizProgress ? `${masteryScore}点` : `${quizzes.length}問`}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`px-5 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                effectiveRightTab === 'chat' 
                  ? isDark
                    ? 'border-emerald-500 text-emerald-400 font-bold'
                    : 'border-emerald-500 text-emerald-700 font-bold'
                  : isDark
                    ? 'border-transparent text-slate-400 hover:text-slate-200'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              チューターに質問
            </button>
          </div>

          {analysisResult && quizzes.length > 0 && (
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="mb-2 ml-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-sm flex items-center gap-1.5 transition-colors shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              問題を共有
            </button>
          )}
        </div>

        {/* --- MOBILE SCAN TAB VIEW (< md & activeTab === 'scan') --- */}
        {activeTab === 'scan' && (
          <div className="md:hidden flex-1 overflow-y-auto p-4 pb-24 space-y-5 animate-fade-in">
            {renderUploadArea(true)}

            {renderStudyHistoryList()}

            <div className={`p-4 rounded-2xl border shadow-2xs space-y-3 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200/80'
            }`}>
              <p className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>物理わかるくんの使い方</p>
              <div className="flex items-start gap-3">
                <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-emerald-950 text-emerald-300' : 'bg-emerald-100 text-emerald-700'
                }`}>1</span>
                <p className={`text-xs leading-relaxed pt-0.5 ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>物理の板書や図解ノートを撮影すると、分野判定・文字記号の意味・現象解説を自動作成します。</p>
              </div>
              <div className="flex items-start gap-3">
                <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-blue-950 text-blue-300' : 'bg-blue-100 text-blue-700'
                }`}>2</span>
                <p className={`text-xs leading-relaxed pt-0.5 ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>下の「理解度診断」で物理の4択テストとアンケートに答えて理解度をスコア化！</p>
              </div>
              <div className="flex items-start gap-3">
                <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-indigo-950 text-indigo-300' : 'bg-indigo-100 text-indigo-700'
                }`}>3</span>
                <p className={`text-xs leading-relaxed pt-0.5 ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>立式のコツや符号ミスなど、納得いくまで物理専用チューターに質問できます。</p>
              </div>
            </div>
          </div>
        )}

        {/* --- ANALYSIS TAB VIEW --- */}
        {((activeTab === 'analysis') || (activeTab === 'scan')) && (
          <div className={`${activeTab === 'scan' ? 'hidden md:block' : 'block'} flex-1 overflow-y-auto p-4 pb-24 md:p-8 md:pb-8`}>
            <div className="max-w-3xl mx-auto">
              {!analysisResult && !isAnalyzing && (
                <div className={`flex flex-col items-center justify-center min-h-[360px] text-center px-4 ${
                  isDark ? 'text-slate-500' : 'text-gray-400'
                }`}>
                  <ImageIcon className={`w-14 h-14 mb-3 ${isDark ? 'text-slate-700' : 'text-gray-300'}`} />
                  <p className="text-sm leading-relaxed mb-4">
                    まだノートが読み込まれていません。<br className="md:hidden" />ノートの画像をスキャンするか、共有問題コードを読み込んでください。
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('scan')}
                    className="md:hidden bg-emerald-600 text-white text-sm font-bold px-5 py-3 rounded-2xl shadow-sm flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    ノート撮影画面へ
                  </button>
                </div>
              )}

              {isAnalyzing && (
                <div className="space-y-4 animate-pulse">
                  <div className={`h-7 rounded-lg w-2/3 ${isDark ? 'bg-slate-800' : 'bg-gray-200'}`}></div>
                  <div className={`h-36 rounded-2xl w-full ${isDark ? 'bg-slate-800' : 'bg-gray-200'}`}></div>
                  <div className={`h-48 rounded-2xl w-full ${isDark ? 'bg-slate-800' : 'bg-gray-200'}`}></div>
                </div>
              )}

              {analysisResult && !isAnalyzing && (
                <div className="space-y-5 md:space-y-8 animate-fade-in">
                  
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      {analysisResult.field && (
                        <span className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full border mb-2 ${
                          isDark
                            ? 'bg-emerald-950/70 border-emerald-800 text-emerald-300'
                            : 'bg-emerald-100/80 border-emerald-200 text-emerald-800'
                        }`}>
                          <Atom className="w-3.5 h-3.5" />
                          分野：{analysisResult.field}
                        </span>
                      )}
                      <h2 className={`text-xl sm:text-2xl md:text-3xl font-extrabold mb-1.5 leading-snug ${
                        isDark ? 'text-slate-100' : 'text-gray-900'
                      }`}>
                        <MathText text={analysisResult.title || '無題の物理ノート'} katexLoaded={katexLoaded} />
                      </h2>
                      <div className="h-1 w-16 bg-emerald-500 rounded"></div>
                    </div>
                    {analysisResult.sharedFromScore !== null && analysisResult.sharedFromScore !== undefined && (
                      <div className={`border px-3.5 py-2 rounded-xl text-xs font-bold ${
                        isDark ? 'bg-indigo-950/70 border-indigo-800 text-indigo-300' : 'bg-indigo-50 border-indigo-200 text-indigo-800'
                      }`}>
                        共有元の理解度スコア: <span className="text-sm">{analysisResult.sharedFromScore}点</span>
                      </div>
                    )}
                  </div>

                  {/* 要点まとめ */}
                  <div className={`p-4 sm:p-6 rounded-2xl shadow-xs border ${
                    isDark ? 'bg-slate-900 border-emerald-900/70' : 'bg-white border-emerald-100'
                  }`}>
                    <div className="flex items-center gap-2 mb-3.5">
                      <BookMarked className={`w-5 h-5 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                      <h3 className={`text-base sm:text-lg font-bold ${isDark ? 'text-emerald-300' : 'text-emerald-900'}`}>物理法則・立式の要点</h3>
                    </div>
                    <ul className="space-y-3">
                      {analysisResult.summary?.map((item, idx) => (
                        <li key={idx} className={`flex items-start gap-2.5 text-sm sm:text-base ${
                          isDark ? 'text-slate-200' : 'text-gray-700'
                        }`}>
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                            isDark ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-emerald-100 text-emerald-700'
                          }`}>{idx + 1}</span>
                          <span className="leading-relaxed">
                            <MathText text={item} katexLoaded={katexLoaded} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* 登場する物理量・文字記号・単位ミニ辞典 */}
                  {analysisResult.keySymbols && analysisResult.keySymbols.length > 0 && (
                    <div className={`p-4 sm:p-6 rounded-2xl shadow-xs border ${
                      isDark ? 'bg-slate-900 border-violet-900/70' : 'bg-white border-violet-100'
                    }`}>
                      <div className="flex items-center gap-2 mb-3.5">
                        <Compass className={`w-5 h-5 shrink-0 ${isDark ? 'text-violet-400' : 'text-violet-600'}`} />
                        <h3 className={`text-base sm:text-lg font-bold ${isDark ? 'text-violet-300' : 'text-violet-950'}`}>登場する物理量・文字記号と単位</h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {analysisResult.keySymbols.map((sym, idx) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                              isDark ? 'bg-violet-950/25 border-violet-900/60' : 'bg-violet-50/50 border-violet-100'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`px-2.5 py-1 rounded-lg font-bold text-sm shrink-0 border ${
                                isDark
                                  ? 'bg-slate-800 border-violet-800 text-violet-200'
                                  : 'bg-white border-violet-200 text-violet-900'
                              }`}>
                                <MathText text={sym.symbol} katexLoaded={katexLoaded} />
                              </span>
                              <span className={`text-xs sm:text-sm leading-snug ${isDark ? 'text-slate-200' : 'text-gray-700'}`}>
                                <MathText text={sym.meaning} katexLoaded={katexLoaded} />
                              </span>
                            </div>
                            {sym.unit && sym.unit !== '-' && (
                              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                                isDark ? 'bg-slate-800 text-slate-300' : 'bg-white text-gray-600 border border-gray-200'
                              }`}>
                                単位: <MathText text={sym.unit} katexLoaded={katexLoaded} />
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 詳しい解説 */}
                  <div className={`p-4 sm:p-6 rounded-2xl shadow-xs border ${
                    isDark ? 'bg-slate-900 border-blue-900/70' : 'bg-white border-blue-100'
                  }`}>
                    <div className="flex items-center gap-2 mb-3.5">
                      <Sparkles className={`w-5 h-5 shrink-0 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                      <h3 className={`text-base sm:text-lg font-bold ${isDark ? 'text-blue-300' : 'text-blue-900'}`}>物理現象イメージ＆チューター解説</h3>
                    </div>
                    <div className={`text-sm sm:text-base leading-relaxed whitespace-pre-wrap ${
                      isDark ? 'text-slate-200' : 'text-gray-700'
                    }`}>
                      <MathText text={analysisResult.explanation} katexLoaded={katexLoaded} />
                    </div>
                  </div>

                  {/* 次のアクション導線 */}
                  <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-5 sm:p-6 rounded-2xl text-white shadow-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base sm:text-lg font-bold mb-1">理解度を数値でチェックしよう！</h3>
                      <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                        AIが作成した{quizzes.length}問の確認テストと簡単なアンケートで、今の理解度スコアを診断します。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('quiz')}
                      className="bg-white text-emerald-800 active:bg-emerald-50 hover:bg-emerald-50 px-5 py-3.5 rounded-xl font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2 shrink-0"
                    >
                      <BarChart3 className="w-4 h-4" />
                      テスト＆理解度診断へ
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- QUIZ & MASTERY DIAGNOSIS TAB VIEW --- */}
        {activeTab === 'quiz' && (
          <div className="flex-1 overflow-y-auto p-4 pb-24 md:p-8 md:pb-8">
            <div className="max-w-3xl mx-auto space-y-6 md:space-y-8 animate-fade-in">
              {!analysisResult ? (
                <div className={`flex flex-col items-center justify-center min-h-[360px] text-center px-4 ${
                  isDark ? 'text-slate-500' : 'text-gray-400'
                }`}>
                  <BarChart3 className={`w-14 h-14 mb-3 ${isDark ? 'text-slate-700' : 'text-gray-300'}`} />
                  <p className="text-sm mb-4">先にノートをスキャンするか、共有問題コードを読み込んでください。</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('scan')}
                    className="md:hidden bg-emerald-600 text-white text-sm font-bold px-5 py-3 rounded-2xl shadow-sm flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    ノート撮影画面へ
                  </button>
                </div>
              ) : (
                <>
                  {/* 1. 総合理解度スコアダッシュボード */}
                  {(() => {
                    const info = getMasteryInfo(masteryScore);
                    const radius = 38;
                    const circumference = 2 * Math.PI * radius;
                    const strokeDashoffset = circumference - (masteryScore / 100) * circumference;

                    return (
                      <div className={`p-4 sm:p-6 rounded-2xl border shadow-xs transition-all ${
                        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
                      }`}>
                        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
                          {/* 円形スコアゲージ */}
                          <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center shrink-0">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
                              <circle cx="48" cy="48" r={radius} stroke={isDark ? '#1e293b' : '#e5e7eb'} strokeWidth="8" fill="none" />
                              <circle
                                cx="48"
                                cy="48"
                                r={radius}
                                stroke={info.stroke}
                                strokeWidth="8"
                                strokeLinecap="round"
                                fill="none"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                                className="transition-all duration-700 ease-out"
                              />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                              <span className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-gray-400'}`}>理解度</span>
                              <span className={`text-xl sm:text-2xl font-extrabold ${info.color}`}>
                                {masteryScore}<span className={`text-xs font-normal ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>点</span>
                              </span>
                            </div>
                          </div>

                          {/* 内訳バーとフィードバック */}
                          <div className="flex-1 w-full space-y-3">
                            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <Award className={`w-5 h-5 ${info.color}`} />
                                <span className={`text-base sm:text-lg font-bold ${info.color}`}>
                                  ランク {info.rank}：{info.label}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setIsShareModalOpen(true)}
                                className={`text-xs font-bold border px-3 py-2 rounded-xl flex items-center gap-1.5 transition-colors ${
                                  isDark
                                    ? 'bg-emerald-950/60 text-emerald-300 active:bg-emerald-900/70 border-emerald-800'
                                    : 'bg-emerald-50 text-emerald-700 active:bg-emerald-100 border-emerald-200'
                                }`}
                              >
                                <Share2 className="w-3.5 h-3.5" />
                                問題とスコアを共有
                              </button>
                            </div>

                            {/* 2つの指標メーター */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className={`p-3 rounded-xl border ${
                                isDark ? 'bg-slate-800/70 border-slate-700/80' : 'bg-gray-50 border-gray-100'
                              }`}>
                                <div className={`flex justify-between text-xs font-bold mb-1.5 ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
                                  <span>確認テスト正答率 (60%)</span>
                                  <span>{correctQuizCount}/{totalQuizzes}問 ({accuracyRate}%)</span>
                                </div>
                                <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-700' : 'bg-gray-200'}`}>
                                  <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${accuracyRate}%` }} />
                                </div>
                              </div>
                              <div className={`p-3 rounded-xl border ${
                                isDark ? 'bg-slate-800/70 border-slate-700/80' : 'bg-gray-50 border-gray-100'
                              }`}>
                                <div className={`flex justify-between text-xs font-bold mb-1.5 ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
                                  <span>自己理解度アンケート (40%)</span>
                                  <span>{answeredSurveyCount}/{SURVEY_ITEMS.length}項目 ({surveyRate}%)</span>
                                </div>
                                <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-700' : 'bg-gray-200'}`}>
                                  <div className="bg-blue-500 h-full transition-all duration-500" style={{ width: `${surveyRate}%` }} />
                                </div>
                              </div>
                            </div>

                            <p className={`text-xs px-3 py-2.5 rounded-xl border leading-relaxed ${
                              isDark ? 'text-slate-300 bg-slate-800/60 border-slate-700/80' : 'text-gray-600 bg-gray-50 border-gray-100'
                            }`}>
                              {getMetaCognitionFeedback()}
                            </p>
                          </div>
                        </div>

                        {hasQuizProgress && (
                          <div className={`mt-4 pt-3.5 border-t flex justify-end ${isDark ? 'border-slate-800' : 'border-gray-100'}`}>
                            <button
                              type="button"
                              onClick={handleAskTutorWithDiagnosis}
                              className="w-full sm:w-auto text-xs font-bold bg-blue-600 active:bg-blue-700 text-white px-4 py-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                            >
                              <MessageCircle className="w-4 h-4" />
                              この診断結果をもとにチューターに復習相談する
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* 2. AI作成 4択確認テスト */}
                  <div className="space-y-4">
                    <div className={`p-4 rounded-2xl border shadow-2xs space-y-3 ${
                      isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
                    }`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Lightbulb className="w-5 h-5 text-orange-500" />
                          <h3 className={`text-base sm:text-lg font-bold ${isDark ? 'text-slate-100' : 'text-gray-900'}`}>AI作成の確認テスト（全{quizzes.length}問）</h3>
                        </div>
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                          isDark
                            ? (DIFFICULTY_LEVELS[analysisResult.difficulty] || currentDifficultyInfo).darkBadgeColor
                            : (DIFFICULTY_LEVELS[analysisResult.difficulty] || currentDifficultyInfo).badgeColor
                        }`}>
                          現在：{(DIFFICULTY_LEVELS[analysisResult.difficulty] || currentDifficultyInfo).label}
                        </span>
                      </div>

                      {/* 難易度変更＆その難易度で即再生成 */}
                      <div className={`pt-2 border-t space-y-2 ${isDark ? 'border-slate-800' : 'border-gray-100'}`}>
                        <div className={`flex items-center justify-between text-xs ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                          <span>難易度を選んで作り直す（設定は自動保存）</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {Object.values(DIFFICULTY_LEVELS).map((level) => {
                            const isCurrentProfile = userProfile.difficulty === level.id;
                            return (
                              <button
                                key={level.id}
                                type="button"
                                disabled={isGeneratingMoreQuizzes}
                                onClick={() => handleRegenerateQuizzes(level.id)}
                                className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1 disabled:opacity-50 ${
                                  isCurrentProfile
                                    ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                                    : isDark
                                      ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-orange-50 hover:border-orange-200'
                                }`}
                              >
                                <RefreshCw className={`w-3 h-3 ${isGeneratingMoreQuizzes && isCurrentProfile ? 'animate-spin' : ''}`} />
                                <span>{level.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 物足りない場合の自動レベルアップ提案バナー */}
                      {answeredQuizCount === totalQuizzes && totalQuizzes > 0 && accuracyRate >= 80 && nextDifficultyInfo && (
                        <div className={`border rounded-xl p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 ${
                          isDark
                            ? 'bg-amber-950/40 border-amber-800/80'
                            : 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200'
                        }`}>
                          <div className="flex items-start gap-2.5">
                            <TrendingUp className={`w-5 h-5 shrink-0 mt-0.5 ${isDark ? 'text-amber-400' : 'text-orange-600'}`} />
                            <div>
                              <p className={`text-xs sm:text-sm font-extrabold ${isDark ? 'text-amber-200' : 'text-amber-950'}`}>
                                高正答率クリア！この難易度はもう余裕かも？
                              </p>
                              <p className={`text-xs mt-0.5 ${isDark ? 'text-amber-400' : 'text-amber-800'}`}>
                                次の「{nextDifficultyInfo.label}」レベルに引き上げて問題を作り直せます。
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isGeneratingMoreQuizzes}
                            onClick={() => handleRegenerateQuizzes(nextDifficultyInfo.id)}
                            className="bg-orange-600 active:bg-orange-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-2xs flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                          >
                            <Flame className="w-3.5 h-3.5" />
                            <span>{nextDifficultyInfo.shortLabel}レベルで再挑戦</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {quizzes.map((q, qIdx) => {
                      const selectedIdx = userAnswers[qIdx];
                      const isAnswered = selectedIdx !== undefined;
                      const isCorrect = selectedIdx === q.correctIndex;
                      const optionLabels = ['A', 'B', 'C', 'D'];
                      const verifyResult = quizVerifyResults[qIdx];
                      const isVerifyingThis = verifyingQuizIndex === qIdx;

                      return (
                        <div key={qIdx} className={`p-4 sm:p-6 rounded-2xl shadow-xs border space-y-3.5 ${
                          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
                        }`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className={`text-sm sm:text-base font-bold leading-relaxed ${isDark ? 'text-slate-100' : 'text-gray-900'}`}>
                              <span className={`inline-block text-xs font-extrabold px-2 py-0.5 rounded-md mr-2 ${
                                isDark ? 'bg-orange-950/80 text-orange-300 border border-orange-800' : 'bg-orange-100 text-orange-800'
                              }`}>
                                Q{qIdx + 1}
                              </span>
                              <MathText text={q.question} katexLoaded={katexLoaded} />
                            </div>
                            {isAnswered && (
                              <span className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                                isCorrect
                                  ? isDark ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-emerald-100 text-emerald-700'
                                  : isDark ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-rose-100 text-rose-700'
                              }`}>
                                {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                                {isCorrect ? '正解' : '不正解'}
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-2.5">
                            {q.options.map((opt, oIdx) => {
                              let btnStyle = isDark
                                ? 'bg-slate-800/90 active:bg-emerald-950/50 border-slate-700 text-slate-100 hover:bg-slate-800'
                                : 'bg-gray-50 active:bg-emerald-50 border-gray-200 text-gray-800';
                              if (isAnswered) {
                                if (oIdx === q.correctIndex) {
                                  btnStyle = isDark
                                    ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200 font-bold ring-1 ring-emerald-500'
                                    : 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold ring-1 ring-emerald-500';
                                } else if (oIdx === selectedIdx) {
                                  btnStyle = isDark
                                    ? 'bg-rose-950/70 border-rose-500 text-rose-200'
                                    : 'bg-rose-50 border-rose-400 text-rose-900';
                                } else {
                                  btnStyle = isDark
                                    ? 'bg-slate-800/40 border-slate-800 text-slate-500 opacity-70'
                                    : 'bg-gray-50 border-gray-200 text-gray-400 opacity-70';
                                }
                              }

                              return (
                                <button
                                  type="button"
                                  key={oIdx}
                                  onClick={() => handleSelectQuizAnswer(qIdx, oIdx)}
                                  className={`w-full text-left p-3.5 min-h-[48px] rounded-xl border transition-all flex items-center gap-3 ${btnStyle}`}
                                >
                                  <span className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${
                                    isDark ? 'bg-slate-900 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-gray-800'
                                  }`}>
                                    {optionLabels[oIdx] || oIdx + 1}
                                  </span>
                                  <span className="text-sm leading-relaxed">
                                    <MathText text={opt} katexLoaded={katexLoaded} />
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {isAnswered && (
                            <div className={`mt-2 p-3.5 rounded-xl border text-xs sm:text-sm leading-relaxed ${
                              isDark ? 'bg-blue-950/40 border-blue-900/70 text-slate-200' : 'bg-blue-50/70 border-blue-100 text-gray-700'
                            }`}>
                              <p className={`font-bold mb-1 ${isDark ? 'text-blue-300' : 'text-blue-900'}`}>💡 解説</p>
                              <MathText text={q.explanation} katexLoaded={katexLoaded} />
                            </div>
                          )}

                          {/* AI検算チェックボタン＆検算レポート */}
                          <div className={`pt-2 border-t flex flex-col gap-2.5 ${isDark ? 'border-slate-800' : 'border-gray-100'}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-gray-400'}`}>
                                {verifyResult?.isValid === true
                                  ? '検算官AIによるダブルチェック済み'
                                  : '答えや式変形に違和感があるときは再検算できます'}
                              </span>
                              <button
                                type="button"
                                disabled={verifyingQuizIndex !== null}
                                onClick={() => handleVerifyAndFixQuiz(qIdx)}
                                className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all disabled:opacity-50 ${
                                  verifyResult?.isValid === true
                                    ? isDark
                                      ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                    : isDark
                                      ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                                      : 'bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700'
                                }`}
                              >
                                {isVerifyingThis ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" />
                                    <span>検算中...</span>
                                  </>
                                ) : verifyResult?.isValid === true ? (
                                  <>
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>AI検算済み（再確認）</span>
                                  </>
                                ) : (
                                  <>
                                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                                    <span>この答えおかしくない？AI再検算</span>
                                  </>
                                )}
                              </button>
                            </div>

                            {verifyResult && (
                              <div className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
                                verifyResult.isValid === true
                                  ? isDark
                                    ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                                    : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                                  : verifyResult.isValid === false
                                    ? isDark
                                      ? 'bg-amber-950/40 border-amber-800/80 text-amber-200'
                                      : 'bg-amber-50 border-amber-200 text-amber-950'
                                    : isDark
                                      ? 'bg-rose-950/40 border-rose-800/80 text-rose-200'
                                      : 'bg-rose-50 border-rose-200 text-rose-900'
                              }`}>
                                {verifyResult.isValid === true ? (
                                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                ) : (
                                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                                )}
                                <div className="space-y-1">
                                  <p className="font-extrabold">
                                    {verifyResult.isValid === true
                                      ? 'AI検算結果：立式・計算・正解番号すべて正確です'
                                      : verifyResult.isValid === false
                                        ? 'AI検算結果：誤りを検出し、正しい問題・選択肢に自動修正しました！'
                                        : '検算エラー'}
                                  </p>
                                  <div>
                                    <MathText text={verifyResult.reason} katexLoaded={katexLoaded} />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 3. 理解度セルフチェックアンケート */}
                  <div className={`p-4 sm:p-6 rounded-2xl shadow-xs border space-y-4 ${
                    isDark ? 'bg-slate-900 border-indigo-900/70' : 'bg-white border-indigo-100'
                  }`}>
                    <div className="flex items-center gap-2">
                      <HelpCircle className={`w-5 h-5 shrink-0 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} />
                      <div>
                        <h3 className={`text-base sm:text-lg font-bold ${isDark ? 'text-indigo-200' : 'text-indigo-950'}`}>30秒理解度アンケート</h3>
                        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>今の正直な感覚をタップすると、理解度スコアに反映されます</p>
                      </div>
                    </div>

                    <div className="space-y-3.5">
                      {SURVEY_ITEMS.map((item) => (
                        <div key={item.id} className={`p-3.5 rounded-xl border space-y-2.5 ${
                          isDark ? 'bg-indigo-950/30 border-indigo-900/60' : 'bg-indigo-50/40 border-indigo-100/80'
                        }`}>
                          <p className={`text-xs sm:text-sm font-bold ${isDark ? 'text-slate-200' : 'text-gray-800'}`}>{item.question}</p>
                          <div className="grid grid-cols-3 gap-2">
                            {item.options.map((opt) => {
                              const isSelected = surveyAnswers[item.id] === opt.score;
                              return (
                                <button
                                  type="button"
                                  key={opt.label}
                                  onClick={() => setSurveyAnswers(prev => ({ ...prev, [item.id]: opt.score }))}
                                  className={`py-2.5 px-1.5 min-h-[42px] rounded-xl text-xs font-bold border transition-all ${
                                    isSelected
                                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                      : isDark
                                        ? 'bg-slate-800 text-slate-300 border-slate-700 active:bg-indigo-950'
                                        : 'bg-white text-gray-700 border-gray-200 active:bg-indigo-50'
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
                </>
              )}
            </div>
          </div>
        )}

        {/* --- CHAT TAB VIEW (スマホキーボード・片手操作最適化) --- */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col h-[calc(100dvh-120px)] md:h-[calc(100vh-53px)] md:p-6">
            <div className={`flex flex-col flex-1 max-w-4xl w-full mx-auto md:rounded-2xl md:shadow-sm md:border overflow-hidden ${
              isDark ? 'bg-slate-900 md:border-slate-800' : 'bg-white md:border-gray-200'
            }`}>
              
              {/* Chat Messages */}
              <div className={`flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 ${isDark ? 'bg-slate-950' : 'bg-gray-50'}`}>
                {chatHistory.length === 0 && (
                   <div className={`h-full flex flex-col items-center justify-center text-center space-y-3 px-4 ${
                     isDark ? 'text-slate-500' : 'text-gray-400'
                   }`}>
                      <Bot className={`w-12 h-12 ${isDark ? 'text-emerald-700' : 'text-emerald-300'}`} />
                      <p className="text-sm leading-relaxed">
                        ノートをスキャンするか、下の質問ボタンからいつでもチューターに話しかけられるよ！
                      </p>
                   </div>
                )}
                
                {chatHistory.map((msg, idx) => (
                  <div key={idx} className={`flex gap-2.5 sm:gap-3.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    {/* Avatar */}
                    <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      msg.role === 'user'
                        ? isDark ? 'bg-blue-950 text-blue-300' : 'bg-blue-100 text-blue-600'
                        : isDark ? 'bg-emerald-950 text-emerald-300' : 'bg-emerald-100 text-emerald-600'
                    }`}>
                      {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    
                    {/* Bubble */}
                    <div className={`max-w-[82%] sm:max-w-[75%] px-3.5 py-2.5 sm:p-4 rounded-2xl text-sm sm:text-base shadow-2xs whitespace-pre-wrap leading-relaxed ${
                      msg.role === 'user' 
                        ? 'bg-blue-600 text-white rounded-tr-xs' 
                        : isDark
                          ? 'bg-slate-900 border border-slate-800 text-slate-100 rounded-tl-xs'
                          : 'bg-white border border-gray-100 text-gray-800 rounded-tl-xs'
                    }`}>
                      <MathText text={msg.text} katexLoaded={katexLoaded} />
                    </div>
                  </div>
                ))}
                
                {isChatting && (
                  <div className="flex gap-2.5 flex-row">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      isDark ? 'bg-emerald-950 text-emerald-300' : 'bg-emerald-100 text-emerald-600'
                    }`}>
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className={`border rounded-2xl rounded-tl-xs px-3.5 py-2.5 flex items-center gap-2 text-xs shadow-2xs ${
                      isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-gray-100 text-gray-500'
                    }`}>
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
                      <span>チューターが考え中...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* スマホで文字を打たずに聞けるワンタップ質問チップ */}
              <div className={`px-3 pt-2 pb-1 border-t flex gap-2 overflow-x-auto no-scrollbar ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'
              }`}>
                {QUICK_PROMPTS.map((qText) => (
                  <button
                    key={qText}
                    type="button"
                    disabled={isChatting}
                    onClick={() => handleSendMessage(null, qText)}
                    className={`shrink-0 text-xs font-medium border px-3 py-1.5 rounded-full transition-colors disabled:opacity-50 ${
                      isDark
                        ? 'bg-emerald-950/60 text-emerald-300 active:bg-emerald-900/70 border-emerald-800'
                        : 'bg-emerald-50 text-emerald-800 active:bg-emerald-100 border-emerald-200'
                    }`}
                  >
                    {qText}
                  </button>
                ))}
              </div>

              {/* 物理記号・ギリシャ文字クイック入力バー */}
              <div className={`px-3 py-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
                isDark ? 'bg-slate-900' : 'bg-white'
              }`}>
                <span className={`text-[10px] font-bold shrink-0 ${isDark ? 'text-slate-500' : 'text-gray-400'}`}>物理記号:</span>
                {PHYSICS_SYMBOLS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    disabled={isChatting}
                    onClick={() => handleInsertPhysicsSymbol(sym)}
                    className={`shrink-0 min-w-[28px] h-7 px-2 rounded-lg text-xs font-bold border transition-colors disabled:opacity-50 ${
                      isDark
                        ? 'bg-slate-800 text-slate-200 border-slate-700 active:bg-slate-700'
                        : 'bg-gray-100 text-gray-700 border-gray-200 active:bg-gray-200'
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>

              {/* Chat Input */}
              <form onSubmit={(e) => handleSendMessage(e)} className={`p-2.5 sm:p-3.5 flex gap-2 items-end ${
                isDark ? 'bg-slate-900' : 'bg-white'
              }`}>
                <textarea
                  rows={1}
                  value={currentMessage}
                  onChange={(e) => setCurrentMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  placeholder="物理の現象や式の意味を何でも聞いてね！"
                  className={`flex-1 resize-none border rounded-2xl px-3.5 py-2.5 text-sm leading-snug max-h-28 focus:outline-none focus:border-emerald-500 ${
                    isDark
                      ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-400'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                  disabled={isChatting}
                />
                <button
                  type="submit"
                  disabled={!currentMessage.trim() || isChatting}
                  className={`bg-emerald-600 active:bg-emerald-700 text-white w-11 h-11 rounded-2xl flex items-center justify-center transition-colors shadow-xs shrink-0 ${
                    isDark ? 'disabled:bg-slate-800 disabled:text-slate-600' : 'disabled:bg-gray-300'
                  }`}
                  title="送信"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* ================= MOBILE BOTTOM NAVIGATION BAR (< md) ================= */}
      <nav className={`md:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-md border-t grid grid-cols-4 h-16 px-1 transition-colors ${
        isDark
          ? 'bg-slate-900/95 border-slate-800 shadow-[0_-2px_10px_rgba(0,0,0,0.3)]'
          : 'bg-white/95 border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]'
      }`}>
        <button
          type="button"
          onClick={() => setActiveTab('scan')}
          className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'scan'
              ? isDark ? 'text-emerald-400 font-bold' : 'text-emerald-600 font-bold'
              : isDark ? 'text-slate-400' : 'text-gray-500'
          }`}
        >
          <Camera className={`w-5 h-5 ${activeTab === 'scan' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[11px]">ノート撮影</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('analysis')}
          className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'analysis'
              ? isDark ? 'text-emerald-400 font-bold' : 'text-emerald-600 font-bold'
              : isDark ? 'text-slate-400' : 'text-gray-500'
          }`}
        >
          <BookOpen className={`w-5 h-5 ${activeTab === 'analysis' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[11px]">まとめ解説</span>
          {analysisResult && activeTab !== 'analysis' && (
            <span className="absolute top-2 right-5 w-2 h-2 bg-emerald-500 rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('quiz')}
          className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'quiz'
              ? isDark ? 'text-emerald-400 font-bold' : 'text-emerald-600 font-bold'
              : isDark ? 'text-slate-400' : 'text-gray-500'
          }`}
        >
          <BarChart3 className={`w-5 h-5 ${activeTab === 'quiz' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[11px]">理解度診断</span>
          {analysisResult && quizzes.length > 0 && (
            <span className={`absolute top-1.5 right-2.5 px-1.5 py-0.2 text-[10px] font-extrabold rounded-full ${
              isDark ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-emerald-100 text-emerald-800'
            }`}>
              {hasQuizProgress ? `${masteryScore}点` : `${quizzes.length}問`}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'chat'
              ? isDark ? 'text-emerald-400 font-bold' : 'text-emerald-600 font-bold'
              : isDark ? 'text-slate-400' : 'text-gray-500'
          }`}
        >
          <MessageCircle className={`w-5 h-5 ${activeTab === 'chat' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[11px]">質問チャット</span>
        </button>
      </nav>

      {/* --- Modal 0: スマホ用 API設定モーダル --- */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className={`rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border max-h-[85dvh] overflow-y-auto space-y-4 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'
          }`}>
            <div className={`flex items-center justify-between border-b pb-3 ${isDark ? 'border-slate-800' : 'border-gray-100'}`}>
              <div className="flex items-center gap-2">
                <Settings className={`w-5 h-5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                <h3 className={`text-base font-bold ${isDark ? 'text-slate-100' : 'text-gray-900'}`}>Gemini API・学習設定</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className={`p-1.5 rounded-lg ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-gray-400 hover:text-gray-600'}`}
              >
                ✕
              </button>
            </div>
            {renderApiSettingsContent()}
            <button
              type="button"
              onClick={() => setIsSettingsOpen(false)}
              className="w-full bg-emerald-600 active:bg-emerald-700 text-white font-bold py-3 rounded-xl text-sm shadow-xs"
            >
              設定を完了する
            </button>
          </div>
        </div>
      )}

      {/* --- Modal 1: 問題共有モーダル --- */}
      {isShareModalOpen && analysisResult && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className={`rounded-t-3xl sm:rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border max-h-[90dvh] overflow-y-auto space-y-5 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'
          }`}>
            <div className={`flex items-center justify-between border-b pb-3 ${isDark ? 'border-slate-800' : 'border-gray-100'}`}>
              <div className="flex items-center gap-2">
                <Share2 className={`w-5 h-5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                <h3 className={`text-base sm:text-lg font-bold ${isDark ? 'text-slate-100' : 'text-gray-900'}`}>AI作成問題を友達に共有</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                className={`p-1.5 rounded-lg ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-gray-400 hover:text-gray-600'}`}
              >
                ✕
              </button>
            </div>

            {/* SNS・スクショ共有用プレビューカード */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>シェアカードプレビュー</span>
                <div className={`flex gap-1 p-1 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-gray-100'}`}>
                  <button
                    type="button"
                    onClick={() => setSharePreviewMode('question')}
                    className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
                      sharePreviewMode === 'question'
                        ? isDark ? 'bg-slate-700 text-emerald-300 shadow-xs' : 'bg-white text-emerald-700 shadow-xs'
                        : isDark ? 'text-slate-400' : 'text-gray-500'
                    }`}
                  >
                    問題カード
                  </button>
                  <button
                    type="button"
                    onClick={() => setSharePreviewMode('result')}
                    className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
                      sharePreviewMode === 'result'
                        ? isDark ? 'bg-slate-700 text-emerald-300 shadow-xs' : 'bg-white text-emerald-700 shadow-xs'
                        : isDark ? 'text-slate-400' : 'text-gray-500'
                    }`}
                  >
                    理解度スコアカード
                  </button>
                </div>
              </div>

              {sharePreviewMode === 'question' ? (
                <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-4 sm:p-5 rounded-2xl shadow-md space-y-3">
                  <div className="flex items-center justify-between text-xs text-emerald-100">
                    <span className="font-bold tracking-wider">物理わかるくん 共有ドリル</span>
                    <span className="bg-white/20 px-2 py-0.5 rounded-full font-bold">
                      {(DIFFICULTY_LEVELS[analysisResult.difficulty] || currentDifficultyInfo).label}・全{quizzes.length}問
                    </span>
                  </div>
                  <h4 className="text-base sm:text-lg font-extrabold leading-snug">{analysisResult.title}</h4>
                  <div className="bg-white/15 backdrop-blur-xs rounded-xl p-3.5 text-sm space-y-2">
                    <p className="font-bold text-emerald-100 text-xs">代表問題（Q1）</p>
                    <div className="leading-relaxed">
                      <MathText text={quizzes[0]?.question || ''} katexLoaded={katexLoaded} />
                    </div>
                  </div>
                  <p className="text-xs text-emerald-100 text-right">
                    {hasQuizProgress ? `挑戦者の理解度スコア: ${masteryScore}点` : 'キミもこの問題に挑戦しよう！'}
                  </p>
                </div>
              ) : (
                <div className="bg-gradient-to-br from-indigo-600 to-blue-700 text-white p-4 sm:p-5 rounded-2xl shadow-md space-y-3">
                  <div className="flex items-center justify-between text-xs text-indigo-100">
                    <span className="font-bold tracking-wider">学習理解度レポート</span>
                    <span>ランク {getMasteryInfo(masteryScore).rank}</span>
                  </div>
                  <h4 className="text-base sm:text-lg font-extrabold">{analysisResult.title}</h4>
                  <div className="flex items-center gap-4 bg-white/15 rounded-xl p-3.5">
                    <div className="text-3xl font-extrabold">{masteryScore}<span className="text-sm font-normal">点</span></div>
                    <div className="text-xs space-y-1 text-indigo-100">
                      <p>・確認テスト正答率: {accuracyRate}%（{correctQuizCount}/{totalQuizzes}問）</p>
                      <p>・自己理解度アンケート: {surveyRate}%</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2種類の共有コピーアクション */}
            <div className="space-y-3 pt-1">
              {generatedShareUrl && (
                <div className={`px-3 py-2 rounded-xl border text-[11px] font-mono truncate ${
                  isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-gray-50 border-gray-200 text-gray-500'
                }`}>
                  {generatedShareUrl}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleCopyShare('url')}
                  className={`p-4 rounded-xl border-2 text-left transition-all space-y-1 ${
                    isDark
                      ? 'border-indigo-800 bg-indigo-950/40 active:bg-indigo-950/70'
                      : 'border-indigo-200 bg-indigo-50/60 active:bg-indigo-100'
                  }`}
                >
                  <div className={`flex items-center justify-between font-bold text-sm ${isDark ? 'text-indigo-200' : 'text-indigo-900'}`}>
                    <span className="flex items-center gap-1.5">
                      <Link2 className="w-4 h-4 text-indigo-500" />
                      短縮共有リンクをコピー
                    </span>
                    {copiedType === 'url' ? <Check className="w-4 h-4 text-indigo-400" /> : <Copy className="w-4 h-4 text-indigo-400" />}
                  </div>
                  <p className={`text-xs ${isDark ? 'text-indigo-400' : 'text-indigo-700'}`}>
                    {copiedType === 'url' ? '短縮リンクをコピーしました！' : '相手がタップするだけで直接テストが開く短縮URL'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyShare('text')}
                  className={`p-4 rounded-xl border-2 text-left transition-all space-y-1 ${
                    isDark
                      ? 'border-emerald-800 bg-emerald-950/40 active:bg-emerald-950/70'
                      : 'border-emerald-200 bg-emerald-50/60 active:bg-emerald-100'
                  }`}
                >
                  <div className={`flex items-center justify-between font-bold text-sm ${isDark ? 'text-emerald-200' : 'text-emerald-900'}`}>
                    <span>LINE・チャット用にコピー</span>
                    {copiedType === 'text' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-emerald-500" />}
                  </div>
                  <p className={`text-xs ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    {copiedType === 'text' ? 'コピーしました！そのまま貼り付けて送れます' : '問題文・短縮リンク・解答テキストをまとめてコピー'}
                  </p>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Modal 2: 共有問題インポートモーダル --- */}
      {isImportModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form onSubmit={handleImportSharedQuiz} className={`rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border space-y-4 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'
          }`}>
            <div className={`flex items-center justify-between border-b pb-3 ${isDark ? 'border-slate-800' : 'border-gray-100'}`}>
              <div className="flex items-center gap-2">
                <Download className={`w-5 h-5 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} />
                <h3 className={`text-base sm:text-lg font-bold ${isDark ? 'text-slate-100' : 'text-gray-900'}`}>共有された問題に挑戦する</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className={`p-1.5 rounded-lg ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-gray-400 hover:text-gray-600'}`}
              >
                ✕
              </button>
            </div>

            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
              友達から送られてきた<strong>共有リンク（URL）</strong>または<strong>共有コード</strong>を貼り付けると、同じ確認テストを解いて理解度スコアを比べることができます（通常はリンクをタップするだけで自動で開きます）。
            </p>

            <textarea
              rows={3}
              value={importCodeInput}
              onChange={(e) => setImportCodeInput(e.target.value)}
              placeholder="ここに共有リンク（https://...?q=...）または共有コードを貼り付け"
              className={`w-full p-3 text-xs font-mono border rounded-xl focus:outline-none focus:border-indigo-500 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            />

            {importError && (
              <p className="text-xs text-rose-500 font-bold">{importError}</p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className={`px-4 py-2.5 text-sm font-medium rounded-xl ${
                  isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                キャンセル
              </button>
              <button
                type="submit"
                disabled={!importCodeInput.trim()}
                className="px-5 py-2.5 text-sm font-bold bg-indigo-600 active:bg-indigo-700 text-white rounded-xl disabled:opacity-50"
              >
                問題を読み込んで開始
              </button>
            </div>
          </form>
        </div>
      )}
      
      {/* 
        Tailwind custom animation classes & Corporate Logo font stack injected via style tag 
      */}
      <style dangerouslySetInnerHTML={{__html: `
        body, button, input, textarea, select, .font-sans {
          font-family: 'Corporate Logo ver3', 'Corporate Logo ver2', 'Corporate Logo', 'コーポレート・ロゴ ver3', 'コーポレート・ロゴ ver2', 'コーポレート・ロゴ', 'M PLUS 1p', 'Zen Kaku Gothic New', sans-serif !important;
        }
        h1, h2, h3 {
          letter-spacing: 0.02em;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.35s ease-out forwards;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
    </div>
  );
}