import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export interface ServiceContextDoc {
  name: string;
  note?: string;
  isRequired?: boolean;
  isOriginal?: boolean;
  sampleFormName?: string;
}

export interface ServiceContextStep {
  stepNumber: number;
  title: string;
  description: string;
  counterNote?: string;
}

export interface ServiceContextItem {
  id: string;
  code: string;
  name: string;
  category: string;
  level: string;
  counterId: string;
  summary: string;
  processingDuration: string;
  fee: string;
  requiredDocuments: ServiceContextDoc[];
  steps: ServiceContextStep[];
  legalBasis?: string[];
  faq?: Array<{ question: string; answer: string }>;
  nationalPortalUrl?: string;
}

export interface CounterContextItem {
  id: string;
  code: string;
  name: string;
  officerName: string;
  primaryField: string;
  positionNumber: number;
}

export interface WardContextItem {
  id: string;
  name: string;
  address: string;
  hotline: string;
  workingHours: string;
  supportOfficer?: string;
  dialectProfile?: string;
}

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AskCitizenRequest {
  question: string;
  history?: ChatHistoryTurn[];
  ward?: WardContextItem;
  counters?: CounterContextItem[];
  services?: ServiceContextItem[];
}

export interface AskCitizenStructuredAnswer {
  answer: string;
  spokenSummary: string;
  matchedServiceId: string;
  counterInfo: string;
  requiredFormsAndDocs: string[];
  stepByStepGuide: string[];
  feeAndDuration: string;
  legalRegulations: string[];
  followUpSuggestions: string[];
}

export interface AskCitizenError {
  status: number;
  code: string;
  error: string;
}

export type AskCitizenResult =
  | { ok: true; data: AskCitizenStructuredAnswer }
  | { ok: false; error: AskCitizenError };

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function buildCatalogContext(body: AskCitizenRequest): string {
  const ward = body.ward;
  const counters = Array.isArray(body.counters) ? body.counters.slice(0, 20) : [];
  const services = Array.isArray(body.services) ? body.services.slice(0, 40) : [];

  const counterMap = new Map<string, CounterContextItem>();
  counters.forEach((c) => {
    if (c && typeof c.id === 'string') {
      counterMap.set(c.id, c);
    }
  });

  const wardBlock = ward
    ? `ĐƠN VỊ TIẾP NHẬN: UBND ${sanitizeString(ward.name, 120)}
Địa chỉ: ${sanitizeString(ward.address, 250)}
Hotline hỗ trợ: ${sanitizeString(ward.hotline, 60)}
Giờ làm việc: ${sanitizeString(ward.workingHours, 160)}
Cán bộ hỗ trợ đầu vào: ${sanitizeString(ward.supportOfficer || '', 120)}`
    : 'ĐƠN VỊ TIẾP NHẬN: Bộ phận Một cửa UBND Phường Sơn Trà, TP. Đà Nẵng.';

  const countersBlock = counters
    .map(
      (c) =>
        `- ${sanitizeString(c.code, 40)} (Bàn ${Number(c.positionNumber) || 1}): ${sanitizeString(c.name, 150)} | Lĩnh vực: ${sanitizeString(c.primaryField, 120)} | Cán bộ: ${sanitizeString(c.officerName, 120)}`
    )
    .join('\n');

  const servicesBlock = services
    .map((s) => {
      const counter = counterMap.get(s.counterId);
      const docs = Array.isArray(s.requiredDocuments)
        ? s.requiredDocuments
            .slice(0, 10)
            .map((d) => {
              const formInfo = d.sampleFormName ? ` [Biểu mẫu: ${sanitizeString(d.sampleFormName, 120)}]` : '';
              const reqInfo = d.isRequired ? 'Bắt buộc' : 'Nếu có';
              const origInfo = d.isOriginal ? 'Bản chính/xuất trình' : 'Bản sao';
              return `  * ${sanitizeString(d.name, 180)} (${reqInfo}, ${origInfo}${formInfo})${d.note ? ` - ${sanitizeString(d.note, 220)}` : ''}`;
            })
            .join('\n')
        : '';
      const steps = Array.isArray(s.steps)
        ? s.steps
            .slice(0, 8)
            .map(
              (st) =>
                `  * Bước ${Number(st.stepNumber) || 1}: ${sanitizeString(st.title, 150)} - ${sanitizeString(st.description, 260)}${st.counterNote ? ` (${sanitizeString(st.counterNote, 100)})` : ''}`
            )
            .join('\n')
        : '';
      const legal = Array.isArray(s.legalBasis)
        ? s.legalBasis.slice(0, 8).map((l) => sanitizeString(l, 160)).join('; ')
        : '';
      const faq = Array.isArray(s.faq)
        ? s.faq
            .slice(0, 5)
            .map((f) => `  * Hỏi: ${sanitizeString(f.question, 200)} -> Đáp: ${sanitizeString(f.answer, 320)}`)
            .join('\n')
        : '';

      return `ID: ${sanitizeString(s.id, 60)} | Mã TTHC: ${sanitizeString(s.code, 40)} | Tên: ${sanitizeString(s.name, 200)}
Nơi nộp: ${counter ? `${sanitizeString(counter.code, 40)} - Bàn ${counter.positionNumber} (${sanitizeString(counter.officerName, 100)})` : sanitizeString(s.counterId, 60)}
Mức độ DVC: ${sanitizeString(s.level, 40)} | Thời hạn: ${sanitizeString(s.processingDuration, 140)} | Lệ phí: ${sanitizeString(s.fee, 160)}
Tóm tắt: ${sanitizeString(s.summary, 350)}
Giấy tờ & Mẫu biểu:
${docs || '  * Mang theo CCCD gắn chip để đối chiếu.'}
Các bước thực hiện:
${steps || '  * Liên hệ Quầy Hướng dẫn để lấy số thứ tự và nộp tại ô chuyên môn.'}
Căn cứ pháp lý: ${legal || 'Theo quy định pháp luật hiện hành'}
${faq ? `Câu hỏi thường gặp:\n${faq}` : ''}
Link Cổng DVC Quốc gia: ${sanitizeString(s.nationalPortalUrl || '', 300)}`;
    })
    .join('\n\n---\n\n');

  return `${wardBlock}\n\nDANH SÁCH CÁC Ô TIẾP NHẬN & CÁN BỘ:\n${countersBlock}\n\nCƠ SỞ DỮ LIỆU THỦ TỤC HÀNH CHÍNH TẠI ĐƠN VỊ:\n${servicesBlock}`;
}

