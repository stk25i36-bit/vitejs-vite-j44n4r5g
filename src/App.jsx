import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Upload,
  BookOpen,
  BrainCircuit,
  MessageCircle,
  Settings,
  Sun,
  Moon,
  Sparkles,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Share2,
  Copy,
  Check,
  Download,
  Send,
  ChevronRight,
  Award,
  Target,
  AlertTriangle,
  RefreshCw,
  X,
  Image as ImageIcon,
  ArrowUpRight,
} from 'lucide-react';

// ==========================================
// 難易度プリセット定義
// ==========================================
const DIFFICULTY_LEVELS = [
  {
    id: 'basic',
    label: '基礎・教科書',
    shortLabel: '基礎',
    desc: '基本公式の確認や用語の理解など、まずは土台を固めたい人向け',
    promptRule:
      '教科書の基本例題レベル。公式の単純代入や基本用語の意味を問う、つまずきにくい問題にしてください。',
  },
  {
    id: 'standard',
    label: '標準・定期テスト',
    shortLabel: '標準',
    desc: '学校の定期テストで高得点を狙う標準的な応用レベル',
    promptRule:
      '高校の定期テスト標準レベル。1〜2段階の思考や単位変換、条件の整理が必要な問題にしてください。',
  },
  {
    id: 'applied',
    label: '応用・入試標準',
    shortLabel: '応用',
    desc: '文字式処理や複数法則の組み合わせなど歯ごたえのあるレベル',
    promptRule:
      '大学入試標準〜応用レベル。単純な数値代入ではなく、文字式での導出、条件変化の考察、複数の概念を組み合わせる骨太な問題と紛らわしいダミー選択肢を作成してください。',
  },
  {
    id: 'advanced',
    label: '発展・難関チャレンジ',
    shortLabel: '難関',
    desc: '本質的な理解と深い思考力を試すハイレベル問題',
    promptRule:
      '難関大入試レベル。本質的な理解を問うひねりのある設定、極限やグラフ変化の解釈、定性的な比較など非常に歯ごたえのある難問を作成してください。',
  },
];

// ==========================================
// KaTeX（数式レンダリング）動的ロード
// ==========================================
function useKatex() {
  const [loaded, setLoaded] = useState(
    typeof window !== 'undefined' && Boolean(window.katex)
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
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

    if (!document.getElementById('katex-js')) {
      const script = document.createElement('script');
      script.id = 'katex-js';
      script.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js';
      script.async = true;
      script.onload = () => setLoaded(true);
      document.head.appendChild(script);
    } else {
      const timer = setInterval(() => {
        if (window.katex) {
          setLoaded(true);
          clearInterval(timer);
        }
      }, 200);
      return () => clearInterval(timer);
    }
  }, []);

  return loaded;
}

// ==========================================
// 数式＆太字対応テキストコンポーネント
// ==========================================
function MathText({ text, className = '' }) {
  const katexReady = useKatex();

  if (text === null || text === undefined) return null;
  const raw = String(text);

  // $...$, $$...$$, \(...\), \[...\] で分割
  const tokenRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$[^$\n]+?\$|\\\([\s\S]+?\\\))/g;
  const parts = raw.split(tokenRegex);

  const renderInlineBold = (str, keyPrefix) => {
    const boldParts = str.split(/(\*\*[^*]+?\*\*)/g);
    return boldParts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={`${keyPrefix}-b-${idx}`} className="font-bold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      // $なしでも \frac や \Delta などの裸のLaTeXコマンドが含まれる場合の救済
      if (
        katexReady &&
        window.katex &&
        /\\(?:frac|sqrt|Delta|alpha|beta|gamma|theta|lambda|mu|pi|sigma|omega|times|div|pm|cdot|le|ge|neq|approx|vec|bar|hat|sum|int)\b/.test(
          part
        )
      ) {
        try {
          const html = window.katex.renderToString(part, {
            throwOnError: false,
            displayMode: false,
          });
          return (
            <span
              key={`${keyPrefix}-rawtex-${idx}`}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
        }
      }
      return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
    });
  };

  return (
    <span className={`whitespace-pre-wrap break-words leading-relaxed ${className}`}>
      {parts.map((part, index) => {
        if (!part) return null;

        let isDisplay = false;
        let mathExpr = null;

        if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
          isDisplay = true;
          mathExpr = part.slice(2, -2);
        } else if (part.startsWith('\\[') && part.endsWith('\\]') && part.length > 4) {
          isDisplay = true;
          mathExpr = part.slice(2, -2);
        } else if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          isDisplay = false;
          mathExpr = part.slice(1, -1);
        } else if (part.startsWith('\\(') && part.endsWith('\\)') && part.length > 4) {
          isDisplay = false;
          mathExpr = part.slice(2, -2);
        }

        if (mathExpr !== null) {
          if (katexReady && window.katex) {
            try {
              const html = window.katex.renderToString(mathExpr.trim(), {
                throwOnError: false,
                displayMode: isDisplay,
              });
              return (
                <span
                  key={`math-${index}`}
                  className={isDisplay ? 'block my-2 overflow-x-auto' : 'inline-block mx-0.5'}
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              );
            } catch {
              return <code key={`math-err-${index}`}>{part}</code>;
            }
          }
          return <code key={`math-wait-${index}`}>{mathExpr}</code>;
        }

        return renderInlineBold(part, `seg-${index}`);
      })}
    </span>
  );
}

// ==========================================
// ユーティリティ関数群
// ==========================================
function sanitizeAndValidateApiKey(rawKey) {
  const cleaned = (rawKey || '').replace(/[\s\u3000\u200B-\u200D\uFEFF]/g, '');
  if (!cleaned) {
    return { valid: false, key: '', error: 'Gemini APIキーが入力されていません。右上の設定ボタンから入力してください。' };
  }
  if (/[^\x21-\x7E]/.test(cleaned)) {
    return {
      valid: false,
      key: cleaned,
      error: 'APIキーに全角文字や日本語が含まれています。半角英数字のみのキーを貼り付けてください。',
    };
  }
  return { valid: true, key: cleaned, error: '' };
}

// 画像を自動リサイズ・JPEG圧縮してBase64化
function compressImageFile(file, maxDimension = 1600) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.85;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 3 * 1024 * 1024 && quality > 0.4) {
          quality -= 0.15;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        const base64 = dataUrl.split(',')[1];
        resolve({ previewUrl: dataUrl, base64, mimeType: 'image/jpeg' });
      };
      img.onerror = () => reject(new Error('画像の読み込みに失敗しました。'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('ファイルの読み込みに失敗しました。'));
    reader.readAsDataURL(file);
  });
}

// JSON文字列内のLaTeXバックスラッシュ崩れを単一パスで安全に修復
function sanitizeJsonEscapes(jsonStr) {
  return jsonStr.replace(/\\([\s\S])/g, (match, nextChar) => {
    if (nextChar === '"' || nextChar === '\\' || nextChar === '/') {
      return match;
    }
    if (nextChar === 'n' || nextChar === 'r' || nextChar === 't') {
      return match;
    }
    if (nextChar === 'u') {
      return '\\\\u';
    }
    return '\\\\' + nextChar;
  });
}

function extractAndParseJson(rawText) {
  let cleaned = (rawText || '').trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    const repaired = sanitizeJsonEscapes(cleaned);
    return JSON.parse(repaired);
  }
}

// 共有コード変換（Unicode対応Base64）
function encodeSharePayload(payloadObj) {
  const json = JSON.stringify(payloadObj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return 'BANSHO-' + btoa(bin);
}

function decodeSharePayload(codeStr) {
  const trimmed = (codeStr || '').trim();
  const base64Part = trimmed.startsWith('BANSHO-') ? trimmed.slice(7) : trimmed;
  const bin = atob(base64Part);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json);
}

