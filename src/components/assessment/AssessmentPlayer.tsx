"use client";

import { useReducer, useEffect, useRef, useState } from "react";
import { AssessmentDoc, AssessmentSubmissionDoc } from "@/types/assessment";
import { QuestionRenderer } from "./QuestionRenderer";
import { AssessmentNavigation } from "./AssessmentNavigation";
import { Clock, CheckCircle, X } from "lucide-react";
import { saveDraft, submitAssessment } from "@/app/actions/assessment";

interface AssessmentPlayerProps {
  assessment: AssessmentDoc;
  existingSubmission?: AssessmentSubmissionDoc;
  onExit: () => void;
}

// State Action Types
type Action =
  | { type: "SET_ANSWER"; questionId: string; value: any }
  | { type: "NEXT_QUESTION" }
  | { type: "PREV_QUESTION" }
  | { type: "JUMP_TO_QUESTION"; index: number }
  | { type: "MARK_SAVED" }
  | { type: "MARK_SAVING" };

interface State {
  currentIndex: number;
  answers: Record<string, any>;
  isSaving: boolean;
  lastSavedAt: Date | null;
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SET_ANSWER":
      return {
        ...state,
        answers: { ...state.answers, [action.questionId]: action.value },
        isSaving: true, // Optimistic UI
      };
    case "NEXT_QUESTION":
      return { ...state, currentIndex: state.currentIndex + 1 };
    case "PREV_QUESTION":
      return { ...state, currentIndex: Math.max(0, state.currentIndex - 1) };
    case "JUMP_TO_QUESTION":
      return { ...state, currentIndex: action.index };
    case "MARK_SAVED":
      return { ...state, isSaving: false, lastSavedAt: new Date() };
    case "MARK_SAVING":
      return { ...state, isSaving: true };
    default:
      return state;
  }
}

