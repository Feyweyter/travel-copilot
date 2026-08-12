export interface AnswerSource {
  filename: string;
  page?: number;
}

export interface Answer {
  text: string;
  sources: AnswerSource[];
}
