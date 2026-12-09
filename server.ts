import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const app = express();
const uploadsDir = path.resolve(process.cwd(), 'uploads');
const privateDataDir = path.resolve(process.cwd(), 'data');
const contactInboxPath = path.resolve(privateDataDir, 'contact_inbox.json');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(privateDataDir)) {
  fs.mkdirSync(privateDataDir, { recursive: true });
}

const DEFAULT_ADMIN_EMAIL =
  process.env.ADMIN_CONTACT_EMAIL?.trim() || 'jkkaushik86@gmail.com';
const DEFAULT_ADMIN_MOBILE =
  process.env.ADMIN_CONTACT_MOBILE?.trim() || '8818002211';

let FIREBASE_WEB_API_KEY = '';
try {
  const cfgRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    'utf8'
  );
  const cfg = JSON.parse(cfgRaw) as { apiKey?: string };
  FIREBASE_WEB_API_KEY = typeof cfg.apiKey === 'string' ? cfg.apiKey : '';
} catch {
  FIREBASE_WEB_API_KEY = '';
}

interface StoredContactEntry {
  id: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  senderRole: 'student' | 'teacher' | 'parent' | 'visitor';
  grade: number;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  adminReply: string;
  createdAt: string;
  updatedAt: string;
}

function readContactInbox(): StoredContactEntry[] {
  try {
    if (!fs.existsSync(contactInboxPath)) return [];
    const parsed = JSON.parse(fs.readFileSync(contactInboxPath, 'utf8'));
    return Array.isArray(parsed) ? (parsed as StoredContactEntry[]) : [];
  } catch {
    return [];
  }
}

function writeContactInbox(entries: StoredContactEntry[]): void {
  fs.writeFileSync(
    contactInboxPath,
    JSON.stringify(entries.slice(0, 200), null, 2),
    'utf8'
  );
}

async function verifyAdminBearerToken(
  authHeader: string | undefined
): Promise<{ uid: string; email: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ') || !FIREBASE_WEB_API_KEY) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        FIREBASE_WEB_API_KEY
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: { localId?: string; email?: string; emailVerified?: boolean }[];
    };
    const u = data.users?.[0];
    if (
      u &&
      u.emailVerified === true &&
      typeof u.email === 'string' &&
      u.email.toLowerCase() === DEFAULT_ADMIN_EMAIL.toLowerCase()
    ) {
      return { uid: u.localId || '', email: u.email };
    }
    return null;
  } catch {
    return null;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.py',
  '.html',
  '.css',
  '.js',
  '.sql',
  '.csv',
  '.png',
  '.jpg',
  '.jpeg',
  '.zip',
]);

const MAX_FILE_BYTES = 3 * 1024 * 1024; // 3 MB

app.use(express.json({ limit: '5mb' }));