// ==========================================
// Gemini API 通信（404自動フォールバック対応）
// ==========================================
async function callGeminiGenerateContent({ apiKey, preferredModel, contents, systemInstruction }) {
  const candidateModels = Array.from(
    new Set([
      preferredModel || 'gemini-3.5-flash-lite',
      'gemini-3.5-flash-lite',
      'gemini-3.8-flash',
      'gemini-4-hydrogen',
    ])
  );

  let lastError = null;

  for (const model of candidateModels) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const body = {
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 4096,
      },
    };

    if (systemInstruction) {
      body.systemInstruction = {
        parts: [{ text: systemInstruction }],
      };
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (response.ok) {
      const data = await response.json();
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || '')
          .join('') || '';
      if (!text) {
        throw new Error('AIからの応答が空でした。別の画像や質問でもう一度お試しください。');
      }
      return { text, usedModel: model };
    }

    let errMsg = `HTTP ${response.status}`;
    try {
      const errData = await response.json();
      if (errData?.error?.message) {
        errMsg = errData.error.message;
      }
    } catch {
      // ignore
    }

    if (response.status === 404) {
      lastError = new Error(`モデル ${model} が見つかりませんでした (${errMsg})`);
      continue;
    }

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error(
        `Gemini APIエラー (${response.status}): ${errMsg}\n※APIキーが正しいか、Google AI Studioで有効化されているかご確認ください。`
      );
    }

    throw new Error(`Gemini APIエラー (${response.status}): ${errMsg}`);
  }

  throw lastError || new Error('利用可能なGeminiモデルに接続できませんでした。');
}