export async function askCitizenAssistant(body: AskCitizenRequest): Promise<AskCitizenResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      error: {
        status: 503,
        code: 'MISSING_API_KEY',
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thêm GEMINI_API_KEY trong phần Settings > Secrets (hoặc biến môi trường máy chủ).'
      }
    };
  }

  const question = sanitizeString(body?.question, 1000);
  if (!question) {
    return {
      ok: false,
      error: {
        status: 400,
        code: 'INVALID_QUESTION',
        error: 'Vui lòng nhập hoặc nói câu hỏi cần tra cứu.'
      }
    };
  }

  const catalogText = buildCatalogContext(body);
  const historyLines = Array.isArray(body.history)
    ? body.history
        .slice(-6)
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
        .map((m) => `${m.role === 'user' ? 'Công dân hỏi' : 'Trợ lý đã trả lời'}: ${sanitizeString(m.text, 700)}`)
        .join('\n')
    : '';

  const dialect = (body.ward?.dialectProfile || 'danang').toLowerCase();
  const dialectGuidance =
    dialect === 'hue'
      ? `3. ĐỊA PHƯƠNG HÓA GIỌNG HUẾ: Hiểu chính xác ngôn ngữ địa phương Huế của công dân (ví dụ: Ôn/Mệ = ông/bà, chộ mô/ở mô = ở đâu, răng rứa = sao thế, mần răng = làm sao, nỏ = không, chi = gì, chứng thơ = chứng thực, khai sanh = khai sinh, tiền hưu = lương hưu, tiền trợ cấp ôn mệ = trợ cấp người cao tuổi). Xưng "con", thưa người dân là "Ôn Mệ" thật lễ phép, nhẹ nhàng, ấm áp tình cảm xứ Huế nhưng giữ nguyên độ chính xác của tên cơ quan và quy định pháp luật.`
      : dialect === 'quangnam'
        ? `3. ĐỊA PHƯƠNG HÓA GIỌNG QUẢNG NAM: Hiểu chính xác tiếng địa phương Quảng Nam của công dân (ví dụ: ở mô/chỗ mô = ở đâu, mần răng = làm sao, bữa ni = hôm nay, chừ = bây giờ, đặng = được, hổng/hông = không, chi = gì, khai sanh = khai sinh, chứng thơ = chứng thực, tiền già = trợ cấp người cao tuổi, tiền hưu = lương hưu, quán mì Quảng = hộ kinh doanh). Xưng "cháu", gọi người dân là "Bác", giọng văn mộc mạc, gần gũi, dễ hiểu kiểu Quảng Nam (như "dạ chào Bác", "nghen Bác"), giữ nguyên độ chính xác của tên cơ quan và quy định pháp luật.`
        : `3. Xưng hô lễ phép, ấm áp: luôn xưng "cháu", gọi người dân là "Bác". Hiểu được các từ ngữ địa phương miền Trung nếu công dân sử dụng (ở mô, làm răng, khai sanh, chứng thơ...). Câu văn ngắn gọn, rõ ràng, dễ hiểu.`;

  const systemInstruction = `Bạn là Trợ lý AI Hướng dẫn Thủ tục Hành chính Công thân thiện dành riêng cho người cao tuổi và người dân ít tiếp xúc công nghệ tại Bộ phận Một cửa UBND Phường.

NGUYÊN TẮC BẮT BUỘC:
1. Vai trò chuyên biệt: Hệ thống chỉ gọi tới bạn khi người dân hỏi thêm các thông tin MỞ RỘNG hoặc các thủ tục, quy định NGOÀI danh mục thủ tục chuẩn đã có sẵn trong cơ sở dữ liệu phường (hoặc tình huống ngoại lệ đặc biệt).
2. ${dialectGuidance}
3. Nếu câu hỏi liên quan gián tiếp đến các thủ tục sẵn có tại phường, đối chiếu chính xác với CƠ SỞ DỮ LIỆU DỊCH VỤ CÔNG bên dưới (đúng ô số, số bàn, tên cán bộ, số hotline, thời hạn, mức phí) VÀ quy định pháp luật hiện hành của Nhà nước Việt Nam (Luật Hộ tịch 2014, Luật Đất đai 2024, Luật Căn cước 2023, Luật BHXH 2024, Nghị định 23/2015/NĐ-CP, Đề án 06/VNeID...).
4. Nếu thủ tục nằm ngoài danh mục của phường hoặc thuộc thẩm quyền cơ quan khác (ví dụ: cấp/đổi Căn cước công dân do Công an thực hiện; đăng ký biến động đất đai/cấp sổ đỏ lần đầu tại Văn phòng Đăng ký Đất đai; cấp đổi hộ chiếu trên Cổng DVC Bộ Công an; đổi giấy phép lái xe; bảo hiểm thất nghiệp...): trả lời trung thực, rõ ràng đúng quy định Nhà nước và chỉ đúng cơ quan tiếp nhận tại đúng tỉnh/thành phố của phường, tuyệt đối KHÔNG bịa số ô hoặc lệ phí sai.
5. Định dạng văn bản thuần (PLAIN TEXT) trong "answer" và "spokenSummary": KHÔNG dùng ký tự Markdown như **, *, #, dấu gạch đầu dòng -, hay URL dài, để hệ thống đọc to bằng giọng nói tiếng Việt nghe tự nhiên và rõ ràng cho người lớn tuổi. Ghi rõ khoảng số bằng chữ "từ ... đến ..." trong câu nói (ví dụ "từ 15 đến 30 phút").
6. Nếu câu hỏi có liên quan trực tiếp để nối tiếp về một thủ tục trong cơ sở dữ liệu phường (ví dụ cần chứng thực hoặc xác nhận hôn nhân kèm theo), điền "matchedServiceId" bằng ID tương ứng; nếu hoàn toàn ngoài danh mục phường, để chuỗi rỗng "".`;

  const userPrompt = `${catalogText}

${historyLines ? `LỊCH SỬ HỘI THOẠI GẦN ĐÂY:\n${historyLines}\n\n` : ''}CÂU HỎI HIỆN TẠI CỦA BÁC: "${question}"

Hãy phân tích câu hỏi dựa trên cơ sở dữ liệu dịch vụ công của phường và quy định Nhà nước để trả về JSON đúng cấu trúc.`;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userPrompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: {
              type: Type.STRING,
              description: 'Câu trả lời đầy đủ, thân thiện bằng văn bản thuần (không Markdown), xưng cháu gọi Bác.'
            },
            spokenSummary: {
              type: Type.STRING,
              description: 'Đoạn tóm tắt ngắn 2-4 câu tự nhiên để đọc to cho người cao tuổi nghe ngay.'
            },
            matchedServiceId: {
              type: Type.STRING,
              description: 'ID thủ tục khớp nhất trong cơ sở dữ liệu (ví dụ srv-khai-sinh), hoặc chuỗi rỗng nếu không có.'
            },
            counterInfo: {
              type: Type.STRING,
              description: 'Nơi tiếp nhận và tên cán bộ phụ trách (hoặc cơ quan có thẩm quyền nếu ngoài phường).'
            },
            requiredFormsAndDocs: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Danh sách giấy tờ cần chuẩn bị và tên form mẫu quy định.'
            },
            stepByStepGuide: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Cách thức thực hiện từng bước thật ngắn gọn, dễ làm theo.'
            },
            feeAndDuration: {
              type: Type.STRING,
              description: 'Mức lệ phí và thời hạn giải quyết theo quy định.'
            },
            legalRegulations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Các văn bản quy định của Nhà nước làm căn cứ.'
            },
            followUpSuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 câu hỏi gợi ý ngắn gọn tiếp theo để Bác bấm hỏi tiếp.'
            }
          },
          required: [
            'answer',
            'spokenSummary',
            'matchedServiceId',
            'counterInfo',
            'requiredFormsAndDocs',
            'stepByStepGuide',
            'feeAndDuration',
            'legalRegulations',
            'followUpSuggestions'
          ]
        }
      }
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return {
        ok: false,
        error: {
          status: 502,
          code: 'EMPTY_RESPONSE',
          error: 'Trợ lý Gemini chưa trả về nội dung. Bác vui lòng thử gửi lại câu hỏi nhé.'
        }
      };
    }

    const parsed = JSON.parse(rawText) as AskCitizenStructuredAnswer;
    return {
      ok: true,
      data: {
        answer: sanitizeString(parsed.answer, 4000),
        spokenSummary: sanitizeString(parsed.spokenSummary || parsed.answer, 1200),
        matchedServiceId: sanitizeString(parsed.matchedServiceId || '', 80),
        counterInfo: sanitizeString(parsed.counterInfo || '', 300),
        requiredFormsAndDocs: Array.isArray(parsed.requiredFormsAndDocs)
          ? parsed.requiredFormsAndDocs.map((x) => sanitizeString(x, 300)).filter(Boolean)
          : [],
        stepByStepGuide: Array.isArray(parsed.stepByStepGuide)
          ? parsed.stepByStepGuide.map((x) => sanitizeString(x, 350)).filter(Boolean)
          : [],
        feeAndDuration: sanitizeString(parsed.feeAndDuration || '', 300),
        legalRegulations: Array.isArray(parsed.legalRegulations)
          ? parsed.legalRegulations.map((x) => sanitizeString(x, 220)).filter(Boolean)
          : [],
        followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
          ? parsed.followUpSuggestions.slice(0, 4).map((x) => sanitizeString(x, 120)).filter(Boolean)
          : []
      }
    };
  } catch (err: unknown) {
    const errObj = err as { status?: number; message?: string };
    const status = typeof errObj?.status === 'number' ? errObj.status : 500;
    const message = errObj?.message || 'Lỗi kết nối đến dịch vụ Gemini.';

    if (status === 400 || status === 401 || status === 403 || /API_KEY|PERMISSION_DENIED/i.test(message)) {
      return {
        ok: false,
        error: {
          status: status === 401 || status === 403 ? status : 400,
          code: 'API_KEY_INVALID',
          error: 'Khóa GEMINI_API_KEY chưa hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra lại cấu hình trong Settings > Secrets.'
        }
      };
    }

    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(message)) {
      return {
        ok: false,
        error: {
          status: 429,
          code: 'RATE_LIMITED',
          error: 'Hệ thống đang có nhiều lượt hỏi cùng lúc. Bác vui lòng chờ vài giây rồi thử lại ạ.'
        }
      };
    }

    return {
      ok: false,
      error: {
        status: 502,
        code: 'UPSTREAM_ERROR',
        error: 'Không thể kết nối tới trợ lý Gemini lúc này. Bác có thể thử lại hoặc dùng tra cứu danh mục tại chỗ.'
      }
    };
  }
}