function isSafeHttpsWebhook(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

app.post('/api/contact', async (req, res) => {
  try {
    const requestedWith = req.header('X-Requested-With');
    if (requestedWith !== 'SwastikSchool') {
      res.status(403).json({ error: 'Missing required application header.' });
      return;
    }

    const body = req.body as {
      id?: unknown;
      senderUid?: unknown;
      senderName?: unknown;
      senderEmail?: unknown;
      senderPhone?: unknown;
      senderRole?: unknown;
      grade?: unknown;
      subject?: unknown;
      message?: unknown;
      adminEmail?: unknown;
      adminMobile?: unknown;
    };

    const senderName =
      typeof body.senderName === 'string' ? body.senderName.trim().slice(0, 100) : '';
    const senderEmail =
      typeof body.senderEmail === 'string' ? body.senderEmail.trim().slice(0, 200) : '';
    const senderPhone =
      typeof body.senderPhone === 'string'
        ? body.senderPhone.replace(/[^\d+\-\s()]/g, '').trim().slice(0, 30)
        : '';
    const subject =
      typeof body.subject === 'string' ? body.subject.trim().slice(0, 120) : '';
    const message =
      typeof body.message === 'string' ? body.message.trim().slice(0, 3000) : '';
    const rawRole = typeof body.senderRole === 'string' ? body.senderRole : 'visitor';
    const senderRole = ['student', 'teacher', 'parent', 'visitor'].includes(rawRole)
      ? (rawRole as 'student' | 'teacher' | 'parent' | 'visitor')
      : 'visitor';
    const rawGrade = Number(body.grade);
    const grade =
      Number.isInteger(rawGrade) && rawGrade >= 0 && rawGrade <= 12 ? rawGrade : 0;

    if (senderName.length < 2 || senderPhone.length < 7 || subject.length < 2 || message.length < 5) {
      res.status(400).json({
        error: 'Please enter your name, mobile number, subject, and message.',
      });
      return;
    }

    const targetEmail =
      typeof body.adminEmail === 'string' && body.adminEmail.includes('@')
        ? DEFAULT_ADMIN_EMAIL
        : DEFAULT_ADMIN_EMAIL;
    const targetMobile = DEFAULT_ADMIN_MOBILE;

    const nowIso = new Date().toISOString();
    const id =
      typeof body.id === 'string' && /^[a-zA-Z0-9_-]{4,80}$/.test(body.id)
        ? body.id
        : `msg_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;

    const entry: StoredContactEntry = {
      id,
      senderUid:
        typeof body.senderUid === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(body.senderUid)
          ? body.senderUid
          : 'visitor',
      senderName,
      senderEmail,
      senderPhone,
      senderRole,
      grade,
      subject,
      message,
      status: 'new',
      adminReply: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const currentInbox = readContactInbox();
    writeContactInbox([entry, ...currentInbox.filter((e) => e.id !== entry.id)]);

    let emailSent = false;
    let smsSent = false;
    let webhookSent = false;

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail = process.env.CONTACT_FROM_EMAIL?.trim();
    if (resendKey && fromEmail) {
      try {
        const emailText = [
          `Swastik School of Education — New Contact Inquiry`,
          `From: ${senderName} (${senderRole}${grade > 0 ? ` · Class ${grade}` : ''})`,
          `Mobile: ${senderPhone}`,
          `Email: ${senderEmail || 'Not provided'}`,
          `Subject: ${subject}`,
          ``,
          message,
        ].join('\n');

        const emailResp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [targetEmail],
            subject: `[Swastik School] ${subject} — ${senderName}`,
            text: emailText,
          }),
        });
        emailSent = emailResp.ok;
      } catch {
        emailSent = false;
      }
    }

    const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const twilioFrom = process.env.TWILIO_FROM_NUMBER?.trim();
    if (twilioSid && twilioToken && twilioFrom) {
      try {
        const cleanDigits = targetMobile.replace(/\D/g, '');
        const toE164 =
          cleanDigits.length === 10 ? `+91${cleanDigits}` : `+${cleanDigits}`;
        const smsText = `Swastik School Contact: ${senderName} (${senderPhone}) - ${subject}: ${message.slice(0, 140)}`;
        const authBasic = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
        const params = new URLSearchParams({
          To: toE164,
          From: twilioFrom,
          Body: smsText,
        });
        const twilioResp = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
            twilioSid
          )}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${authBasic}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          }
        );
        smsSent = twilioResp.ok;
      } catch {
        smsSent = false;
      }
    }

    const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
    if (webhookUrl && isSafeHttpsWebhook(webhookUrl)) {
      try {
        const hookResp = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetEmail,
            targetMobile,
            inquiry: entry,
          }),
        });
        webhookSent = hookResp.ok;
      } catch {
        webhookSent = false;
      }
    }

    res.json({
      ok: true,
      id: entry.id,
      adminEmail: targetEmail,
      adminMobile: targetMobile,
      deliveredVia: {
        adminInbox: true,
        emailSent,
        smsSent,
        webhookSent,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to submit your contact message.' });
  }
});

app.get('/api/admin/contact-messages', async (req, res) => {
  const admin = await verifyAdminBearerToken(req.header('Authorization'));
  if (!admin) {
    res.status(403).json({ error: 'Verified school admin sign-in required.' });
    return;
  }
  res.json({ messages: readContactInbox() });
});

app.patch('/api/admin/contact-messages/:id', async (req, res) => {
  const requestedWith = req.header('X-Requested-With');
  if (requestedWith !== 'SwastikSchool') {
    res.status(403).json({ error: 'Missing required application header.' });
    return;
  }
  const admin = await verifyAdminBearerToken(req.header('Authorization'));
  if (!admin) {
    res.status(403).json({ error: 'Verified school admin sign-in required.' });
    return;
  }
  const msgId = req.params.id;
  const body = req.body as { status?: unknown; adminReply?: unknown };
  const nextStatus =
    typeof body.status === 'string' && ['new', 'read', 'replied'].includes(body.status)
      ? (body.status as 'new' | 'read' | 'replied')
      : undefined;
  const nextReply =
    typeof body.adminReply === 'string'
      ? body.adminReply.trim().slice(0, 2000)
      : undefined;

  const inbox = readContactInbox();
  const updated = inbox.map((item) =>
    item.id === msgId
      ? {
          ...item,
          status: nextStatus ?? item.status,
          adminReply: nextReply ?? item.adminReply,
          updatedAt: new Date().toISOString(),
        }
      : item
  );
  writeContactInbox(updated);
  res.json({ ok: true });
});

app.delete('/api/admin/contact-messages/:id', async (req, res) => {
  const requestedWith = req.header('X-Requested-With');
  if (requestedWith !== 'SwastikSchool') {
    res.status(403).json({ error: 'Missing required application header.' });
    return;
  }
  const admin = await verifyAdminBearerToken(req.header('Authorization'));
  if (!admin) {
    res.status(403).json({ error: 'Verified school admin sign-in required.' });
    return;
  }
  const msgId = req.params.id;
  const inbox = readContactInbox().filter((item) => item.id !== msgId);
  writeContactInbox(inbox);
  res.json({ ok: true });
});

app.post('/api/ai-help', async (req, res) => {
  try {
    const requestedWith = req.header('X-Requested-With');
    if (requestedWith !== 'SwastikSchool') {
      res.status(403).json({ error: 'Missing required application header.' });
      return;
    }

    const body = req.body as {
      question?: unknown;
      grade?: unknown;
      subject?: unknown;
      languageName?: unknown;
      mode?: unknown;
      chapterContext?: unknown;
      history?: unknown;
    };

    const question =
      typeof body.question === 'string' ? body.question.trim() : '';
    if (question.length < 2 || question.length > 2000) {
      res.status(400).json({
        error: 'Please enter a study question between 2 and 2000 characters.',
      });
      return;
    }

    const gradeNum = Number(body.grade);
    const grade =
      Number.isInteger(gradeNum) && gradeNum >= 1 && gradeNum <= 12
        ? gradeNum
        : 8;

    const subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 60)
        : 'All Subjects';

    const languageName =
      typeof body.languageName === 'string' && body.languageName.trim()
        ? body.languageName.trim().slice(0, 60)
        : 'English';

    const mode =
      typeof body.mode === 'string' &&
      ['explain', 'solve', 'practice', 'summarize'].includes(body.mode)
        ? body.mode
        : 'explain';

    const chapterContext =
      typeof body.chapterContext === 'string'
        ? body.chapterContext.trim().slice(0, 1500)
        : '';

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const formattedHistory = rawHistory
      .filter(
        (m): m is { role: string; text: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof (m as { text?: unknown }).text === 'string'
      )
      .map(
        (m) =>
          `${m.role === 'assistant' ? 'Tutor' : 'Student'}: ${m.text
            .trim()
            .slice(0, 800)}`
      )
      .join('\n');

    const modeDirectives: Record<string, string> = {
      explain:
        'Explain the concept clearly with a friendly Class-appropriate analogy, key bullet points, and one small worked example.',
      solve:
        'Provide a complete step-by-step solution showing every intermediate calculation, formula/rule, and a clearly marked Final Answer.',
      practice:
        'Create 3 grade-appropriate practice questions on this topic followed by a brief Answer Key & Explanations section.',
      summarize:
        'Give a crisp revision summary with key definitions, important formulas/rules, and 3 quick exam tips.',
    };

    const systemInstruction = [
      `You are the official multilingual AI Study Tutor for "Swastik School of Education", helping school students from Class 1 to Class 12 across all subjects.`,
      `Active Student Context: Class ${grade} | Subject: ${subject} | Requested Language: ${languageName}.`,
      `CRITICAL LANGUAGE RULE: Write your entire explanation and response fluently in ${languageName}. Keep standard mathematical symbols, chemical formulas, code snippets, or English/Hindi textbook terms intact where helpful for exams, while explaining everything naturally in ${languageName}.`,
      `Mode Instruction (${mode}): ${modeDirectives[mode]}`,
      `Keep formatting clean and easy to read for school students using short numbered steps and clear headings (no unnecessary filler).`,
    ].join('\n');

    const promptParts: string[] = [];
    if (chapterContext) {
      promptParts.push(`Textbook / Question Context:\n${chapterContext}`);
    }
    if (formattedHistory) {
      promptParts.push(`Recent Conversation:\n${formattedHistory}`);
    }
    promptParts.push(`Student Request:\n${question}`);

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptParts.join('\n\n'),
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const answer = (response.text ?? '').trim();
    if (!answer) {
      res.status(502).json({
        error: 'The AI tutor returned an empty response. Please try rephrasing your question.',
      });
      return;
    }

    res.json({ answer });
  } catch (error) {
    console.error('AI Help error:', error);
    const message =
      error instanceof Error ? error.message : 'Unable to reach AI Study Help.';
    const lower = message.toLowerCase();
    if (
      lower.includes('api_key') ||
      lower.includes('permission_denied') ||
      lower.includes('403') ||
      lower.includes('401')
    ) {
      res.status(403).json({
        error:
          'AI Study Help API key is missing or invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      res.status(429).json({
        error:
          'AI Study Help quota limit reached right now. Please try again in a moment or check billing in Settings > Secrets.',
      });
      return;
    }
    res.status(500).json({ error: message });
  }
});

const SUPPORTED_BOOK_LANGUAGES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  bn: 'Bengali (বাংলা)',
  mr: 'Marathi (मराठी)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  gu: 'Gujarati (ગુજરાતી)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
};

app.post('/api/translate-book', async (req, res) => {
  try {
    const requestedWith = req.header('X-Requested-With');
    if (requestedWith !== 'SwastikSchool') {
      res.status(403).json({ error: 'Missing required application header.' });
      return;
    }

    const body = req.body as {
      languageCode?: unknown;
      boardLabel?: unknown;
      grade?: unknown;
      subject?: unknown;
      bookTitle?: unknown;
      subtitle?: unknown;
      chapter?: unknown;
    };

    const langCode =
      typeof body.languageCode === 'string'
        ? body.languageCode.trim().toLowerCase()
        : '';
    if (!langCode || !(langCode in SUPPORTED_BOOK_LANGUAGES)) {
      res.status(400).json({ error: 'Unsupported target language code.' });
      return;
    }

    const languageName = SUPPORTED_BOOK_LANGUAGES[langCode];
    const boardLabel =
      typeof body.boardLabel === 'string' && body.boardLabel.trim()
        ? body.boardLabel.trim().slice(0, 100)
        : 'NCERT / CBSE';
    const rawGrade = Number(body.grade);
    const grade =
      Number.isInteger(rawGrade) && rawGrade >= 1 && rawGrade <= 12
        ? rawGrade
        : 8;
    const subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 80)
        : 'Mathematics';
    const bookTitle =
      typeof body.bookTitle === 'string' ? body.bookTitle.trim().slice(0, 220) : '';
    const subtitle =
      typeof body.subtitle === 'string' ? body.subtitle.trim().slice(0, 300) : '';

    const rawCh = body.chapter as
      | {
          title?: unknown;
          summary?: unknown;
          keyConcepts?: unknown;
          formulasOrRules?: unknown;
          exercises?: unknown;
        }
      | undefined;

    if (
      !rawCh ||
      typeof rawCh !== 'object' ||
      typeof rawCh.title !== 'string' ||
      typeof rawCh.summary !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid chapter payload for translation.' });
      return;
    }

    const sanitizeStrList = (arr: unknown, maxItems: number, maxLen: number) =>
      Array.isArray(arr)
        ? arr
            .filter((item): item is string => typeof item === 'string')
            .slice(0, maxItems)
            .map((s) => s.trim().slice(0, maxLen))
        : [];

    const exercisesInput = Array.isArray(rawCh.exercises)
      ? rawCh.exercises
          .slice(0, 10)
          .filter(
            (
              ex
            ): ex is {
              id: string;
              questionNumber: string;
              question: string;
              hint: string;
              stepByStepAnswer: string[];
              finalAnswer: string;
            } =>
              Boolean(ex) &&
              typeof ex === 'object' &&
              typeof (ex as { id?: unknown }).id === 'string' &&
              typeof (ex as { question?: unknown }).question === 'string'
          )
          .map((ex) => ({
            id: ex.id.slice(0, 80),
            questionNumber:
              typeof ex.questionNumber === 'string'
                ? ex.questionNumber.slice(0, 40)
                : 'Ex',
            question: ex.question.slice(0, 1000),
            hint: typeof ex.hint === 'string' ? ex.hint.slice(0, 600) : '',
            stepByStepAnswer: sanitizeStrList(ex.stepByStepAnswer, 12, 800),
            finalAnswer:
              typeof ex.finalAnswer === 'string' ? ex.finalAnswer.slice(0, 500) : '',
          }))
      : [];

    const payloadToTranslate = {
      bookTitle,
      subtitle,
      title: rawCh.title.trim().slice(0, 220),
      summary: rawCh.summary.trim().slice(0, 2000),
      keyConcepts: sanitizeStrList(rawCh.keyConcepts, 10, 400),
      formulasOrRules: sanitizeStrList(rawCh.formulasOrRules, 10, 400),
      exercises: exercisesInput,
    };

    if (langCode === 'en') {
      res.json({ translation: payloadToTranslate });
      return;
    }

    const ai = getGeminiClient();
    const systemInstruction = [
      `You are an expert All-India K-12 textbook translator for "Swastik School of Education" (Class ${grade}, Subject: ${subject}, Board Alignment: ${boardLabel}).`,
      `Translate the provided JSON textbook chapter into clear, student-friendly ${languageName} using its native script.`,
      `RULES:`,
      `1. Preserve EVERY numeric value, equation, unit, chemical formula, English/Python/SQL/HTML code syntax, and exact exercise "id" & "questionNumber" verbatim.`,
      `2. Translate all titles, summaries, keyConcepts, explanatory notes in formulasOrRules, questions, hints, stepByStepAnswer lines, and finalAnswer explanations naturally into ${languageName}.`,
      `3. Keep the exact same number of items in keyConcepts, formulasOrRules, exercises, and stepByStepAnswer.`,
      `4. Return ONLY valid JSON matching the schema.`,
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Translate this textbook chapter JSON into ${languageName}:\n${JSON.stringify(
        payloadToTranslate
      )}`,
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bookTitle: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            keyConcepts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            formulasOrRules: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            exercises: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  questionNumber: { type: Type.STRING },
                  question: { type: Type.STRING },
                  hint: { type: Type.STRING },
                  stepByStepAnswer: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  finalAnswer: { type: Type.STRING },
                },
                required: [
                  'id',
                  'questionNumber',
                  'question',
                  'hint',
                  'stepByStepAnswer',
                  'finalAnswer',
                ],
              },
            },
          },
          required: [
            'bookTitle',
            'subtitle',
            'title',
            'summary',
            'keyConcepts',
            'formulasOrRules',
            'exercises',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Translation service returned empty output.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ translation: parsed });
  } catch (error) {
    console.error('Book translation error:', error);
    const message =
      error instanceof Error ? error.message : 'Unable to translate book chapter.';
    const lower = message.toLowerCase();
    if (
      lower.includes('api_key') ||
      lower.includes('permission_denied') ||
      lower.includes('403') ||
      lower.includes('401')
    ) {
      res.status(403).json({
        error:
          'Translation API key is missing or invalid. Check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      res.status(429).json({
        error: 'Translation quota limit reached right now. Please try again shortly.',
      });
      return;
    }
    if (error instanceof SyntaxError) {
      res.status(502).json({ error: 'Received malformed translation JSON.' });
      return;
    }
    res.status(500).json({ error: message });
  }
});