// ==========================================
// メインアプリケーション
// ==========================================
export default function App() {
  // テーマ設定（light / dark / system）
  const [themeMode, setThemeMode] = useState(() => {
    return localStorage.getItem('bansho_theme') || 'light';
  });
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    localStorage.setItem('bansho_theme', themeMode);
  }, [themeMode]);

  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemDark);

  // API設定・モデル選択
  const [geminiApiKey, setGeminiApiKey] = useState(() => {
    return localStorage.getItem('bansho_gemini_api_key') || '';
  });
  const [geminiModel, setGeminiModel] = useState(() => {
    return localStorage.getItem('bansho_gemini_model') || 'gemini-3.5-flash-lite';
  });

  useEffect(() => {
    localStorage.setItem('bansho_gemini_api_key', geminiApiKey);
  }, [geminiApiKey]);

  useEffect(() => {
    localStorage.setItem('bansho_gemini_model', geminiModel);
  }, [geminiModel]);

  // ユーザー学習プロファイル（難易度・目標・累計実績）
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('bansho_user_profile');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      difficulty: 'standard',
      goalMemo: '',
      totalSolved: 0,
      totalCorrect: 0,
    };
  });

  useEffect(() => {
    localStorage.setItem('bansho_user_profile', JSON.stringify(userProfile));
  }, [userProfile]);

  // ナビゲーション＆モーダル状態
  const [activeTab, setActiveTab] = useState('capture'); // capture | summary | quiz | chat
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // 画像・解析結果ステート
  const [imageData, setImageData] = useState(null); // { previewUrl, base64, mimeType }
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRegeneratingQuiz, setIsRegeneratingQuiz] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);

  // クイズ＆理解度アンケートステート
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { 0: 1, 1: 0, ... }
  const [surveyAnswers, setSurveyAnswers] = useState({
    clarity: null, // 1..5
    explainable: null, // 1..5
    confidence: null, // 1..5
  });
  const [recordedCurrentQuiz, setRecordedCurrentQuiz] = useState(false);

  // チャットステート
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'model',
      text: 'こんにちは！ノートの写真をアップしてくれたら、要点をわかりやすく整理して一緒に理解できるまで伴走するよ。どこからでも気軽に聞いてね！',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const chatEndRef = useRef(null);

  // 共有・インポート用ステート
  const [copiedType, setCopiedType] = useState(''); // 'text' | 'code'
  const [importCodeInput, setImportCodeInput] = useState('');
  const [importError, setImportError] = useState('');

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, activeTab]);

  const currentDiffObj =
    DIFFICULTY_LEVELS.find((d) => d.id === userProfile.difficulty) || DIFFICULTY_LEVELS[1];

  // ==========================================
  // 画像選択＆解析実行
  // ==========================================
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorBanner('');

    try {
      const compressed = await compressImageFile(file);
      setImageData(compressed);
      await runBoardAnalysis(compressed, userProfile.difficulty);
    } catch (err) {
      setErrorBanner(err.message || '画像の処理中にエラーが発生しました。');
    } finally {
      e.target.value = '';
    }
  };

  const buildAnalysisPrompt = (difficultyId) => {
    const diff =
      DIFFICULTY_LEVELS.find((d) => d.id === difficultyId) || DIFFICULTY_LEVELS[1];
    const goalText = userProfile.goalMemo
      ? `学習者の目標メモ: 「${userProfile.goalMemo}」`
      : '';

    return `あなたは「絶対に生徒を見捨てない、親しみやすく優秀な専属AIチューター」です。
アップロードされた板書ノート（またはプリント・教科書）の画像を読み取り、以下のJSON形式のみを出力してください。Markdownの装飾や前置きは不要です。

【出題難易度の指定】
選択された難易度: 「${diff.label}」
出題ルール: ${diff.promptRule}
${goalText}

【数式表記の厳格ルール】
- 数式・物理量・添字・分数は必ず $...$ で囲んでください（例: $C_v = \\frac{3}{2}R$, $\\Delta U = n C_v \\Delta T$）。
- JSON文字列内のバックスラッシュは必ず二重（\\\\frac, \\\\Delta など）にして有効なJSONにしてください。

【出力JSONスキーマ】
{
  "subject": "科目・単元名（例: 物理基礎・熱力学第一法則）",
  "summaryPoints": [
    "この板書の最重要ポイント1（$数式$対応）",
    "この板書の最重要ポイント2",
    "この板書の最重要ポイント3"
  ],
  "easyExplanation": "ノートを取るのに必死だった生徒でもスッと腑に落ちる、たとえ話を使った優しい噛み砕き解説（250〜400文字程度）",
  "textbookBridge": "板書の書き方と一般的な教科書の説明をつなぐ補足ポイント（記号の意味や式変形の意図など）",
  "quizzes": [
    {
      "question": "問題文1（指定された難易度『${diff.label}』に合わせること。数式は $...$ で囲む）",
      "options": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
      "correctIndex": 0,
      "explanation": "なぜこれが正解になるのか、途中の式変形も含めた丁寧な解説"
    },
    {
      "question": "問題文2",
      "options": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
      "correctIndex": 1,
      "explanation": "丁寧な解説"
    },
    {
      "question": "問題文3",
      "options": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
      "correctIndex": 2,
      "explanation": "丁寧な解説"
    }
  ]
}`;
  };

  const runBoardAnalysis = async (targetImgData, difficultyId) => {
    const keyCheck = sanitizeAndValidateApiKey(geminiApiKey);
    if (!keyCheck.valid) {
      setErrorBanner(keyCheck.error);
      setShowSettingsModal(true);
      return;
    }

    setIsAnalyzing(true);
    setErrorBanner('');

    try {
      const prompt = buildAnalysisPrompt(difficultyId);
      const { text } = await callGeminiGenerateContent({
        apiKey: keyCheck.key,
        preferredModel: geminiModel,
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: targetImgData.mimeType,
                  data: targetImgData.base64,
                },
              },
            ],
          },
        ],
      });

      const parsed = extractAndParseJson(text);
      if (!parsed || !Array.isArray(parsed.quizzes)) {
        throw new Error('解析結果の形式を正しく読み取れませんでした。もう一度お試しください。');
      }

      setAnalysisResult({
        ...parsed,
        difficultyId,
        createdAt: new Date().toLocaleDateString('ja-JP'),
      });
      setSelectedAnswers({});
      setSurveyAnswers({ clarity: null, explainable: null, confidence: null });
      setRecordedCurrentQuiz(false);

      setChatMessages([
        {
          role: 'model',
          text: `「**${parsed.subject || 'アップロードされたノート'}**」の解析が完了したよ！まずは要点と解説をまとめておいたから見てみてね。少しでも「？」と思うところがあれば、どんな初歩的なことでもバンバン聞いて！`,
        },
      ]);

      setActiveTab('summary');
    } catch (err) {
      setErrorBanner(err.message || 'ノートの解析中にエラーが発生しました。');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 難易度変更＆問題だけ再生成
  const handleChangeDifficultyAndRegenerate = async (newDiffId) => {
    setUserProfile((prev) => ({ ...prev, difficulty: newDiffId }));

    if (!analysisResult) return;

    const keyCheck = sanitizeAndValidateApiKey(geminiApiKey);
    if (!keyCheck.valid) {
      setErrorBanner(keyCheck.error);
      setShowSettingsModal(true);
      return;
    }

    setIsRegeneratingQuiz(true);
    setErrorBanner('');

    try {
      const diff =
        DIFFICULTY_LEVELS.find((d) => d.id === newDiffId) || DIFFICULTY_LEVELS[1];

      const regenPrompt = `あなたは専属AIチューターです。以下の学習単元と要点をもとに、新しく「${diff.label}」レベルの4択確認テストを3問作成してください。
出題ルール: ${diff.promptRule}
単元: ${analysisResult.subject}
要点: ${(analysisResult.summaryPoints || []).join(' / ')}
解説: ${analysisResult.easyExplanation}

数式は必ず $...$ で囲み、JSON内のバックスラッシュは二重（\\\\frac 等）にしてください。JSONのみを出力してください。
{
  "quizzes": [
    {
      "question": "問題文",
      "options": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
      "correctIndex": 0,
      "explanation": "解説"
    }
  ]
}`;

      const parts = [{ text: regenPrompt }];
      if (imageData?.base64) {
        parts.push({
          inlineData: { mimeType: imageData.mimeType, data: imageData.base64 },
        });
      }

      const { text } = await callGeminiGenerateContent({
        apiKey: keyCheck.key,
        preferredModel: geminiModel,
        contents: [{ role: 'user', parts }],
      });

      const parsed = extractAndParseJson(text);
      if (parsed && Array.isArray(parsed.quizzes) && parsed.quizzes.length > 0) {
        setAnalysisResult((prev) => ({
          ...prev,
          quizzes: parsed.quizzes,
          difficultyId: newDiffId,
        }));
        setSelectedAnswers({});
        setRecordedCurrentQuiz(false);
      }
    } catch (err) {
      setErrorBanner(err.message || '問題の再生成に失敗しました。');
    } finally {
      setIsRegeneratingQuiz(false);
    }
  };

  // ==========================================
  // クイズ解答＆理解度スコア算出
  // ==========================================
  const quizzes = analysisResult?.quizzes || [];
  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = quizzes.reduce((acc, q, idx) => {
    if (selectedAnswers[idx] !== undefined && selectedAnswers[idx] === q.correctIndex) {
      return acc + 1;
    }
    return acc;
  }, 0);

  const quizAccuracy =
    quizzes.length > 0 && answeredCount > 0
      ? Math.round((correctCount / quizzes.length) * 100)
      : null;

  // 全問解答完了時に累計実績を1回だけ加算
  useEffect(() => {
    if (
      quizzes.length > 0 &&
      answeredCount === quizzes.length &&
      !recordedCurrentQuiz
    ) {
      setRecordedCurrentQuiz(true);
      setUserProfile((prev) => ({
        ...prev,
        totalSolved: (prev.totalSolved || 0) + quizzes.length,
        totalCorrect: (prev.totalCorrect || 0) + correctCount,
      }));
    }
  }, [answeredCount, quizzes.length, correctCount, recordedCurrentQuiz]);

  const surveyValues = [
    surveyAnswers.clarity,
    surveyAnswers.explainable,
    surveyAnswers.confidence,
  ].filter((v) => v !== null);

  const surveyPercent =
    surveyValues.length > 0
      ? Math.round(
          (surveyValues.reduce((a, b) => a + b, 0) / (surveyValues.length * 5)) * 100
        )
      : null;

  // 総合理解度スコア（正答率60% + 自己評価アンケート40% の重み付け）
  const overallUnderstandingScore = (() => {
    if (quizAccuracy === null && surveyPercent === null) return null;
    if (quizAccuracy !== null && surveyPercent !== null) {
      return Math.round(quizAccuracy * 0.6 + surveyPercent * 0.4);
    }
    return quizAccuracy !== null ? quizAccuracy : surveyPercent;
  })();

  const getUnderstandingRank = (score) => {
    if (score === null) return { rank: '-', label: '診断待ち', color: 'text-slate-400' };
    if (score >= 85) return { rank: 'S', label: '完璧マスター！', color: 'text-emerald-500' };
    if (score >= 70) return { rank: 'A', label: 'かなり理解できてる！', color: 'text-indigo-500' };
    if (score >= 50) return { rank: 'B', label: 'あと一歩で定着！', color: 'text-amber-500' };
    return { rank: 'C', label: 'ここから一緒に伸ばそう！', color: 'text-rose-500' };
  };

  // メタ認知タイプ診断（正答率と自己評価のギャップ分析）
  const getMetaCognitionFeedback = () => {
    if (quizAccuracy === null || surveyPercent === null) return null;
    const gap = surveyPercent - quizAccuracy;
    if (gap >= 25) {
      return {
        title: '「わかったつもり」注意報タイプ',
        badge: 'ギャップ分析',
        message:
          '解説を読んで納得感はあるものの、いざ問題になると少し引っかかりやすい状態です！間違えた問題の式変形をチューターと一緒に確認すると一気に伸びます。',
      };
    }
    if (gap <= -25) {
      return {
        title: '謙虚な実力者タイプ',
        badge: '自信を持ってOK',
        message:
          '自分では「まだ不安」と感じていますが、実際にはしっかり正解できています！自分の解法に自信を持って大丈夫です。',
      };
    }
    if (quizAccuracy >= 70) {
      return {
        title: '本質理解バッチリタイプ',
        badge: '理想的な定着',
        message:
          '自分の感覚と実際の正答率がしっかり一致しています。この調子で次のステップの応用問題にも挑戦してみましょう！',
      };
    }
    return {
      title: '伸びしろたっぷりチャレンジャー',
      badge: '基礎固め中',
      message:
        'どこが分からないかを客観的に把握できています。まずは1問ずつチューターに噛み砕いてもらいながら進みましょう！',
    };
  };

  const handleAskTutorWithDiagnosis = () => {
    if (!analysisResult) return;
    const wrongQuestions = quizzes
      .map((q, idx) => ({ q, idx, userAns: selectedAnswers[idx] }))
      .filter((item) => item.userAns !== undefined && item.userAns !== item.q.correctIndex);

    let promptMsg = `「${analysisResult.subject}」の理解度診断（スコア: ${
      overallUnderstandingScore ?? '未計測'
    }点）の結果をもとに相談したいです！`;

    if (wrongQuestions.length > 0) {
      const details = wrongQuestions
        .map(
          (w) =>
            `・第${w.idx + 1}問「${w.q.question}」（自分は「${
              w.q.options[w.userAns]
            }」を選んで不正解）`
        )
        .join('\n');
      promptMsg += `\n特に次の問題を間違えてしまったので、なぜ間違えやすいのかと解法のコツを優しく教えてください：\n${details}`;
    } else {
      promptMsg += `\nテストは全問正解できましたが、さらに理解を深めるためのポイントや応用的な視点を教えてください！`;
    }

    setActiveTab('chat');
    sendChatText(promptMsg);
  };

  // ==========================================
  // チャット送信処理
  // ==========================================
  const sendChatText = async (textToSend) => {
    const trimmed = (textToSend || '').trim();
    if (!trimmed || isSendingChat) return;

    const keyCheck = sanitizeAndValidateApiKey(geminiApiKey);
    if (!keyCheck.valid) {
      setErrorBanner(keyCheck.error);
      setShowSettingsModal(true);
      return;
    }

    const updatedMessages = [...chatMessages, { role: 'user', text: trimmed }];
    setChatMessages(updatedMessages);
    setChatInput('');
    setIsSendingChat(true);
    setErrorBanner('');

    try {
      const systemInstruction = `あなたは「絶対に生徒を見捨てない、親しみやすい専属AIチューター」です。
【指導方針】
1. 生徒が何度同じ質問をしても絶対に否定せず、まずは質問したことを褒めてから、たとえ話や身近な例を使って噛み砕いて教えてください。
2. 一度に長文で圧倒せず、ステップごとにわかりやすく説明し、最後に「ここまで大丈夫そう？」「次は〇〇も見てみる？」と優しく問いかけてください。
3. 数式は必ず $...$ で囲んで記述してください（例: $F = ma$, $\\frac{1}{2}mv^2$）。
4. 現在の学習者の希望難易度は「${currentDiffObj.label}」です。
${
  analysisResult
    ? `【現在学習中のノート情報】\n単元: ${analysisResult.subject}\n要点: ${(
        analysisResult.summaryPoints || []
      ).join(' / ')}\n解説: ${analysisResult.easyExplanation}`
    : ''
}`;

      // Gemini APIのcontentsは必ず 'user' から始める
      const apiContents = [];
      updatedMessages.forEach((m, idx) => {
        if (idx === 0 && m.role === 'model') return;
        const parts = [{ text: m.text }];
        if (apiContents.length === 0 && imageData?.base64) {
          parts.push({
            inlineData: { mimeType: imageData.mimeType, data: imageData.base64 },
          });
        }
        apiContents.push({
          role: m.role === 'user' ? 'user' : 'model',
          parts,
        });
      });

      const { text } = await callGeminiGenerateContent({
        apiKey: keyCheck.key,
        preferredModel: geminiModel,
        contents: apiContents,
        systemInstruction,
      });

      setChatMessages((prev) => [...prev, { role: 'model', text }]);
    } catch (err) {
      setErrorBanner(err.message || 'チャットの送信に失敗しました。');
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    sendChatText(chatInput);
  };

  // ==========================================
  // 問題共有＆インポート機能
  // ==========================================
  const generateShareText = () => {
    if (!analysisResult) return '';
    const diff =
      DIFFICULTY_LEVELS.find((d) => d.id === analysisResult.difficultyId) || currentDiffObj;
    const labels = ['A', 'B', 'C', 'D'];

    let lines = [
      `📚【AI板書チューター 挑戦状】`,
      `単元：${analysisResult.subject}（難易度：${diff.shortLabel}）`,
      ``,
    ];

    (analysisResult.quizzes || []).forEach((q, idx) => {
      lines.push(`Q${idx + 1}. ${q.question}`);
      (q.options || []).forEach((opt, oIdx) => {
        lines.push(`  ${labels[oIdx]}: ${opt}`);
      });
      lines.push('');
    });

    lines.push('--- 答え（スクロールして確認） ---');
    lines.push('↓');
    lines.push('↓');
    (analysisResult.quizzes || []).forEach((q, idx) => {
      lines.push(`Q${idx + 1}の正解：${labels[q.correctIndex]}（${q.options[q.correctIndex]}）`);
    });

    return lines.join('\n');
  };

  const generateShareCode = () => {
    if (!analysisResult) return '';
    return encodeSharePayload({
      v: 1,
      subject: analysisResult.subject,
      difficultyId: analysisResult.difficultyId || userProfile.difficulty,
      summaryPoints: analysisResult.summaryPoints || [],
      easyExplanation: analysisResult.easyExplanation || '',
      textbookBridge: analysisResult.textbookBridge || '',
      quizzes: analysisResult.quizzes || [],
    });
  };

  const handleCopyShare = async (type) => {
    try {
      const content = type === 'text' ? generateShareText() : generateShareCode();
      await navigator.clipboard.writeText(content);
      setCopiedType(type);
      setTimeout(() => setCopiedType(''), 2500);
    } catch {
      setErrorBanner('クリップボードへのコピーに失敗しました。手動で選択してコピーしてください。');
    }
  };

  const handleImportSharedQuiz = () => {
    setImportError('');
    try {
      const decoded = decodeSharePayload(importCodeInput);
      if (!decoded || !Array.isArray(decoded.quizzes) || decoded.quizzes.length === 0) {
        throw new Error('問題データが見つかりませんでした。');
      }
      setAnalysisResult({
        subject: decoded.subject || '共有された問題セット',
        difficultyId: decoded.difficultyId || 'standard',
        summaryPoints: decoded.summaryPoints || ['友達から共有された問題セットです'],
        easyExplanation:
          decoded.easyExplanation ||
          '共有コードから読み込んだ問題です。まずは演習タブで挑戦してみましょう！',
        textbookBridge: decoded.textbookBridge || '',
        quizzes: decoded.quizzes,
        createdAt: new Date().toLocaleDateString('ja-JP'),
      });
      setImageData(null);
      setSelectedAnswers({});
      setSurveyAnswers({ clarity: null, explainable: null, confidence: null });
      setRecordedCurrentQuiz(false);
      setImportCodeInput('');
      setShowImportModal(false);
      setActiveTab('quiz');
    } catch {
      setImportError('共有コードの形式が正しくありません。先頭の「BANSHO-」から最後までコピーされているか確認してください。');
    }
  };

  // ==========================================
  // テーマ別スタイルクラス
  // ==========================================
  const bgMain = isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';
  const bgCard = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-800';
  const bgSubtle = isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-100/80 border-slate-200';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputStyle = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500 focus:border-indigo-400'
    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-indigo-500';

  const keyStatus = sanitizeAndValidateApiKey(geminiApiKey);
  const rankInfo = getUnderstandingRank(overallUnderstandingScore);
  const metaFeedback = getMetaCognitionFeedback();

  // ==========================================
  // 共通設定パネル（PC左サイドバー＆スマホモーダル兼用）
  // ==========================================
  const renderSettingsBody = () => (
    <div className="space-y-5">
      {/* Gemini APIキー */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-indigo-500">
          Gemini API キー
        </label>
        <input
          type="password"
          value={geminiApiKey}
          onChange={(e) => setGeminiApiKey(e.target.value)}
          placeholder="AIzaSy... のAPIキーを貼り付け"
          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition ${inputStyle}`}
        />
        {!keyStatus.valid && geminiApiKey.length > 0 && (
          <p className="mt-1.5 text-xs text-rose-500 font-medium">{keyStatus.error}</p>
        )}
        <p className={`mt-1.5 text-xs ${textMuted}`}>
          ※入力したキーはこの端末のブラウザ内にのみ保存されます。
        </p>
      </div>

      {/* 使用モデル */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-indigo-500">
          Gemini モデル
        </label>
        <select
          value={geminiModel}
          onChange={(e) => setGeminiModel(e.target.value)}
          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition ${inputStyle}`}
        >
          <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite（高速・推奨）</option>
          <option value="gemini-3.8-flash">gemini-3.8-flash（高精度・深い推論）</option>
          <option value="gemini-4-hydrogen">gemini-4-hydrogen（最新世代・バランス型）</option>
        </select>
      </div>

      {/* 希望難易度（ユーザーデータ保存） */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-indigo-500">
          出題の難易度レベル（自動保存）
        </label>
        <div className="grid grid-cols-2 gap-2">
          {DIFFICULTY_LEVELS.map((d) => {
            const active = userProfile.difficulty === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setUserProfile((prev) => ({ ...prev, difficulty: d.id }))}
                className={`p-2.5 rounded-xl border text-left transition ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                    : isDark
                    ? 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                }`}
              >
                <div className="text-xs font-bold">{d.label}</div>
                <div
                  className={`text-[10px] mt-0.5 line-clamp-2 ${
                    active ? 'text-indigo-100' : textMuted
                  }`}
                >
                  {d.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 学習目標メモ */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-indigo-500">
          学習目標・苦手メモ（任意）
        </label>
        <input
          type="text"
          value={userProfile.goalMemo}
          onChange={(e) =>
            setUserProfile((prev) => ({ ...prev, goalMemo: e.target.value }))
          }
          placeholder="例：来週の期末テストで80点以上とる！"
          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition ${inputStyle}`}
        />
      </div>

      {/* 外観テーマ */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-indigo-500">
          外観テーマ
        </label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'light', label: 'ライト（白）' },
            { id: 'dark', label: 'ダーク（黒）' },
            { id: 'system', label: '端末設定' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeMode(t.id)}
              className={`py-2 px-2 rounded-xl border text-xs font-bold transition ${
                themeMode === t.id
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-300'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 累計学習データ */}
      <div className={`p-3 rounded-xl border ${bgSubtle} flex items-center justify-between`}>
        <div>
          <div className="text-xs font-bold">これまでの累計演習実績</div>
          <div className={`text-xs ${textMuted}`}>
            解答数 {userProfile.totalSolved || 0} 問 / 正解 {userProfile.totalCorrect || 0} 問
          </div>
        </div>
        <div className="text-right">
          <span className="text-lg font-extrabold text-indigo-500">
            {userProfile.totalSolved > 0
              ? `${Math.round((userProfile.totalCorrect / userProfile.totalSolved) * 100)}%`
              : '--%'}
          </span>
        </div>
      </div>
    </div>
  );

  // ==========================================
  // 画面レンダリング
  // ==========================================
  return (
    <div className={`min-h-screen flex flex-col ${bgMain} transition-colors duration-200`}>
      {/* ヘッダー */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-base tracking-tight leading-none">
                板書AIチューター
              </h1>
              <span className={`text-[11px] ${textMuted}`}>
                難易度: {currentDiffObj.shortLabel}モード
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* テーマワンタップ切替 */}
            <button
              type="button"
              onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
              aria-label="テーマ切り替え"
              className={`p-2 rounded-xl border transition ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* 設定モーダルボタン */}
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition ${
                !keyStatus.valid
                  ? 'bg-amber-500/15 border-amber-500 text-amber-500 animate-pulse'
                  : isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>{keyStatus.valid ? '設定' : 'APIキー設定'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* エラーバナー */}
      {errorBanner && (
        <div className="max-w-6xl mx-auto w-full px-4 pt-3">
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-rose-500 text-xs flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="whitespace-pre-wrap leading-relaxed">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner('')}
              className="p-1 hover:opacity-70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* メインコンテンツ（PCは2ペイン、スマホはタブ切替） */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 pt-4 pb-24 lg:pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* PC用左サイドバー */}
        <aside className="hidden lg:block lg:col-span-4 space-y-4">
          <div className={`p-5 rounded-2xl border shadow-sm ${bgCard}`}>
            <h2 className="font-bold text-sm mb-4 flex items-center gap-2">
              <Settings className="w-4 h-4 text-indigo-500" />
              <span>Gemini API・学習設定</span>
            </h2>
            {renderSettingsBody()}
          </div>
        </aside>

        {/* メインエリア */}
        <section className="lg:col-span-8 space-y-4">
          {/* PC用上部タブバー */}
          <div
            className={`hidden lg:grid grid-cols-4 gap-2 p-1.5 rounded-2xl border ${bgCard}`}
          >
            {[
              { id: 'capture', label: '1. ノート撮影', icon: Camera },
              { id: 'summary', label: '2. まとめ解説', icon: BookOpen },
              { id: 'quiz', label: '3. 演習・理解度診断', icon: BrainCircuit },
              { id: 'chat', label: '4. 質問チャット', icon: MessageCircle },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : `${textMuted} hover:text-indigo-500`
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* ========================================== */}
          {/* タブ1：ノート撮影・アップロード */}
          {/* ========================================== */}
          {activeTab === 'capture' && (
            <div className="space-y-4">
              {!keyStatus.valid && (
                <div
                  onClick={() => setShowSettingsModal(true)}
                  className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-between cursor-pointer"
                >
                  <div className="text-xs">
                    <p className="font-bold text-amber-500">
                      はじめに Gemini API キーを設定しよう
                    </p>
                    <p className={textMuted}>
                      ここをタップしてAPIキーを貼り付けると解析が使えるようになります。
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-amber-500 shrink-0" />
                </div>
              )}

              <div className={`p-5 sm:p-6 rounded-3xl border shadow-sm ${bgCard}`}>
                <div className="text-center max-w-md mx-auto space-y-2 mb-6">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-500">
                    <Sparkles className="w-3.5 h-3.5" />
                    撮るだけで要点＆類題を自動生成
                  </span>
                  <h2 className="text-xl font-extrabold">板書ノートをスキャン</h2>
                  <p className={`text-xs leading-relaxed ${textMuted}`}>
                    ノートを取るのに必死で内容がわからなくても大丈夫。写真をアップすれば、やさしい解説とあなた専用の確認テストを作ります。
                  </p>
                </div>

                {/* 隠しファイルインプット */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {/* 2つの大きなアクションボタン */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => cameraInputRef.current?.click()}
                    className="py-4 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2.5 transition active:scale-[0.99] disabled:opacity-50"
                  >
                    <Camera className="w-5 h-5" />
                    <span>カメラでノートを撮る</span>
                  </button>

                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => galleryInputRef.current?.click()}
                    className={`py-4 px-5 rounded-2xl border font-bold text-sm flex items-center justify-center gap-2.5 transition active:scale-[0.99] disabled:opacity-50 ${
                      isDark
                        ? 'bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700'
                        : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <Upload className="w-5 h-5 text-indigo-500" />
                    <span>写真アルバムから選ぶ</span>
                  </button>
                </div>

                {/* 解析中ローディング表示 */}
                {isAnalyzing && (
                  <div className={`p-6 rounded-2xl border text-center space-y-3 ${bgSubtle}`}>
                    <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
                    <div className="font-bold text-sm">
                      AIチューターが板書を読み取っています...
                    </div>
                    <p className={`text-xs ${textMuted}`}>
                      手書き文字・数式・図のつながりを解析し、「{currentDiffObj.label}」レベルの問題を作成中です
                    </p>
                  </div>
                )}

                {/* 希望難易度のクイック選択 */}
                <div className={`p-4 rounded-2xl border ${bgSubtle} space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-indigo-500" />
                      <span>作成する問題の難易度</span>
                    </span>
                    <span className="text-[11px] text-indigo-500 font-bold">
                      {currentDiffObj.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {DIFFICULTY_LEVELS.map((d) => {
                      const active = userProfile.difficulty === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() =>
                            setUserProfile((prev) => ({ ...prev, difficulty: d.id }))
                          }
                          className={`py-2 px-1 rounded-xl text-xs font-bold transition ${
                            active
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : isDark
                              ? 'bg-slate-900 text-slate-400 hover:text-slate-200'
                              : 'bg-white text-slate-600 hover:text-indigo-600'
                          }`}
                        >
                          {d.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 友達の共有コードから挑戦する入り口 */}
                <div className="mt-4 pt-4 border-t border-slate-200/50 dark:border-slate-800 flex items-center justify-between">
                  <span className={`text-xs ${textMuted}`}>
                    友達から問題コードをもらった？
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowImportModal(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-500 hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>共有問題に挑戦する</span>
                  </button>
                </div>
              </div>

              {/* アップロード済みプレビュー */}
              {imageData?.previewUrl && (
                <div className={`p-4 rounded-2xl border ${bgCard} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-indigo-500" />
                      <span>読み込み済みのノート画像</span>
                    </span>
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => runBoardAnalysis(imageData, userProfile.difficulty)}
                      className="text-xs font-bold text-indigo-500 hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>再解析する</span>
                    </button>
                  </div>
                  <img
                    src={imageData.previewUrl}
                    alt="アップロードされたノート"
                    className="w-full max-h-64 object-contain rounded-xl bg-black/5"
                  />
                </div>
              )}
            </div>
          )}

          {/* ========================================== */}
          {/* タブ2：まとめ・解説 */}
          {/* ========================================== */}
          {activeTab === 'summary' && (
            <div className="space-y-4">
              {!analysisResult ? (
                <div className={`p-8 rounded-3xl border text-center space-y-3 ${bgCard}`}>
                  <BookOpen className="w-10 h-10 text-indigo-500 mx-auto opacity-80" />
                  <h3 className="font-bold text-base">まだ解析されたノートがありません</h3>
                  <p className={`text-xs ${textMuted}`}>
                    「ノート撮影」タブから板書の写真をアップロードすると、ここに要点とわかりやすい解説が表示されます。
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('capture')}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                  >
                    ノート撮影へ戻る
                  </button>
                </div>
              ) : (
                <>
                  {/* 単元タイトルヘッダー */}
                  <div className={`p-5 rounded-3xl border shadow-sm ${bgCard}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-500">
                        {analysisResult.createdAt} 学習ノート
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowShareModal(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 text-xs font-bold hover:bg-emerald-500/20 transition"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>問題を友達に共有</span>
                      </button>
                    </div>
                    <h2 className="text-xl font-extrabold">{analysisResult.subject}</h2>
                  </div>

                  {/* 最重要ポイント3選 */}
                  <div className={`p-5 rounded-3xl border shadow-sm space-y-3 ${bgCard}`}>
                    <h3 className="font-extrabold text-sm flex items-center gap-2 text-indigo-500">
                      <Sparkles className="w-4 h-4" />
                      <span>この授業の最重要ポイント</span>
                    </h3>
                    <div className="space-y-2.5">
                      {(analysisResult.summaryPoints || []).map((pt, idx) => (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-2xl border flex items-start gap-3 ${bgSubtle}`}
                        >
                          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div className="text-sm">
                            <MathText text={pt} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* やさしい噛み砕き解説 */}
                  <div className={`p-5 rounded-3xl border shadow-sm space-y-2.5 ${bgCard}`}>
                    <h3 className="font-extrabold text-sm flex items-center gap-2 text-emerald-500">
                      <BookOpen className="w-4 h-4" />
                      <span>スッと腑に落ちる噛み砕き解説</span>
                    </h3>
                    <div className="text-sm leading-relaxed">
                      <MathText text={analysisResult.easyExplanation} />
                    </div>
                  </div>

                  {/* 教科書との橋渡し */}
                  {analysisResult.textbookBridge && (
                    <div className={`p-5 rounded-3xl border shadow-sm space-y-2 ${bgCard}`}>
                      <h3 className="font-extrabold text-sm flex items-center gap-2 text-amber-500">
                        <HelpCircle className="w-4 h-4" />
                        <span>教科書・公式とのつながり補足</span>
                      </h3>
                      <div className="text-sm leading-relaxed">
                        <MathText text={analysisResult.textbookBridge} />
                      </div>
                    </div>
                  )}

                  {/* 次アクションボタン */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('quiz')}
                      className="py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <BrainCircuit className="w-4 h-4" />
                      <span>理解度テスト（3問）に挑戦する</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('chat')}
                      className={`py-3.5 px-4 rounded-2xl border font-bold text-sm flex items-center justify-center gap-2 transition ${
                        isDark
                          ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                          : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4 text-indigo-500" />
                      <span>わからない所をチューターに質問</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ========================================== */}
          {/* タブ3：演習・理解度診断＆問題共有 */}
          {/* ========================================== */}
          {activeTab === 'quiz' && (
            <div className="space-y-4">
              {!analysisResult ? (
                <div className={`p-8 rounded-3xl border text-center space-y-3 ${bgCard}`}>
                  <BrainCircuit className="w-10 h-10 text-indigo-500 mx-auto opacity-80" />
                  <h3 className="font-bold text-base">確認テストがまだありません</h3>
                  <p className={`text-xs ${textMuted}`}>
                    ノートを撮影するか、友達の共有コードを読み込むとここに問題が表示されます。
                  </p>
                  <div className="flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('capture')}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                    >
                      ノート撮影へ
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowImportModal(true)}
                      className={`px-4 py-2.5 rounded-xl border text-xs font-bold ${bgSubtle}`}
                    >
                      共有コード入力
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* 難易度切替＆共有バー */}
                  <div className={`p-4 rounded-3xl border shadow-sm space-y-3 ${bgCard}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className={`text-[11px] font-bold ${textMuted}`}>
                          出題レベルを変更して作り直す
                        </span>
                        <h2 className="font-extrabold text-base">{analysisResult.subject}</h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowShareModal(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-sm hover:bg-indigo-500 transition"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>この問題を共有</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {DIFFICULTY_LEVELS.map((d) => {
                        const active =
                          (analysisResult.difficultyId || userProfile.difficulty) === d.id;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            disabled={isRegeneratingQuiz}
                            onClick={() => handleChangeDifficultyAndRegenerate(d.id)}
                            className={`py-2 px-1 rounded-xl text-xs font-bold border transition ${
                              active
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : isDark
                                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:border-indigo-500'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            {d.shortLabel}
                          </button>
                        );
                      })}
                    </div>

                    {isRegeneratingQuiz && (
                      <div className="text-xs text-indigo-500 font-bold flex items-center gap-2 pt-1">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>選択した難易度で問題を作り直しています...</span>
                      </div>
                    )}
                  </div>

                  {/* 高正答率時のレベルアップ提案バナー */}
                  {quizAccuracy !== null &&
                    quizAccuracy >= 80 &&
                    answeredCount === quizzes.length &&
                    userProfile.difficulty !== 'advanced' && (
                      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/15 to-teal-500/15 border border-emerald-500/40 flex items-center justify-between gap-3">
                        <div className="text-xs">
                          <p className="font-extrabold text-emerald-500 flex items-center gap-1">
                            <Award className="w-4 h-4" />
                            <span>正答率 {quizAccuracy}% 達成！もう余裕かも？</span>
                          </p>
                          <p className={`mt-0.5 ${textMuted}`}>
                            1つ上の難易度レベルに引き上げて実力を試してみませんか？
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isRegeneratingQuiz}
                          onClick={() => {
                            const idx = DIFFICULTY_LEVELS.findIndex(
                              (d) => d.id === userProfile.difficulty
                            );
                            const nextDiff =
                              DIFFICULTY_LEVELS[
                                Math.min(idx + 1, DIFFICULTY_LEVELS.length - 1)
                              ];
                            handleChangeDifficultyAndRegenerate(nextDiff.id);
                          }}
                          className="shrink-0 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 shadow-sm"
                        >
                          <span>レベルUP</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                  {/* 4択確認テスト（3問） */}
                  <div className="space-y-4">
                    {quizzes.map((quiz, qIdx) => {
                      const userChoice = selectedAnswers[qIdx];
                      const isAnswered = userChoice !== undefined;
                      const isCorrect = userChoice === quiz.correctIndex;
                      const optionLabels = ['A', 'B', 'C', 'D'];

                      return (
                        <div
                          key={qIdx}
                          className={`p-5 rounded-3xl border shadow-sm space-y-3.5 ${bgCard}`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-500 text-xs font-extrabold">
                              第 {qIdx + 1} 問
                            </span>
                            {isAnswered && (
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-extrabold ${
                                  isCorrect ? 'text-emerald-500' : 'text-rose-500'
                                }`}
                              >
                                {isCorrect ? (
                                  <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>正解！</span>
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="w-4 h-4" />
                                    <span>惜しい！</span>
                                  </>
                                )}
                              </span>
                            )}
                          </div>

                          <div className="font-bold text-sm leading-relaxed">
                            <MathText text={quiz.question} />
                          </div>

                          <div className="space-y-2">
                            {(quiz.options || []).map((opt, oIdx) => {
                              let btnClass = isDark
                                ? 'bg-slate-800/80 border-slate-700 hover:border-indigo-500 text-slate-200'
                                : 'bg-slate-50 border-slate-200 hover:border-indigo-400 text-slate-800';

                              if (isAnswered) {
                                if (oIdx === quiz.correctIndex) {
                                  btnClass =
                                    'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold';
                                } else if (oIdx === userChoice) {
                                  btnClass =
                                    'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-400';
                                } else {
                                  btnClass = isDark
                                    ? 'bg-slate-900 border-slate-800 text-slate-500 opacity-60'
                                    : 'bg-slate-50 border-slate-200 text-slate-400 opacity-60';
                                }
                              }

                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  onClick={() =>
                                    setSelectedAnswers((prev) => ({
                                      ...prev,
                                      [qIdx]: oIdx,
                                    }))
                                  }
                                  className={`w-full p-3.5 rounded-2xl border text-left text-sm flex items-center gap-3 transition ${btnClass}`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-extrabold shrink-0 ${
                                      isAnswered && oIdx === quiz.correctIndex
                                        ? 'bg-emerald-500 border-emerald-500 text-white'
                                        : isAnswered && oIdx === userChoice
                                        ? 'bg-rose-500 border-rose-500 text-white'
                                        : isDark
                                        ? 'border-slate-600 text-slate-300'
                                        : 'border-slate-300 text-slate-600'
                                    }`}
                                  >
                                    {optionLabels[oIdx] || oIdx + 1}
                                  </span>
                                  <div className="flex-1">
                                    <MathText text={opt} />
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* 解答後の解説 */}
                          {isAnswered && (
                            <div className={`p-3.5 rounded-2xl border text-xs space-y-1 ${bgSubtle}`}>
                              <div className="font-extrabold text-indigo-500">
                                解説（正解：{optionLabels[quiz.correctIndex]}）
                              </div>
                              <div className="leading-relaxed">
                                <MathText text={quiz.explanation} />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* 3項目の理解度アンケート＆総合スコア診断 */}
                  <div className={`p-5 rounded-3xl border shadow-sm space-y-5 ${bgCard}`}>
                    <div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-violet-500/10 text-violet-500">
                        正答率 × 自己評価アンケート
                      </span>
                      <h3 className="font-extrabold text-base mt-1.5">
                        理解度セルフチェック＆スコア診断
                      </h3>
                      <p className={`text-xs ${textMuted}`}>
                        直感で3つタップすると、正答率と合わせた「本当の理解度数値」を算出します。
                      </p>
                    </div>

                    {/* 3つの質問 */}
                    <div className="space-y-4">
                      {[
                        {
                          key: 'clarity',
                          label: '1. 解説を読んで「なるほど！」と腑に落ちた？',
                          low: 'モヤモヤ',
                          high: 'スッキリ！',
                        },
                        {
                          key: 'explainable',
                          label: '2. 同じクラスの友達にこの内容を説明できそう？',
                          low: 'まだ無理',
                          high: '説明できる！',
                        },
                        {
                          key: 'confidence',
                          label: '3. テストで数字や条件が変わっても解けそう？',
                          low: '不安あり',
                          high: '自信あり！',
                        },
                      ].map((item) => (
                        <div key={item.key} className="space-y-1.5">
                          <div className="text-xs font-bold">{item.label}</div>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[10px] w-12 ${textMuted}`}>{item.low}</span>
                            <div className="flex-1 grid grid-cols-5 gap-1.5">
                              {[1, 2, 3, 4, 5].map((val) => {
                                const selected = surveyAnswers[item.key] === val;
                                return (
                                  <button
                                    key={val}
                                    type="button"
                                    onClick={() =>
                                      setSurveyAnswers((prev) => ({
                                        ...prev,
                                        [item.key]: val,
                                      }))
                                    }
                                    className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                                      selected
                                        ? 'bg-violet-600 border-violet-600 text-white shadow-sm'
                                        : isDark
                                        ? 'bg-slate-800 border-slate-700 text-slate-300'
                                        : 'bg-slate-50 border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {val}
                                  </button>
                                );
                              })}
                            </div>
                            <span className={`text-[10px] w-14 text-right ${textMuted}`}>
                              {item.high}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 総合理解度スコア結果パネル */}
                    <div className={`p-4 rounded-2xl border ${bgSubtle} space-y-3`}>
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className={`text-xs font-bold ${textMuted}`}>
                            総合理解度スコア
                          </div>
                          <div className="flex items-baseline gap-2 mt-0.5">
                            <span className="text-3xl font-black text-indigo-500">
                              {overallUnderstandingScore !== null
                                ? overallUnderstandingScore
                                : '--'}
                            </span>
                            <span className="text-xs font-bold">/ 100点</span>
                            <span className={`text-sm font-extrabold ${rankInfo.color}`}>
                              （ランク {rankInfo.rank}）
                            </span>
                          </div>
                          <div className={`text-xs font-bold mt-0.5 ${rankInfo.color}`}>
                            {rankInfo.label}
                          </div>
                        </div>

                        <div className="text-right text-xs space-y-1">
                          <div>
                            <span className={textMuted}>テスト正答率：</span>
                            <span className="font-extrabold">
                              {quizAccuracy !== null ? `${quizAccuracy}%` : '未解答'}
                            </span>
                          </div>
                          <div>
                            <span className={textMuted}>実感スコア：</span>
                            <span className="font-extrabold">
                              {surveyPercent !== null ? `${surveyPercent}%` : '未回答'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* プログレスバー */}
                      <div className="w-full h-2.5 rounded-full bg-slate-300/40 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                          style={{ width: `${overallUnderstandingScore || 0}%` }}
                        />
                      </div>

                      {/* 学習タイプ診断 */}
                      {metaFeedback && (
                        <div
                          className={`p-3 rounded-xl border ${
                            isDark
                              ? 'bg-slate-900/90 border-slate-700'
                              : 'bg-white border-slate-200'
                          } space-y-1`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/15 text-indigo-500">
                              {metaFeedback.badge}
                            </span>
                            <span className="text-xs font-extrabold">
                              {metaFeedback.title}
                            </span>
                          </div>
                          <p className={`text-xs leading-relaxed ${textMuted}`}>
                            {metaFeedback.message}
                          </p>
                        </div>
                      )}

                      {/* 診断結果をそのままAIチューターに相談 */}
                      <button
                        type="button"
                        onClick={handleAskTutorWithDiagnosis}
                        className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>この診断結果をもとに弱点をチューターと克服する</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ========================================== */}
          {/* タブ4：「見捨てない」質問チャット */}
          {/* ========================================== */}
          {activeTab === 'chat' && (
            <div
              className={`rounded-3xl border shadow-sm flex flex-col h-[calc(100vh-11.5rem)] lg:h-[640px] overflow-hidden ${bgCard}`}
            >
              {/* チャットヘッダー */}
              <div
                className={`px-4 py-3 border-b flex items-center justify-between ${
                  isDark ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-extrabold text-xs">
                    専属AIチューター（何度聞いてもOK！）
                  </span>
                </div>
                {analysisResult && (
                  <span className={`text-[11px] truncate max-w-[140px] ${textMuted}`}>
                    {analysisResult.subject}
                  </span>
                )}
              </div>

              {/* メッセージ一覧 */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                {chatMessages.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={idx}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm ${
                          isUser
                            ? 'bg-indigo-600 text-white rounded-br-sm'
                            : isDark
                            ? 'bg-slate-800 text-slate-100 rounded-bl-sm'
                            : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                        }`}
                      >
                        <MathText text={msg.text} />
                      </div>
                    </div>
                  );
                })}
                {isSendingChat && (
                  <div className="flex justify-start">
                    <div
                      className={`px-4 py-3 rounded-2xl text-xs flex items-center gap-2 ${
                        isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-500" />
                      <span>わかりやすい説明を考え中...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* スマホ向けワンタップ質問チップ */}
              <div
                className={`px-3 py-2 border-t flex gap-1.5 overflow-x-auto no-scrollbar ${
                  isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50/70'
                }`}
              >
                {[
                  'もっと簡単にたとえて教えて！',
                  'この公式の覚え方は？',
                  'テストで狙われやすいポイントは？',
                  '途中の式変形を詳しく見せて！',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={isSendingChat}
                    onClick={() => sendChatText(chip)}
                    className={`shrink-0 px-3 py-1.5 rounded-full border text-[11px] font-bold transition ${
                      isDark
                        ? 'bg-slate-800 border-slate-700 text-slate-300 hover:border-indigo-500'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* 入力フォーム */}
              <form
                onSubmit={handleSendMessage}
                className={`p-3 border-t flex items-center gap-2 ${
                  isDark ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="わからない部分を気軽に質問..."
                  className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isSendingChat}
                  className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 transition"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </section>
      </main>

      {/* ========================================== */}
      {/* スマホ用下部固定ナビゲーションバー */}
      {/* ========================================== */}
      <nav
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-md ${
          isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200'
        }`}
      >
        <div className="grid grid-cols-4 h-16">
          {[
            { id: 'capture', label: 'ノート撮影', icon: Camera },
            { id: 'summary', label: 'まとめ解説', icon: BookOpen },
            { id: 'quiz', label: '理解度診断', icon: BrainCircuit },
            { id: 'chat', label: '質問チャット', icon: MessageCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 transition ${
                  active ? 'text-indigo-500 font-extrabold' : textMuted
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'scale-110' : ''} transition-transform`} />
                <span className="text-[10px]">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ========================================== */}
      {/* 設定モーダル（スマホ＆モバイル表示用） */}
      {/* ========================================== */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className={`w-full max-w-md rounded-t-3xl sm:rounded-3xl border p-5 max-h-[90vh] overflow-y-auto shadow-2xl ${bgCard}`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-500" />
                <span>Gemini API・学習設定</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSettingsBody()}
            <button
              type="button"
              onClick={() => setShowSettingsModal(false)}
              className="mt-5 w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm"
            >
              完了
            </button>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 問題共有モーダル */}
      {/* ========================================== */}
      {showShareModal && analysisResult && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className={`w-full max-w-md rounded-t-3xl sm:rounded-3xl border p-5 max-h-[90vh] overflow-y-auto shadow-2xl space-y-4 ${bgCard}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Share2 className="w-5 h-5 text-indigo-500" />
                <span>AI作成問題を友達に共有</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className={`text-xs leading-relaxed ${textMuted}`}>
              作成した問題（{analysisResult.subject}）をLINEやSNSで送って出し合えます。
            </p>

            {/* 方法1：クイズテキストコピー */}
            <div className={`p-3.5 rounded-2xl border space-y-2 ${bgSubtle}`}>
              <div className="text-xs font-extrabold">
                ① LINE・チャット用クイズテキスト（ネタバレ防止付き）
              </div>
              <p className={`text-[11px] ${textMuted}`}>
                アプリを持っていない友達にもそのままLINE等に貼って出題できます。
              </p>
              <button
                type="button"
                onClick={() => handleCopyShare('text')}
                className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {copiedType === 'text' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>クイズテキストをコピーしました！</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>クイズ文章をコピー</span>
                  </>
                )}
              </button>
            </div>

            {/* 方法2：アプリ内インポート用共有コード */}
            <div className={`p-3.5 rounded-2xl border space-y-2 ${bgSubtle}`}>
              <div className="text-xs font-extrabold">
                ② アプリ専用「共有問題コード」（スコア勝負用）
              </div>
              <p className={`text-[11px] ${textMuted}`}>
                相手がこのアプリの「共有問題に挑戦する」に貼り付けると、同じ4択テストと理解度診断が遊べます。
              </p>
              <button
                type="button"
                onClick={() => handleCopyShare('code')}
                className={`w-full py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                  isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-300 text-slate-800'
                }`}
              >
                {copiedType === 'code' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>共有コードをコピーしました！</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-indigo-500" />
                    <span>共有コードをコピー（BANSHO-...）</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 共有問題インポートモーダル */}
      {/* ========================================== */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className={`w-full max-w-md rounded-t-3xl sm:rounded-3xl border p-5 shadow-2xl space-y-4 ${bgCard}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Download className="w-5 h-5 text-indigo-500" />
                <span>共有された問題に挑戦</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowImportModal(false);
                  setImportError('');
                }}
                className="p-1.5 rounded-xl hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className={`text-xs ${textMuted}`}>
              友達から送られてきた「BANSHO-」から始まる共有コードを貼り付けてください。
            </p>

            <textarea
              rows={4}
              value={importCodeInput}
              onChange={(e) => setImportCodeInput(e.target.value)}
              placeholder="BANSHO-eyJ2Ijox..."
              className={`w-full p-3 rounded-xl border text-xs outline-none ${inputStyle}`}
            />

            {importError && (
              <p className="text-xs text-rose-500 font-medium">{importError}</p>
            )}

            <button
              type="button"
              onClick={handleImportSharedQuiz}
              disabled={!importCodeInput.trim()}
              className="w-full py-3 rounded-xl bg-indigo-600 text-white text-xs font-bold disabled:opacity-40"
            >
              問題を読み込んでスタート！
            </button>
          </div>
        </div>
      )}
    </div>
  );
}