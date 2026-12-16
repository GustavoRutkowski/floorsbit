export interface QuestionModel {
    id: string;
    setId: string;
    statement: string;
    answerOptions: string[];
    correctAnswerIndex: number;
}

export interface QuestionInput {
    statement: string;
    answer_options: string[];
    correct_answer_index: number;
}