app.post('/api/homework-upload', (req, res) => {
  try {
    const requestedWith = req.header('X-Requested-With');
    if (requestedWith !== 'SwastikSchool') {
      res.status(403).json({ error: 'Missing required application header.' });
      return;
    }

    const { fileName, base64Data } = req.body as {
      fileName?: unknown;
      base64Data?: unknown;
    };

    if (typeof fileName !== 'string' || typeof base64Data !== 'string') {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }

    const cleanOriginalName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const ext = path.extname(cleanOriginalName).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      res.status(400).json({
        error: 'Unsupported file type. Allowed: PDF, DOC, DOCX, TXT, PY, HTML, CSS, JS, SQL, CSV, PNG, JPG, ZIP.',
      });
      return;
    }

    const strippedBase64 = base64Data.includes(',')
      ? base64Data.split(',')[1] ?? ''
      : base64Data;
    const buffer = Buffer.from(strippedBase64, 'base64');

    if (buffer.length === 0 || buffer.length > MAX_FILE_BYTES) {
      res.status(400).json({
        error: 'File must be between 1 byte and 3 MB.',
      });
      return;
    }

    const storedName = `${crypto.randomUUID()}${ext}`;
    const resolvedTarget = path.resolve(uploadsDir, storedName);
    if (!resolvedTarget.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid file destination.' });
      return;
    }

    fs.writeFileSync(resolvedTarget, buffer);

    res.json({
      fileUrl: `/uploads/${storedName}`,
      originalName: cleanOriginalName,
      sizeBytes: buffer.length,
    });
  } catch {
    res.status(500).json({ error: 'Failed to store uploaded homework file.' });
  }
});

app.get('/uploads/:file', (req, res) => {
  const safeParam = path.basename(req.params.file || '');
  const resolvedFile = path.resolve(uploadsDir, safeParam);
  if (
    !resolvedFile.startsWith(uploadsDir + path.sep) ||
    !fs.existsSync(resolvedFile)
  ) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `attachment; filename="${safeParam}"`);
  res.sendFile(resolvedFile);
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Swastik School of Education running on port ${PORT}`);
  });
}

void startServer();