export const AssessmentPlayer = ({
  assessment,
  existingSubmission,
  onExit,
}: AssessmentPlayerProps) => {
  const submitting = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  const closed = existingSubmission && existingSubmission.status !== "pending";
  // Initial State Setup
  const [state, dispatch] = useReducer(reducer, {
    currentIndex: 0,
    answers: existingSubmission?.answers
      ? existingSubmission.answers.reduce(
          (acc, ans) => {
            // Map StudentAnswer back to simple value for UI state
            let val: any = undefined;
            if (ans.selectedOptions && ans.selectedOptions.length > 0) {
              // If multiple choice allowMultiple is true, it might be an array.
              // But here we need to know the question type to be sure, or just store what we have.
              // For simplicity, if length is 1 take first, else take array?
              // Or just check if the question allows multiple?
              // We don't have easy access to question type here without searching.
              // Let's rely on how we stored it. In action we made it array.
              // But for Single Choice UI it expects a string.
              // Let's keep it as array if > 1 or just return the array and let UI handle it.
              const question = assessment.questions.find(
                (item) => item.id === ans.questionId,
              );
              val =
                ans.selectedOptions.length === 1 &&
                !(
                  question?.type === "multiple_choice" && question.allowMultiple
                )
                  ? ans.selectedOptions[0]
                  : ans.selectedOptions;
            } else if (ans.booleanAnswer !== undefined) {
              val = ans.booleanAnswer;
            } else if (ans.textAnswer !== undefined) {
              val = ans.textAnswer;
            }

            if (val !== undefined) {
              acc[ans.questionId] = val;
            }
            return acc;
          },
          {} as Record<string, any>,
        )
      : {},
    isSaving: false,
    lastSavedAt: existingSubmission?.lastSavedAt
      ? new Date(existingSubmission.lastSavedAt)
      : null,
  });

  // Autosave Effect (Debounced)
  useEffect(() => {
    if (!state.isSaving || isSubmitting || closed) return;
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        await saveDraft(assessment.id, state.answers);
        if (!cancelled) {
          dispatch({ type: "MARK_SAVED" });
          setSaveError(null);
        }
      } catch (err) {
        console.error("Autosave failed", err);
        if (!cancelled)
          setSaveError(
            "Não foi possível salvar. Suas respostas continuam nesta tela.",
          );
        // Optionally handle error state
      }
    }, 2000); // 2s debounce

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state.answers, state.isSaving, assessment.id, isSubmitting, closed]);

  const currentQuestion = assessment.questions[state.currentIndex];
  const isFirst = state.currentIndex === 0;
  const isLast = state.currentIndex === assessment.questions.length - 1;

  const handleAnswerChange = (val: any) => {
    dispatch({
      type: "SET_ANSWER",
      questionId: currentQuestion.id,
      value: val,
    });
  };

  const handleFinish = async (autoSubmit = false) => {
    if (submitting.current || closed) return;
    const confirm =
      autoSubmit ||
      window.confirm(
        "Tem certeza que deseja finalizar a prova? Você não poderá alterar suas respostas depois.",
      );
    if (confirm) {
      submitting.current = true;
      setIsSubmitting(true);
      try {
        // Ensure final state is sent
        const result = await submitAssessment(assessment.id, state.answers);
        alert(
          result.progressSaved
            ? "Prova enviada com sucesso!"
            : "Prova enviada. Não foi possível atualizar o progresso da aula; consulte o portal.",
        );
        onExit(); // This should trigger the parent to refresh or redirect
      } catch (error) {
        console.error("Submission failed", error);
        alert("Erro ao enviar. Tente novamente.");
      } finally {
        submitting.current = false;
        setIsSubmitting(false);
      }
    }
  };

  // Countdown do limite de tempo (em minutos); ao expirar, envia automaticamente.
  const totalSeconds =
    assessment.timeLimit && assessment.timeLimit > 0 && !closed
      ? assessment.timeLimit * 60
      : null;
  const [secondsLeft, setSecondsLeft] = useState<number | null>(totalSeconds);
  const [expired, setExpired] = useState(false);
  const finishRef = useRef(handleFinish);
  finishRef.current = handleFinish;

  useEffect(() => {
    if (secondsLeft === null) return;
    if (secondsLeft <= 0) {
      setExpired(true);
      void finishRef.current(true);
      return;
    }
    const timer = setTimeout(
      () => setSecondsLeft((s) => (s === null ? null : s - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const minutesLeft = secondsLeft !== null ? Math.floor(secondsLeft / 60) : 0;
  const secondsRemainder = secondsLeft !== null ? secondsLeft % 60 : 0;
  const timeLabel =
    secondsLeft !== null
      ? `${minutesLeft}:${String(secondsRemainder).padStart(2, "0")}`
      : null;
  const timeCritical = secondsLeft !== null && secondsLeft <= 60;

  if (closed)
    return (
      <div className="p-8 space-y-4">
        <h1 className="text-xl font-serif">{assessment.title}</h1>
        <p>
          Sua avaliação já foi enviada
          {existingSubmission.status === "submitted"
            ? " e aguarda correção"
            : ""}
          .
        </p>
        <button onClick={onExit} className="text-primary underline">
          Voltar ao curso
        </button>
      </div>
    );
  if (!currentQuestion)
    return (
      <p role="status">Esta avaliação ainda não possui questões disponíveis.</p>
    );

  return (
    <div className="min-h-screen bg-[#FDFCF9] flex flex-col pb-24">
      {/* Topbar: Timer & Status */}
      <header className="h-16 px-6 bg-white border-b border-stone-100 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <h1 className="font-serif font-bold text-stone-800 text-lg line-clamp-1">
            {assessment.title}
          </h1>
          {/* Autosave Indicator */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-stone-400 font-medium">
            {state.isSaving ? (
              <>
                <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                Salvando...
              </>
            ) : (
              <>
                <CheckCircle size={12} className="text-green-500" />
                Salvo
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Countdown do limite de tempo */}
          {timeLabel && (
            <div
              role="timer"
              aria-label="Tempo restante"
              className={`px-3 py-1.5 rounded-lg flex items-center gap-2 text-sm font-bold font-mono ${
                timeCritical
                  ? "bg-red-50 text-red-700"
                  : "bg-stone-100 text-stone-600"
              }`}
            >
              <Clock size={16} />
              {timeLabel}
            </div>
          )}
        </div>
      </header>

      {/* Main Content: Question */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-6 py-12">
        {saveError && (
          <p role="alert" className="mb-4 text-sm text-red-700">
            {saveError}
          </p>
        )}
        <QuestionRenderer
          key={currentQuestion.id} // Force remount on change for animation
          question={currentQuestion}
          value={state.answers[currentQuestion.id]}
          onChange={handleAnswerChange}
          readOnly={isSubmitting || expired}
        />
      </main>

      {/* Bottom Nav */}
      <AssessmentNavigation
        currentIndex={state.currentIndex}
        totalQuestions={assessment.questions.length}
        onNext={() => dispatch({ type: "NEXT_QUESTION" })}
        onPrev={() => dispatch({ type: "PREV_QUESTION" })}
        onReview={() => setShowGrid(true)}
        onFinish={() => handleFinish()}
        isSubmitting={isSubmitting}
        canNext={!isLast}
        canPrev={!isFirst}
        isLast={isLast}
      />

      {/* Grade de revisão: pular direto para qualquer questão */}
      {showGrid && (
        <div
          className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Navegar entre questões"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGrid(false);
          }}
        >
          <div className="bg-white rounded-xl p-6 max-w-md w-full max-h-[70vh] overflow-auto shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif font-bold text-stone-800 text-lg">
                Questões
              </h2>
              <button
                onClick={() => setShowGrid(false)}
                aria-label="Fechar grade de questões"
                className="p-2 hover:bg-stone-100 rounded-lg transition-colors text-stone-500"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {assessment.questions.map((question, index) => {
                const value = state.answers[question.id];
                const answered =
                  value !== undefined &&
                  value !== "" &&
                  !(Array.isArray(value) && value.length === 0);
                return (
                  <button
                    key={question.id}
                    onClick={() => {
                      dispatch({ type: "JUMP_TO_QUESTION", index });
                      setShowGrid(false);
                    }}
                    aria-label={`Ir para questão ${index + 1}${answered ? " (respondida)" : " (sem resposta)"}`}
                    aria-current={index === state.currentIndex}
                    className={`h-10 rounded-lg text-sm font-medium border transition-colors ${
                      index === state.currentIndex
                        ? "bg-primary text-white border-primary"
                        : answered
                          ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                          : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
