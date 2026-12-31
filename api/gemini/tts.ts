import { synthesizeSpeechWithGemini, type SynthesizeSpeechRequest } from '../../server/geminiService.ts';

interface VercelRequestLike {
  method?: string;
  body?: unknown;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({
      status: 405,
      code: 'METHOD_NOT_ALLOWED',
      fallbackToBrowserTts: true,
      error: 'Phương thức không được hỗ trợ.'
    });
    return;
  }

  let body: SynthesizeSpeechRequest = { text: '' };
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body) as SynthesizeSpeechRequest;
    } catch {
      res.status(400).json({
        status: 400,
        code: 'INVALID_JSON',
        fallbackToBrowserTts: true,
        error: 'Dữ liệu gửi lên không đúng định dạng.'
      });
      return;
    }
  } else if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    body = req.body as SynthesizeSpeechRequest;
  } else {
    res.status(400).json({
      status: 400,
      code: 'INVALID_BODY',
      fallbackToBrowserTts: true,
      error: 'Nội dung đọc không hợp lệ.'
    });
    return;
  }

  const result = await synthesizeSpeechWithGemini(body);

  if (!result.ok) {
    res.status(result.error.status).json(result.error);
    return;
  }

  res.status(200).json(result.data);
}