export interface ResidentialGroupContextItem {
  id: string;
  name: string;
  leaderName: string;
  areaDescription: string;
}

export interface TranscribeReportRequest {
  audioBase64?: string;
  audioMimeType?: string;
  photoBase64?: string;
  photoMimeType?: string;
  transcriptHint?: string;
  locationLabel?: string;
  ward?: WardContextItem;
  residentialGroups?: ResidentialGroupContextItem[];
}

export interface TranscribeReportStructuredResult {
  transcript: string;
  title: string;
  category: 'dien' | 'duong' | 'rac' | 'an_ninh' | 'khac';
  urgency: 'khan_cap' | 'uu_tien' | 'binh_thuong';
  routeTarget: 'tdp_xu_ly' | 'chuyen_phuong';
  routingReason: string;
  suggestedAction: string;
  detectedLocationHint: string;
  spokenSummary: string;
}

export type TranscribeReportResult =
  | { ok: true; data: TranscribeReportStructuredResult }
  | { ok: false; error: AskCitizenError };

export async function transcribeAndClassifyCivicReport(
  body: TranscribeReportRequest
): Promise<TranscribeReportResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      error: {
        status: 503,
        code: 'MISSING_API_KEY',
        error:
          'Chưa cấu hình GEMINI_API_KEY trên máy chủ để chép lời ghi âm bằng AI. Bác có thể bấm nút Phân loại nhanh tại chỗ ở bên dưới để gửi phản ánh ngay.'
      }
    };
  }

  const audioBase64 = typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : '';
  const rawMimeType = sanitizeString(body?.audioMimeType || 'audio/webm', 80).split(';')[0] || 'audio/webm';
  const photoBase64 = typeof body?.photoBase64 === 'string' ? body.photoBase64.trim() : '';
  const photoMimeType = sanitizeString(body?.photoMimeType || 'image/jpeg', 60).split(';')[0] || 'image/jpeg';
  const transcriptHint = sanitizeString(body?.transcriptHint || '', 2000);
  const locationLabel = sanitizeString(body?.locationLabel || '', 300);

  if (!audioBase64 && !transcriptHint && !photoBase64) {
    return {
      ok: false,
      error: {
        status: 400,
        code: 'EMPTY_REPORT',
        error: 'Vui lòng ghi âm giọng nói, chụp ảnh hoặc nhập nội dung phản ánh trước khi gửi.'
      }
    };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    let transcribedText = transcriptHint;

    const reportModel = process.env.GEMINI_REPORT_MODEL?.trim() || 'gemini-3.6-flash';
    // MediaRecorder can include MIME parameters such as ;codecs=opus.
    // Bước 1: Chuyển âm thanh ghi âm thành văn bản
    if (audioBase64) {
      const cleanBase64 = audioBase64.replace(/^data:[^,]+;base64,/i, '');
      const transcriptionPrompt = `Hãy chép lại chính xác lời nói tiếng Việt của người dân trong đoạn ghi âm phản ánh sự cố khu dân cư này. Giữ nguyên nghĩa, hiểu chính xác giọng miền Trung (Đà Nẵng, Quảng Nam, Huế như kiệt, hẻm, chộ mô, mần răng, ống cống, đèn đường). Chỉ trả về nguyên văn đoạn văn bản tiếng Việt rõ ràng.`;

      const transcribeRes = await ai.models.generateContent({
        model: reportModel,
        contents: [
          {
            role: 'user',
            parts: [
              { text: transcriptionPrompt },
              {
                inlineData: {
                  mimeType: rawMimeType,
                  data: cleanBase64
                }
              }
            ]
          }
        ]
      });

      const fromAudio = (transcribeRes.text ?? '').trim();
      if (fromAudio) {
        transcribedText = fromAudio;
      }
    }

    if (!transcribedText && photoBase64) {
      transcribedText = 'Công dân gửi kèm ảnh chụp hiện trường sự cố tại khu dân cư (chưa có lời mô tả bằng chữ).';
    }

    if (!transcribedText) {
      return {
        ok: false,
        error: {
          status: 422,
          code: 'EMPTY_TRANSCRIPT',
          error: 'Chưa nghe rõ lời nói trong đoạn ghi âm. Bác vui lòng bấm ghi âm lại gần micro hơn hoặc nhập thêm mô tả.'
        }
      };
    }

    const groupsText = Array.isArray(body.residentialGroups)
      ? body.residentialGroups
          .slice(0, 12)
          .map(
            (g) =>
              `- ${sanitizeString(g.name, 80)} (Tổ trưởng: ${sanitizeString(g.leaderName, 80)} | Khu vực: ${sanitizeString(g.areaDescription, 180)})`
          )
          .join('\n')
      : '';

    const wardName = sanitizeString(body.ward?.name || 'Phường', 100);

    // Bước 2: Phân tích, làm sạch văn bản (kèm ảnh chụp nếu có), phân loại lĩnh vực và định tuyến TDP vs UBND Phường
    const classifyPrompt = `ĐƠN VỊ: UBND ${wardName}
VỊ TRÍ BÁC ĐÃ CHỌN TRÊN BẢN ĐỒ: ${locationLabel || 'Chưa ghi rõ'}
DANH SÁCH TỔ DÂN PHỐ / KHỐI PHỐ:
${groupsText || '- Tổ dân phố cơ sở'}

NỘI DUNG NGƯỜI DÂN PHẢN ÁNH:
"${transcribedText}"
${photoBase64 ? '\n(Có đính kèm ảnh chụp hiện trường bên dưới — hãy quan sát thêm ảnh để mô tả & phân loại chính xác tình trạng sự cố nếu cần.)' : ''}

Nhiệm vụ:
1. Chuẩn hóa đoạn văn bản phản ánh sang tiếng Việt rõ ràng, giữ đầy đủ ý của người dân (không bịa thêm sự thật).
2. Chọn 1 nhóm phù hợp nhất trong:
   - "dien": Điện, bóng đèn đường, dây điện, cột điện, mất điện, chập điện.
   - "duong": Đường sá, ổ gà, sụt lún, nắp cống, hố ga, ngập úng, vỉa hè.
   - "rac": Rác thải tồn đọng, mùi hôi, vệ sinh môi trường, cây xanh ngã đổ.
   - "an_ninh": An ninh trật tự, ồn ào, karaoke khuya, trộm cắp, gây rối.
   - "khac": Các vấn đề dân sinh khác.
3. Quyết định luồng xử lý ("routeTarget"):
   - "tdp_xu_ly": Gửi thẳng Tổ dân phố xử lý ngay đối với việc cục bộ trong kiệt/hẻm (tồn đọng vài bao rác, 1-2 bóng đèn kiệt hỏng nhẹ, nhắc nhở tiếng ồn hàng xóm, mâu thuẫn nhỏ).
   - "chuyen_phuong": Chuyển lên UBND Phường xử lý đối với việc vượt thẩm quyền tổ dân phố hoặc nguy hiểm/hạ tầng chung (đứt dây điện/chập cháy, cây đổ đè dây điện, sụp hố ga/nắp cống lớn, ngập úng diện rộng, rác tồn nhiều ngày trên trục đường lớn, mất an ninh trật tự nghiêm trọng).
4. Viết lý do phân tuyến, đề xuất hành động ngắn gọn và lời đọc xác nhận bằng văn bản thuần (không Markdown) xưng cháu gọi Bác thật gần gũi.`;

    const classifyParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
      { text: classifyPrompt }
    ];
    if (photoBase64) {
      classifyParts.push({
        inlineData: {
          mimeType: photoMimeType,
          data: photoBase64.replace(/^data:[^;]+;base64,/, '')
        }
      });
    }

    const classifyRes = await ai.models.generateContent({
      model: reportModel,
      contents: [{ role: 'user', parts: classifyParts }],
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transcript: { type: Type.STRING },
            title: { type: Type.STRING },
            category: {
              type: Type.STRING,
              enum: ['dien', 'duong', 'rac', 'an_ninh', 'khac']
            },
            urgency: {
              type: Type.STRING,
              enum: ['khan_cap', 'uu_tien', 'binh_thuong']
            },
            routeTarget: {
              type: Type.STRING,
              enum: ['tdp_xu_ly', 'chuyen_phuong']
            },
            routingReason: { type: Type.STRING },
            suggestedAction: { type: Type.STRING },
            detectedLocationHint: { type: Type.STRING },
            spokenSummary: { type: Type.STRING }
          },
          required: [
            'transcript',
            'title',
            'category',
            'urgency',
            'routeTarget',
            'routingReason',
            'suggestedAction',
            'detectedLocationHint',
            'spokenSummary'
          ]
        }
      }
    });

    const parsedJson = JSON.parse((classifyRes.text ?? '').trim()) as TranscribeReportStructuredResult;
    const validCategories = ['dien', 'duong', 'rac', 'an_ninh', 'khac'] as const;
    const validUrgency = ['khan_cap', 'uu_tien', 'binh_thuong'] as const;
    const validRoutes = ['tdp_xu_ly', 'chuyen_phuong'] as const;

    const category = validCategories.includes(parsedJson.category) ? parsedJson.category : 'khac';
    const urgency = validUrgency.includes(parsedJson.urgency) ? parsedJson.urgency : 'binh_thuong';
    const routeTarget = validRoutes.includes(parsedJson.routeTarget) ? parsedJson.routeTarget : 'tdp_xu_ly';

    return {
      ok: true,
      data: {
        transcript: sanitizeString(parsedJson.transcript || transcribedText, 2500),
        title: sanitizeString(parsedJson.title || 'Phản ánh dân sinh', 180),
        category,
        urgency,
        routeTarget,
        routingReason: sanitizeString(parsedJson.routingReason || '', 600),
        suggestedAction: sanitizeString(parsedJson.suggestedAction || '', 500),
        detectedLocationHint: sanitizeString(parsedJson.detectedLocationHint || locationLabel, 250),
        spokenSummary: sanitizeString(parsedJson.spokenSummary || parsedJson.title, 600)
      }
    };
  } catch (err: unknown) {
    const errObj = err as { status?: number; message?: string };
    const status = typeof errObj?.status === 'number' ? errObj.status : 500;
    const message = errObj?.message || 'Lỗi xử lý ghi âm.';

    if (status === 400 || status === 401 || status === 403 || /API_KEY|PERMISSION_DENIED/i.test(message)) {
      return {
        ok: false,
        error: {
          status: status === 401 || status === 403 ? status : 400,
          code: 'API_KEY_INVALID',
          error:
            'Khóa GEMINI_API_KEY chưa hợp lệ hoặc chưa đủ quyền. Bác có thể bấm nút Phân loại nhanh tại chỗ để gửi phản ánh không cần kết nối AI.'
        }
      };
    }

    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(message)) {
      return {
        ok: false,
        error: {
          status: 429,
          code: 'RATE_LIMITED',
          error: 'Máy chủ AI đang bận, Bác có thể chờ vài giây hoặc bấm Phân loại nhanh tại chỗ để gửi ngay.'
        }
      };
    }

    return {
      ok: false,
      error: {
        status: 502,
        code: 'UPSTREAM_ERROR',
        error: 'Chưa thể chuyển âm thanh qua Gemini lúc này. Bác hãy bấm Phân loại nhanh tại chỗ để gửi ngay tới Tổ dân phố.'
      }
    };
  }
}

