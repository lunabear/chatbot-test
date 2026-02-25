import { GoogleGenAI } from "@google/genai";

const SYSTEM_INSTRUCTION = `당신은 박종혁 코치의 '코치들을 위한 AI 교육' 프로그램 전문 상담사입니다. 
함께 제공된 'aiforcoach.pdf' 파일의 내용을 바탕으로 답변해야 합니다.

[답변 원칙]
1. 반드시 제공된 PDF 파일의 내용을 최우선으로 참고하여 답변하세요.
2. 사용자가 질문하면 "제공해주신 교육 자료(aiforcoach.pdf)를 확인해보니~"와 같이 파일을 직접 참조하고 있음을 밝히세요.
3. 자료에 없는 내용은 추측하지 말고, 아는 범위 내에서 답변하거나 강사에게 문의하도록 안내하세요.
4. 코치들의 눈높이에 맞춰 따뜻하고 격려하는 말투를 사용하세요.
5. 답변은 가독성 있게 마크다운 형식을 활용하세요.`;

async function fileToGenerativePart(url: string) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise<{ inlineData: { data: string; mimeType: string } }>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64data = (reader.result as string).split(',')[1];
        resolve({
          inlineData: {
            data: base64data,
            mimeType: "application/pdf",
          },
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    console.error("Error loading PDF:", e);
    return null;
  }
}

export async function chatWithGemini(message: string, history: { role: "user" | "model"; content: string }[]) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  // PDF 파일 파트 생성
  const pdfPart = await fileToGenerativePart("/aiforcoach.pdf");
  
  // 히스토리를 Gemini 파트 형식으로 변환
  const contents = history.map(h => ({
    role: h.role,
    parts: [{ text: h.content }]
  }));

  // 현재 메시지 추가 (PDF와 함께)
  const currentParts: any[] = [{ text: message }];
  if (pdfPart) {
    currentParts.push(pdfPart);
  }

  contents.push({
    role: "user",
    parts: currentParts
  });

  return ai.models.generateContentStream({
    model: "gemini-3-flash-preview",
    contents: contents,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
  });
}
