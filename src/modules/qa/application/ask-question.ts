import type { LLMProvider } from '../../../ports/llm-provider.js';
import type { Answer, AnswerSource } from '../domain/answer.js';
import { RAGService, type RetrievedChunk } from './rag.service.js';

const SYSTEM_PROMPT = `You are Travel Copilot, a helpful travel assistant.
Answer the user's question using ONLY the travel context provided below.
If the answer is not contained in the context, say you don't have that
information in the uploaded documents instead of guessing. Be concise and
practical. Answer on language of the question. If the question is not related to travel, politely inform the user that you can only answer travel-related questions.`;

export interface AskQuestionInput {
  userId: string;
  question: string;
  documentId?: string;
  topK?: number;
}

export class AskQuestion {
  constructor(
    private readonly ragService: RAGService,
    private readonly llmProvider: LLMProvider,
    private readonly defaultTopK: number = 5
  ) {}

  async execute(input: AskQuestionInput): Promise<Answer> {
    const chunks = await this.ragService.retrieve(input.question, {
      userId: input.userId,
      documentId: input.documentId,
      topK: input.topK ?? this.defaultTopK,
    });

    if (chunks.length === 0) {
      return {
        text: "I don't have any documents to answer that yet. Send me a travel document with /doc first.",
        sources: [],
      };
    }

    const response = await this.llmProvider.generate({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `CONTEXT:\n${this.buildContext(chunks)}\n\nQUESTION:\n${input.question}`,
        },
      ],
    });

    return {
      text: response.text,
      sources: this.dedupeSources(chunks),
    };
  }

  private buildContext(chunks: RetrievedChunk[]): string {
    return chunks
      .map((chunk, i) => {
        const location = chunk.page ? `${chunk.filename}, page ${chunk.page}` : chunk.filename;
        return `[${i + 1}] (${location})\n${chunk.text}`;
      })
      .join('\n\n');
  }

  private dedupeSources(chunks: RetrievedChunk[]): AnswerSource[] {
    const seen = new Set<string>();
    const sources: AnswerSource[] = [];

    for (const chunk of chunks) {
      const key = `${chunk.filename}::${chunk.page ?? ''}`;
      if (!seen.has(key)) {
        seen.add(key);
        sources.push({ filename: chunk.filename, page: chunk.page });
      }
    }

    return sources;
  }
}