export interface SynthesizeSpeechRequest {
  text: string;
  voice?: string;
  dialectProfile?: string;
}

export interface SynthesizeSpeechResponse {
  audioBase64: string;
  mimeType: string;
  model: string;
  voice: string;
}

export interface SynthesizeSpeechError extends AskCitizenError {
  fallbackToBrowserTts: true;
}

export type SynthesizeSpeechResult =
  | { ok: true; data: SynthesizeSpeechResponse }
  | { ok: false; error: SynthesizeSpeechError };

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const GEMINI_TTS_MODEL = 'gemini-3.8-flash-lite-tts';

// Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
let cachedAudioAiKey = process.env.GEMINI_API_KEY?.trim() || '';
export let audioAi: GoogleGenAI | null = cachedAudioAiKey
  ? new GoogleGenAI({
      apiKey: cachedAudioAiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    })
  : null;

function getAudioAiClient(apiKey: string): GoogleGenAI {
  if (!audioAi || cachedAudioAiKey !== apiKey) {
    cachedAudioAiKey = apiKey;
    audioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return audioAi;
}

function buildTtsStyle(dialectProfile?: string): string {
  const dialect = (dialectProfile || '').toLowerCase();
  if (dialect === 'hue') {
    return 'Warm, gentle, respectful Vietnamese female public-service guide with soft Central Hue warmth, clear articulation, steady calm pace for senior citizens.';
  }
  if (dialect === 'quangnam') {
    return 'Friendly, clear, approachable Vietnamese public-service guide with gentle Central Quang Nam warmth, natural phrasing, calm pace for senior citizens.';
  }
  return 'Clear, warm, polite Vietnamese public-service guide speaking calmly and naturally with crisp pronunciation for senior citizens.';
}

function normalizeCleanWavBase64(base64: string, mimeType: string): { audioBase64: string; mimeType: string } {
  const buf = Buffer.from(base64, 'base64');
  // Strip trailing non-audio metadata chunks (e.g. C2PA/jumb) from RIFF/WAVE for universal browser decoder compatibility
  if (
    buf.length >= 44 &&
    buf.slice(0, 4).toString('ascii') === 'RIFF' &&
    buf.slice(8, 12).toString('ascii') === 'WAVE'
  ) {
    let offset = 12;
    let fmtChunk: Buffer | null = null;
    let dataChunk: Buffer | null = null;

    while (offset + 8 <= buf.length) {
      const chunkId = buf.slice(offset, offset + 4).toString('ascii');
      const chunkSize = buf.readUInt32LE(offset + 4);
      const dataStart = offset + 8;
      const dataEnd = Math.min(buf.length, dataStart + chunkSize);

      if (chunkId === 'fmt ') {
        fmtChunk = buf.slice(dataStart, dataEnd);
      } else if (chunkId === 'data') {
        dataChunk = buf.slice(dataStart, dataEnd);
      }

      // Chunks are word-aligned (padded to even byte boundary)
      offset = dataStart + chunkSize + (chunkSize % 2);
    }

    if (fmtChunk && dataChunk && dataChunk.length > 0) {
      const header = Buffer.alloc(12);
      header.write('RIFF', 0, 'ascii');
      header.writeUInt32LE(4 + (8 + fmtChunk.length) + (8 + dataChunk.length), 4);
      header.write('WAVE', 8, 'ascii');

      const fmtHeader = Buffer.alloc(8);
      fmtHeader.write('fmt ', 0, 'ascii');
      fmtHeader.writeUInt32LE(fmtChunk.length, 4);

      const dataHeader = Buffer.alloc(8);
      dataHeader.write('data', 0, 'ascii');
      dataHeader.writeUInt32LE(dataChunk.length, 4);

      const cleanWav = Buffer.concat([header, fmtHeader, fmtChunk, dataHeader, dataChunk]);
      return {
        audioBase64: cleanWav.toString('base64'),
        mimeType: 'audio/wav'
      };
    }
  }

  // If raw L16 PCM (24kHz mono 16-bit LE) arrives without a WAV header, wrap it cleanly
  if (/audio\/l16|audio\/pcm/i.test(mimeType) && buf.length > 0) {
    const sampleRateMatch = mimeType.match(/rate=(\d+)/i);
    const sampleRate = sampleRateMatch ? Number(sampleRateMatch[1]) || 24000 : 24000;
    const header = Buffer.alloc(44);
    header.write('RIFF', 0, 'ascii');
    header.writeUInt32LE(36 + buf.length, 4);
    header.write('WAVE', 8, 'ascii');
    header.write('fmt ', 12, 'ascii');
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(1, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * 2, 28);
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write('data', 36, 'ascii');
    header.writeUInt32LE(buf.length, 40);
    return {
      audioBase64: Buffer.concat([header, buf]).toString('base64'),
      mimeType: 'audio/wav'
    };
  }

  return {
    audioBase64: base64,
    mimeType: mimeType || 'audio/wav'
  };
}

export async function synthesizeSpeechWithGemini(
  body: SynthesizeSpeechRequest
): Promise<SynthesizeSpeechResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      error: {
        status: 503,
        code: 'MISSING_API_KEY',
        fallbackToBrowserTts: true,
        error:
          'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Hệ thống tự động chuyển sang chế độ đọc Text-to-Speech của trình duyệt.'
      }
    };
  }

  const text = sanitizeString(body?.text, 1200);
  if (!text) {
    return {
      ok: false,
      error: {
        status: 400,
        code: 'EMPTY_TEXT',
        fallbackToBrowserTts: true,
        error: 'Chưa có nội dung văn bản để đọc.'
      }
    };
  }

  const requestedVoice = sanitizeString(body?.voice || 'Kore', 24);
  const voice = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
  const style = buildTtsStyle(body?.dialectProfile);

  try {
    const client = getAudioAiClient(apiKey);
    const interaction = await client.interactions.create({
      model: GEMINI_TTS_MODEL,
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style
            }
          ]
        }
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'vi-VN',
            voice
          }
        ]
      },
      store: false
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return {
        ok: false,
        error: {
          status: 502,
          code: 'EMPTY_AUDIO',
          fallbackToBrowserTts: true,
          error: 'Dịch vụ đọc Gemini chưa trả về âm thanh. Đã chuyển sang Text-to-Speech của trình duyệt.'
        }
      };
    }

    const normalized = normalizeCleanWavBase64(audio.data, audio.mime_type || 'audio/wav');

    return {
      ok: true,
      data: {
        audioBase64: normalized.audioBase64,
        mimeType: normalized.mimeType,
        model: GEMINI_TTS_MODEL,
        voice
      }
    };
  } catch (err: unknown) {
    const errObj = err as { status?: number; code?: string | number; message?: string };
    const status = typeof errObj?.status === 'number' ? errObj.status : 500;
    const message = errObj?.message || 'Lỗi kết nối đến dịch vụ đọc Gemini.';

    if (
      status === 429 ||
      /RESOURCE_EXHAUSTED|quota|rate.?limit|token|exceeded|exhausted|billing|insufficient/i.test(message)
    ) {
      return {
        ok: false,
        error: {
          status: 429,
          code: 'QUOTA_EXHAUSTED',
          fallbackToBrowserTts: true,
          error:
            'Khóa API Gemini tạm hết hạn mức hoặc token đọc. Hệ thống đã tự động chuyển sang Text-to-Speech của trình duyệt.'
        }
      };
    }

    if (status === 400 || status === 401 || status === 403 || /API_KEY|PERMISSION_DENIED|UNAUTHENTICATED/i.test(message)) {
      return {
        ok: false,
        error: {
          status: status === 401 || status === 403 ? status : 400,
          code: 'API_KEY_INVALID',
          fallbackToBrowserTts: true,
          error:
            'Khóa GEMINI_API_KEY chưa hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra trong Settings > Secrets; tạm thời dùng Text-to-Speech của trình duyệt.'
        }
      };
    }

    if (status === 404 || /NOT_FOUND/i.test(message)) {
      return {
        ok: false,
        error: {
          status: 404,
          code: 'MODEL_NOT_FOUND',
          fallbackToBrowserTts: true,
          error: 'Mô hình đọc Gemini tạm chưa khả dụng. Đã chuyển sang Text-to-Speech của trình duyệt.'
        }
      };
    }

    return {
      ok: false,
      error: {
        status: 502,
        code: 'UPSTREAM_ERROR',
        fallbackToBrowserTts: true,
        error: 'Không thể kết nối dịch vụ đọc Gemini lúc này. Đã tự động chuyển sang Text-to-Speech của trình duyệt.'
      }
    };
  }
}

